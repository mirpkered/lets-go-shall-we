import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, test } from 'node:test';
import {
  CYCLE_STAGES,
  STATE_REF,
  WeeklyStateError,
  cycleIdAt,
  cycleIdForDate,
  inspectRemoteState,
  localDateAt,
  prepareAdvance,
  prepareClaim,
  prepareRelease,
  publishCandidate,
  verifyActiveClaim,
} from './weekly-automation-state.mjs';

const fixtures = [];

function git(cwd, args, input) {
  return spawnSync('git', args, { cwd, input, encoding: 'utf8', windowsHide: true });
}

function okGit(cwd, args, input) {
  const result = git(cwd, args, input);
  assert.equal(result.status, 0, `git ${args[0]} failed: ${result.stderr}`);
  return (result.stdout || '').trim();
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'lgsw-weekly-state-test-'));
  fixtures.push(root);
  const remote = join(root, 'remote.git');
  const repo = join(root, 'repo');
  mkdirSync(repo);
  okGit(root, ['init', '--bare', '--initial-branch=main', remote]);
  okGit(repo, ['init', '--initial-branch=main']);
  okGit(repo, ['config', 'user.name', 'Weekly State Test']);
  okGit(repo, ['config', 'user.email', 'weekly-state-test@example.invalid']);
  writeFileSync(join(repo, 'README.md'), 'fixture\n');
  okGit(repo, ['add', 'README.md']);
  okGit(repo, ['commit', '-m', 'fixture baseline']);
  okGit(repo, ['remote', 'add', 'origin', 'https://github.com/mirpkered/lets-go-shall-we.git']);
  okGit(repo, ['config', `url.${pathToFileURL(remote).href}.insteadOf`, 'https://github.com/mirpkered/lets-go-shall-we.git']);
  okGit(repo, ['push', '--set-upstream', 'origin', 'main']);
  return { root, repo, remote };
}

function publish(prepared) {
  return publishCandidate(prepared);
}

