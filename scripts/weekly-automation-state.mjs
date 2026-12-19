import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STATE_REF = 'refs/heads/codex/weekly-automation-state';
export const STATE_TRACKING_REF = 'refs/remotes/origin/codex/weekly-automation-state';
export const STATE_FILE = '.weekly-automation-state.json';
export const CYCLE_STAGES = Object.freeze([
  'PREFLIGHT',
  'HEALTH_GATE_PASSED',
  'PLANNING',
  'AUTHORING',
  'STAGED',
  'LOCAL_VALIDATION_PASSED',
  'PR_OPEN',
  'PR_VALIDATION_PENDING',
  'PR_VALIDATION_PASSED',
  'MERGED',
  'MAIN_VALIDATION_PENDING',
  'ARTIFACT_VERIFIED',
  'PUBLICATION_PENDING',
  'PAGES_DEPLOYED',
  'LIVE_VERIFIED',
]);

const RECORD_FIELDS = new Set([
  'environment',
  'startingProductionIdentity',
  'workingBranch',
  'proposedScenarioIds',
  'acceptedScenarioIds',
  'prNumber',
  'validatedPrRevision',
  'prValidationRunId',
  'mergedSourceSha',
  'mainValidationRunId',
  'artifactId',
  'publisherRunId',
  'ghPagesSha',
  'pagesDeploymentRunId',
  'liveManifestIdentity',
  'result',
  'blockers',
]);

export class WeeklyStateError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'WeeklyStateError';
    this.code = code;
  }
}

