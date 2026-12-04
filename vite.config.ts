import { defineConfig } from 'vitest/config';
import { execFileSync } from 'node:child_process';
import { SCENARIO_ASSETS, SCENARIO_INDEX } from './src/generated/scenario-runtime';

function gitValue(args: string[]): string | null {
  try { return execFileSync('git', args, { encoding: 'utf8' }).trim(); }
  catch { return null; }
}

function buildIdentity() {
  const requested = process.env.LGSW_BUILD_CHANNEL;
  const channel = requested === 'production' || requested === 'validation'
    ? requested
    : 'development';
  const sourceSha = gitValue(['rev-parse', 'HEAD']);
  const sourceTree = gitValue(['rev-parse', 'HEAD^{tree}']);
  const dirty = !!gitValue(['status', '--porcelain']);
  const workflowRunId = process.env.LGSW_WORKFLOW_RUN_ID ?? null;
  if (channel !== 'development' && (!sourceSha || !sourceTree || !workflowRunId)) {
    throw new Error('Validation and production builds require Git identity and LGSW_WORKFLOW_RUN_ID.');
  }
  if (channel === 'production' && dirty) throw new Error('Production builds require a clean source worktree.');
  return {
    channel,
    sourceSha,
    sourceTree,
    dirty,
    registryCount: SCENARIO_INDEX.length,
    workflowRunId,
    scenarioAssets: SCENARIO_ASSETS.map(({ groupId, path, sizeBytes, sha256, scenarioIds }) => ({ groupId, path, sizeBytes, sha256, scenarioCount: scenarioIds.length })),
  };
}

export default defineConfig(() => {
  const identity = buildIdentity();
  return {
  base: '/lets-go-shall-we/',
  define: { __LGSW_BUILD_IDENTITY__: JSON.stringify(identity) },
  plugins: [{
    name: 'lgsw-build-identity',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'lgsw-build-identity.json', source: `${JSON.stringify(identity, null, 2)}\n` });
    },
  }],
  test: { environment: 'node' },
  };
});