function pushPreparedCommit(repo, commitSha) {
  return new Promise(resolveResult => {
    const child = spawn('git', ['push', 'origin', `${commitSha}:${STATE_REF}`], {
      cwd: repo,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.on('close', status => resolveResult({ status, stdout, stderr }));
  });
}

function readRemoteState(repo) {
  okGit(repo, ['fetch', '--no-tags', 'origin', `${STATE_REF}:refs/remotes/origin/codex/weekly-automation-state`]);
  return JSON.parse(okGit(repo, ['show', `refs/remotes/origin/codex/weekly-automation-state:.weekly-automation-state.json`]));
}

after(() => {
  const tempRoot = resolve(tmpdir()) + sep;
  for (const path of fixtures) {
    const absolute = resolve(path);
    if (absolute.startsWith(tempRoot)) rmSync(absolute, { recursive: true, force: true });
  }
});

test('cycle identity requires the intended Sunday and remains date-stable across delayed runs', () => {
  assert.equal(cycleIdForDate('2026-12-06'), 'weekly-2026-12-06');
  assert.throws(() => cycleIdForDate('2026-12-07'), error => error instanceof WeeklyStateError && error.code === 'NOT_SUNDAY');
  assert.throws(() => cycleIdForDate('2026-02-30'), error => error instanceof WeeklyStateError && error.code === 'INVALID_DATE');
});

test('America/Chicago cycle date conversion handles spring and fall daylight-saving transitions', () => {
  assert.equal(localDateAt('2027-03-14T08:00:00.000Z'), '2027-03-14');
  assert.equal(cycleIdAt('2027-03-14T08:00:00.000Z'), 'weekly-2027-03-14');
  assert.equal(localDateAt('2027-11-07T09:00:00.000Z'), '2027-11-07');
  assert.equal(cycleIdAt('2027-11-07T09:00:00.000Z'), 'weekly-2027-11-07');
  assert.equal(localDateAt('2027-03-14T06:59:00.000Z'), '2027-03-14');
  assert.equal(localDateAt('2027-11-07T08:59:00.000Z'), '2027-11-07');
});

test('two claims prepared from the same remote head have one atomic fast-forward winner', async () => {
  const { repo } = fixture();
  const shared = { scheduledDate: '2026-12-06', environment: 'fixture', now: '2026-12-03T00:00:00.000Z' };
  const first = prepareClaim(repo, { ...shared, executionId: 'run-a' });
  const second = prepareClaim(repo, { ...shared, executionId: 'run-b' });
  assert.equal(first.baseSha, second.baseSha);
  const results = await Promise.all([
    pushPreparedCommit(repo, first.commitSha),
    pushPreparedCommit(repo, second.commitSha),
  ]);
  assert.equal(results.filter(result => result.status === 0).length, 1);
  assert.equal(results.filter(result => result.status !== 0).length, 1);
  const state = readRemoteState(repo);
  assert.equal(state.status, 'ACTIVE');
  assert.equal(state.cycleId, 'weekly-2026-12-06');
  assert.ok(['run-a', 'run-b'].includes(state.executionId));
  assert.throws(
    () => prepareClaim(repo, { ...shared, executionId: 'run-c' }),
    error => error instanceof WeeklyStateError && error.code === 'LOCK_HELD',
  );
});

test('a released blocker resumes the same cycle, while another cycle remains blocked', () => {
  const { repo } = fixture();
  const first = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'run-first' }));
  const claimId = first.state.claimId;
  assert.throws(() => prepareAdvance(repo, { claimId, stage: 'PLANNING' }), error => error.code === 'INVALID_TRANSITION');
  const progressed = publish(prepareAdvance(repo, {
    claimId,
    stage: 'HEALTH_GATE_PASSED',
    patch: { startingProductionIdentity: { sourceSha: 'abc123' } },
  }));
  assert.equal(progressed.state.stage, 'HEALTH_GATE_PASSED');
  assert.throws(() => prepareAdvance(repo, { claimId, stage: 'PLANNING', patch: { token: 'no' } }), error => error.code === 'INVALID_PATCH');
  const blocked = publish(prepareRelease(repo, { claimId, outcome: 'BLOCKED', details: { blockers: ['fixture outage'] } }));
  assert.equal(blocked.state.status, 'RELEASED');
  assert.equal(blocked.state.stage, 'BLOCKED');
  assert.throws(() => prepareClaim(repo, { scheduledDate: '2026-12-13', executionId: 'next-week' }), error => error.code === 'UNFINISHED_CYCLE');
  const resumed = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'run-resume' }));
  assert.equal(resumed.state.stage, 'PREFLIGHT');
  assert.equal(resumed.state.attempt, 2);
  assert.notEqual(resumed.state.claimId, claimId);
});

test('active-lock recovery requires the previous run to be inactive and records evidence', () => {
  const { repo } = fixture();
  const active = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'run-old' }));
  assert.throws(() => prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'run-new' }), error => error.code === 'LOCK_HELD');
  assert.throws(() => prepareClaim(repo, {
    scheduledDate: '2026-12-06', executionId: 'run-new', recoveryClaimId: active.state.claimId,
    previousRunInactive: true,
  }), error => error.code === 'LOCK_HELD');
  const recovery = prepareClaim(repo, {
    scheduledDate: '2026-12-06', executionId: 'run-new', recoveryClaimId: active.state.claimId,
    previousRunInactive: true, recoveryEvidence: 'scheduler run fixture-1 confirmed terminated',
  });
  assert.equal(recovery.state.status, 'ACTIVE');
  assert.equal(recovery.state.executionId, 'run-new');
  assert.notEqual(recovery.state.claimId, active.state.claimId);
  assert.match(recovery.state.recovery.evidence, /confirmed terminated/);
});

test('remote inspection verifies the live claim owner and rejects the wrong owner', () => {
  const { repo } = fixture();
  const claimed = publish(prepareClaim(repo, {
    scheduledDate: '2026-12-06',
    executionId: 'inspect-run',
    environment: 'local-test',
  }));
  const inspected = inspectRemoteState(repo);
  assert.equal(inspected.state.claimId, claimed.state.claimId);
  assert.equal(inspected.state.executionId, 'inspect-run');
  assert.equal(inspected.state.environment, 'local-test');
  assert.equal(verifyActiveClaim(repo, claimed.state.claimId).status, 'ACTIVE');
  assert.throws(() => verifyActiveClaim(repo, 'different-owner'), error => error.code === 'CLAIM_MISMATCH');
});