export function cycleIdForDate(scheduledDate) {
  if (typeof scheduledDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
    throw new WeeklyStateError('INVALID_DATE', 'Scheduled date must use YYYY-MM-DD.');
  }
  const parsed = new Date(`${scheduledDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== scheduledDate) {
    throw new WeeklyStateError('INVALID_DATE', 'Scheduled date is not a real calendar date.');
  }
  if (parsed.getUTCDay() !== 0) {
    throw new WeeklyStateError('NOT_SUNDAY', 'Weekly cycle date must be the intended Sunday.');
  }
  return `weekly-${scheduledDate}`;
}

export function localDateAt(instant, timeZone = 'America/Chicago') {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (Number.isNaN(date.valueOf())) throw new WeeklyStateError('INVALID_INSTANT', 'Execution instant is invalid.');
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
  } catch {
    throw new WeeklyStateError('INVALID_TIME_ZONE', `Unsupported time zone: ${timeZone}`);
  }
  const values = Object.fromEntries(parts.filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function cycleIdAt(instant, timeZone = 'America/Chicago') {
  return cycleIdForDate(localDateAt(instant, timeZone));
}

function runGit(args, { cwd, input, env } = {}) {
  const result = spawnSync('git', args, {
    cwd,
    input,
    encoding: 'utf8',
    windowsHide: true,
    env: env ? { ...process.env, ...env } : process.env,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new WeeklyStateError('GIT_FAILED', `git ${args[0]} failed${detail ? `: ${detail}` : '.'}`);
  }
  return (result.stdout || '').trim();
}

function resolveRoot(repoPath) {
  return runGit(['rev-parse', '--show-toplevel'], { cwd: repoPath });
}

function gitConfigValues(root, key) {
  const result = spawnSync('git', ['config', '--get-all', key], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status === 1) return [];
  if (result.status !== 0) {
    throw new WeeklyStateError('GIT_FAILED', `Could not inspect Git configuration key ${key}.`);
  }
  return (result.stdout || '').split(/\r?\n/).filter(Boolean);
}

function canonicalRemoteUrl(value) {
  return value.replace(/\.git$/i, '').replace(/\/$/, '').toLowerCase();
}

function ensureCanonicalOrigin(root) {
  const origins = gitConfigValues(root, 'remote.origin.url').map(canonicalRemoteUrl);
  const pushUrls = gitConfigValues(root, 'remote.origin.pushurl').map(canonicalRemoteUrl);
  if (origins.length !== 1 || origins[0] !== 'https://github.com/mirpkered/lets-go-shall-we' ||
      pushUrls.length > 1 || (pushUrls.length === 1 && pushUrls[0] !== origins[0])) {
    throw new WeeklyStateError('NON_CANONICAL_ORIGIN', 'Weekly state writes require the canonical HTTPS origin for mirpkered/lets-go-shall-we.');
  }
}

function fetchSnapshot(root) {
  ensureCanonicalOrigin(root);
  runGit(['fetch', '--no-tags', 'origin', 'refs/heads/main'], { cwd: root });
  const mainSha = runGit(['rev-parse', 'FETCH_HEAD'], { cwd: root });
  const remoteState = runGit(['ls-remote', '--heads', 'origin', STATE_REF], { cwd: root });
  const remoteStateSha = remoteState ? remoteState.split(/\s+/)[0] : null;
  const localTrackingSha = runGit(['for-each-ref', `--format=%(objectname)`, STATE_TRACKING_REF], { cwd: root }) || null;
  if (remoteStateSha) {
    runGit(['fetch', '--no-tags', 'origin', `${STATE_REF}:${STATE_TRACKING_REF}`], { cwd: root });
    const fetchedSha = runGit(['rev-parse', STATE_TRACKING_REF], { cwd: root });
    if (fetchedSha !== remoteStateSha) {
      throw new WeeklyStateError('REMOTE_MOVED', 'The weekly state ref changed during fetch; retry preflight.');
    }
    return { parentSha: fetchedSha, mainSha, state: readState(root, fetchedSha) };
  }
  if (localTrackingSha) {
    throw new WeeklyStateError('STATE_REF_MISSING', 'The remote state branch disappeared after being present locally; refusing to reinitialize it.');
  }
  return { parentSha: mainSha, mainSha, state: null };
}

function readState(root, ref) {
  const result = spawnSync('git', ['show', `${ref}:${STATE_FILE}`], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 2 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new WeeklyStateError('STATE_CORRUPT', 'The weekly state branch does not contain its state record.');
  }
  try {
    const state = JSON.parse(result.stdout);
    validateState(state);
    return state;
  } catch (error) {
    if (error instanceof WeeklyStateError) throw error;
    throw new WeeklyStateError('STATE_CORRUPT', 'The weekly state record is not valid JSON.');
  }
}

function validateState(state) {
  const terminalStages = ['BLOCKED', 'COMPLETE', 'NO_CHANGE_REQUIRED'];
  const validStatus = ['ACTIVE', 'RELEASED', 'COMPLETE', 'NO_CHANGE_REQUIRED'].includes(state?.status);
  const validStage = CYCLE_STAGES.includes(state?.stage) || terminalStages.includes(state?.stage);
  let dateMatchesCycle = false;
  try { dateMatchesCycle = cycleIdForDate(state?.scheduledDate) === state?.cycleId; } catch {}
  const statusMatchesStage = state?.status === 'ACTIVE'
    ? CYCLE_STAGES.includes(state?.stage)
    : state?.status === 'RELEASED'
      ? state?.stage === 'BLOCKED'
      : state?.stage === state?.status;
  if (!state || state.schemaVersion !== 1 || !dateMatchesCycle ||
      typeof state.claimId !== 'string' || !state.claimId || !validStatus || !validStage ||
      !statusMatchesStage || !Array.isArray(state.events)) {
    throw new WeeklyStateError('STATE_CORRUPT', 'The weekly state record has an unsupported shape.');
  }
}

function appendEvent(state, type, at, details = {}) {
  const events = Array.isArray(state.events) ? [...state.events] : [];
  events.push({ at, type, stage: state.stage, ...details });
  return events.slice(-250);
}

function cleanRecordPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new WeeklyStateError('INVALID_PATCH', 'Run-record patch must be a JSON object.');
  }
  const keys = Object.keys(patch);
  const invalid = keys.filter(key => !RECORD_FIELDS.has(key));
  if (invalid.length) throw new WeeklyStateError('INVALID_PATCH', `Unsupported run-record fields: ${invalid.join(', ')}.`);
  return patch;
}

function createCommit(root, parentSha, state, message) {
  const tempDir = mkdtempSync(join(tmpdir(), 'lgsw-weekly-index-'));
  const tempIndex = join(tempDir, 'index');
  const indexEnv = { GIT_INDEX_FILE: tempIndex };
  try {
    runGit(['read-tree', parentSha], { cwd: root, env: indexEnv });
    const blobSha = runGit(['hash-object', '-w', '--stdin'], {
      cwd: root,
      input: `${JSON.stringify(state, null, 2)}\n`,
    });
    runGit(['update-index', '--add', '--cacheinfo', `100644,${blobSha},${STATE_FILE}`], { cwd: root, env: indexEnv });
    const treeSha = runGit(['write-tree'], { cwd: root, env: indexEnv });
    return runGit(['commit-tree', treeSha, '-p', parentSha, '-m', message], { cwd: root });
  } finally {
    try { rmSync(tempIndex, { force: true }); } catch {}
    try { rmSync(`${tempIndex}.lock`, { force: true }); } catch {}
    try { rmSync(tempDir, { force: true }); } catch {}
  }
}

function candidate(root, snapshot, state, message) {
  const commitSha = createCommit(root, snapshot.parentSha, state, message);
  return { root, baseSha: snapshot.parentSha, commitSha, state };
}

export function prepareClaim(repoPath, {
  scheduledDate,
  executionId,
  environment,
  recoveryClaimId = null,
  previousRunInactive = false,
  recoveryEvidence = null,
  now = new Date().toISOString(),
}) {
  const cycleId = cycleIdForDate(scheduledDate);
  if (typeof executionId !== 'string' || !executionId.trim()) {
    throw new WeeklyStateError('MISSING_EXECUTION_ID', 'An execution identifier is required.');
  }
  const root = resolveRoot(repoPath);
  const snapshot = fetchSnapshot(root);
  const previous = snapshot.state;
  if (['COMPLETE', 'NO_CHANGE_REQUIRED'].includes(previous?.status) && previous.cycleId === cycleId) {
    return { noOp: true, state: previous };
  }
  if (previous?.status === 'ACTIVE') {
    if (!recoveryClaimId || recoveryClaimId !== previous.claimId || previousRunInactive !== true ||
        typeof recoveryEvidence !== 'string' || !recoveryEvidence.trim()) {
      throw new WeeklyStateError('LOCK_HELD', `Weekly cycle lock is active for ${previous.cycleId}; reconcile the owning run before recovery.`);
    }
    if (previous.cycleId !== cycleId) {
      throw new WeeklyStateError('ACTIVE_OTHER_CYCLE', `Unfinished cycle ${previous.cycleId} blocks ${cycleId}.`);
    }
  } else if (previous && previous.cycleId !== cycleId &&
      !['COMPLETE', 'NO_CHANGE_REQUIRED'].includes(previous.status)) {
    throw new WeeklyStateError('UNFINISHED_CYCLE', `Unfinished cycle ${previous.cycleId} must be reconciled before starting ${cycleId}.`);
  }
  const claimId = randomUUID();
  const recovering = previous?.status === 'ACTIVE';
  const resumable = previous?.cycleId === cycleId && ['RELEASED', 'ACTIVE'].includes(previous?.status);
  const state = resumable ? {
    ...previous,
    claimId,
    status: 'ACTIVE',
    stage: 'PREFLIGHT',
    executionId,
    environment: environment || 'unspecified',
    attempt: (previous.attempt || 1) + 1,
    acquiredAt: now,
    lastProgressAt: now,
    recovery: recovering ? { previousClaimId: previous.claimId, evidence: recoveryEvidence.trim(), verifiedAt: now } : previous.recovery ?? null,
    events: appendEvent(previous, recovering ? 'RECOVERED' : 'RESUMED', now, { executionId }),
  } : {
    schemaVersion: 1,
    cycleId,
    scheduledDate,
    status: 'ACTIVE',
    stage: 'PREFLIGHT',
    claimId,
    executionId,
    environment: environment || 'unspecified',
    attempt: 1,
    acquiredAt: now,
    lastProgressAt: now,
    startingMainSha: snapshot.mainSha,
    startingProductionIdentity: null,
    workingBranch: null,
    proposedScenarioIds: [],
    acceptedScenarioIds: [],
    prNumber: null,
    validatedPrRevision: null,
    prValidationRunId: null,
    mergedSourceSha: null,
    mainValidationRunId: null,
    artifactId: null,
    publisherRunId: null,
    ghPagesSha: null,
    pagesDeploymentRunId: null,
    liveManifestIdentity: null,
    result: null,
    blockers: [],
    recovery: null,
    events: [{ at: now, type: 'CLAIMED', stage: 'PREFLIGHT', executionId }],
  };
  return candidate(root, snapshot, state, `weekly automation claim ${cycleId}`);
}

export function prepareAdvance(repoPath, { claimId, stage, patch = {}, now = new Date().toISOString() }) {
  if (!CYCLE_STAGES.includes(stage) && stage !== 'BLOCKED' && stage !== 'NO_CHANGE_REQUIRED') {
    throw new WeeklyStateError('INVALID_STAGE', `Unknown cycle stage: ${stage}`);
  }
  const root = resolveRoot(repoPath);
  const snapshot = fetchSnapshot(root);
  const previous = snapshot.state;
  if (!previous || previous.status !== 'ACTIVE' || previous.claimId !== claimId) {
    throw new WeeklyStateError('CLAIM_MISMATCH', 'This execution does not own the active weekly cycle claim.');
  }
  if (stage === 'BLOCKED' || stage === 'NO_CHANGE_REQUIRED') {
    throw new WeeklyStateError('USE_RELEASE', `Use release --outcome ${stage} for a terminal stage.`);
  }
  const currentIndex = CYCLE_STAGES.indexOf(previous.stage);
  const nextIndex = CYCLE_STAGES.indexOf(stage);
  if (nextIndex < currentIndex || nextIndex > currentIndex + 1) {
    throw new WeeklyStateError('INVALID_TRANSITION', `Cannot advance from ${previous.stage} to ${stage}.`);
  }
  const safePatch = cleanRecordPatch(patch);
  const identity = Object.hasOwn(safePatch, 'startingProductionIdentity')
    ? safePatch.startingProductionIdentity : previous.startingProductionIdentity;
  if (nextIndex >= CYCLE_STAGES.indexOf('HEALTH_GATE_PASSED')
    && (!identity || Array.isArray(identity) || typeof identity.sourceSha !== 'string' || !identity.sourceSha.trim())) {
    throw new WeeklyStateError('MISSING_HEALTH_EVIDENCE', 'Record the verified starting production source revision before passing the health gate.');
  }
  const state = {
    ...previous,
    ...safePatch,
    status: 'ACTIVE',
    stage,
    lastProgressAt: now,
    events: appendEvent(previous, 'ADVANCED', now, { stage }),
  };
  return candidate(root, snapshot, state, `weekly automation ${stage.toLowerCase().replaceAll('_', ' ')} ${state.cycleId}`);
}

export function prepareRelease(repoPath, { claimId, outcome, details = {}, now = new Date().toISOString() }) {
  const root = resolveRoot(repoPath);
  const snapshot = fetchSnapshot(root);
  const previous = snapshot.state;
  if (!previous || previous.status !== 'ACTIVE' || previous.claimId !== claimId) {
    throw new WeeklyStateError('CLAIM_MISMATCH', 'This execution does not own the active weekly cycle claim.');
  }
  const safePatch = cleanRecordPatch(details);
  let state;
  if (outcome === 'COMPLETE') {
    if (previous.stage !== 'LIVE_VERIFIED') {
      throw new WeeklyStateError('INCOMPLETE_RELEASE', 'A cycle can complete only after LIVE_VERIFIED.');
    }
    state = { ...previous, ...safePatch, status: 'COMPLETE', stage: 'COMPLETE', result: safePatch.result || 'COMPLETE — DEPLOYED AND LIVE VERIFIED' };
  } else if (outcome === 'NO_CHANGE_REQUIRED') {
    if (!['PREFLIGHT', 'HEALTH_GATE_PASSED'].includes(previous.stage)) {
      throw new WeeklyStateError('INCOMPLETE_NOOP', 'A no-op can be recorded only before planning or authoring.');
    }
    state = { ...previous, ...safePatch, status: 'NO_CHANGE_REQUIRED', stage: 'NO_CHANGE_REQUIRED', result: safePatch.result || 'COMPLETE — VERIFIED NO-OP' };
  } else if (outcome === 'BLOCKED') {
    state = { ...previous, ...safePatch, status: 'RELEASED', stage: 'BLOCKED', result: safePatch.result || 'BLOCKED' };
  } else {
    throw new WeeklyStateError('INVALID_OUTCOME', 'Outcome must be COMPLETE, NO_CHANGE_REQUIRED, or BLOCKED.');
  }
  state.lastProgressAt = now;
  state.events = appendEvent(previous, outcome, now, { outcome });
  return candidate(root, snapshot, state, `weekly automation ${outcome.toLowerCase().replaceAll('_', ' ')} ${state.cycleId}`);
}

export function publishCandidate(prepared) {
  if (prepared.noOp) return { noOp: true, state: prepared.state };
  try {
    runGit(['push', '--porcelain', 'origin', `${prepared.commitSha}:${STATE_REF}`], { cwd: prepared.root });
  } catch (error) {
    throw new WeeklyStateError('CLAIM_RACE_OR_PUSH_FAILURE', `Weekly state update was not published; no force-push was attempted. ${error.message}`);
  }
  return { noOp: false, state: prepared.state, commitSha: prepared.commitSha };
}

export function inspectRemoteState(repoPath) {
  const root = resolveRoot(repoPath);
  const snapshot = fetchSnapshot(root);
  return { mainSha: snapshot.mainSha, state: snapshot.state };
}

export function verifyActiveClaim(repoPath, claimId) {
  const { state } = inspectRemoteState(repoPath);
  if (!state || state.status !== 'ACTIVE' || state.claimId !== claimId) {
    throw new WeeklyStateError('CLAIM_MISMATCH', 'This execution does not own the active weekly cycle claim.');
  }
  return state;
}

function parseCli(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let i = 0; i < rest.length; i += 1) {
    const key = rest[i];
    if (!key.startsWith('--')) throw new WeeklyStateError('INVALID_ARGUMENT', `Unexpected argument: ${key}`);
    const value = rest[i + 1];
    options[key.slice(2)] = value && !value.startsWith('--') ? rest[++i] : true;
  }
  return { command, options };
}

function readPatchFile(path) {
  if (!path) return {};
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new WeeklyStateError('INVALID_PATCH', 'Could not read JSON run-record file.');
  }
}

function print(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

async function main(argv) {
  const { command, options } = parseCli(argv);
  if (command === 'cycle-id') {
    print({ cycleId: cycleIdForDate(options.date) });
    return;
  }
  if (command === 'claim') {
    const prepared = prepareClaim(process.cwd(), {
      scheduledDate: options['scheduled-date'],
      executionId: options['execution-id'] || process.env.CODEX_EXECUTION_ID || randomUUID(),
      environment: options.environment || process.env.CODEX_EXECUTION_ENVIRONMENT || 'unspecified',
      recoveryClaimId: options['recovery-claim-id'] || null,
      previousRunInactive: options['previous-run-inactive'] === 'true',
      recoveryEvidence: options['recovery-evidence'] || null,
    });
    print(publishCandidate(prepared));
    return;
  }
  if (command === 'inspect') {
    print(inspectRemoteState(process.cwd()));
    return;
  }
  if (command === 'verify-claim') {
    print({ verified: true, state: verifyActiveClaim(process.cwd(), options['claim-id']) });
    return;
  }
  if (command === 'advance') {
    const prepared = prepareAdvance(process.cwd(), {
      claimId: options['claim-id'],
      stage: options.stage,
      patch: readPatchFile(options['record-file']),
    });
    print(publishCandidate(prepared));
    return;
  }
  if (command === 'release') {
    const prepared = prepareRelease(process.cwd(), {
      claimId: options['claim-id'],
      outcome: options.outcome,
      details: readPatchFile(options['record-file']),
    });
    print(publishCandidate(prepared));
    return;
  }
  throw new WeeklyStateError('USAGE', 'Usage: weekly-automation-state.mjs cycle-id --date YYYY-MM-DD | inspect | claim --scheduled-date YYYY-MM-DD --execution-id ID | verify-claim --claim-id ID | advance --claim-id ID --stage STAGE [--record-file FILE] | release --claim-id ID --outcome COMPLETE|BLOCKED|NO_CHANGE_REQUIRED [--record-file FILE]');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write(`${error.code || error.name}: ${error.message}\n`);
    process.exitCode = 1;
  });
}