test('writes only accept the canonical repository origin', () => {
  const { repo } = fixture();
  okGit(repo, ['remote', 'set-url', 'origin', 'https://github.com/example/not-lgsw.git']);
  assert.throws(
    () => prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'wrong-origin' }),
    error => error instanceof WeeklyStateError && error.code === 'NON_CANONICAL_ORIGIN',
  );
  okGit(repo, ['remote', 'set-url', 'origin', 'https://github.com/mirpkered/lets-go-shall-we.git']);
  okGit(repo, ['remote', 'set-url', '--push', 'origin', 'https://github.com/example/not-lgsw.git']);
  assert.throws(
    () => prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'wrong-push-url' }),
    error => error instanceof WeeklyStateError && error.code === 'NON_CANONICAL_ORIGIN',
  );
});

test('completed and no-op cycles reject duplicate work; completion requires live verification', () => {
  const { repo } = fixture();
  const claimed = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'run-noop' }));
  assert.throws(() => prepareRelease(repo, { claimId: claimed.state.claimId, outcome: 'COMPLETE' }), error => error.code === 'INCOMPLETE_RELEASE');
  const noop = publish(prepareRelease(repo, { claimId: claimed.state.claimId, outcome: 'NO_CHANGE_REQUIRED' }));
  assert.equal(noop.state.status, 'NO_CHANGE_REQUIRED');
  const duplicate = prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'duplicate' });
  assert.equal(duplicate.noOp, true);
  assert.equal(publish(duplicate).state.status, 'NO_CHANGE_REQUIRED');
  const nextWeek = publish(prepareClaim(repo, { scheduledDate: '2026-12-13', executionId: 'next-week' }));
  assert.equal(nextWeek.state.cycleId, 'weekly-2026-12-13');
});

test('health gate rejects missing or unusable starting production evidence', () => {
  const { repo } = fixture();
  const { state } = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'no-evidence' }));
  for (const patch of [{}, { startingProductionIdentity: {} }, { startingProductionIdentity: { sourceSha: '  ' } }]) {
    assert.throws(() => prepareAdvance(repo, { claimId: state.claimId, stage: 'HEALTH_GATE_PASSED', patch }),
      error => error.code === 'MISSING_HEALTH_EVIDENCE');
  }
  const passed = publish(prepareAdvance(repo, { claimId: state.claimId, stage: 'HEALTH_GATE_PASSED',
    patch: { startingProductionIdentity: { sourceSha: 'fixture-baseline' } } }));
  assert.equal(passed.state.startingProductionIdentity.sourceSha, 'fixture-baseline');
  assert.throws(() => prepareAdvance(repo, { claimId: state.claimId, stage: 'PLANNING', patch: { startingProductionIdentity: null } }),
    error => error.code === 'MISSING_HEALTH_EVIDENCE');
});

test('completion requires the full ordered lifecycle and then becomes an idempotent no-op', () => {
  const { repo } = fixture();
  const claimed = publish(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'complete-run' }));
  let state = claimed.state;
  for (const stage of CYCLE_STAGES.slice(1)) {
    state = publish(prepareAdvance(repo, { claimId: state.claimId, stage, patch: stage === 'HEALTH_GATE_PASSED'
      ? { startingProductionIdentity: { sourceSha: 'fixture-baseline' } } : {} })).state;
  }
  assert.equal(state.stage, 'LIVE_VERIFIED');
  const completed = publish(prepareRelease(repo, {
    claimId: state.claimId,
    outcome: 'COMPLETE',
    details: { liveManifestIdentity: { sourceSha: 'fixture-main-sha' } },
  }));
  assert.equal(completed.state.status, 'COMPLETE');
  assert.equal(completed.state.stage, 'COMPLETE');
  assert.equal(prepareClaim(repo, { scheduledDate: '2026-12-06', executionId: 'duplicate-complete' }).noOp, true);
});
