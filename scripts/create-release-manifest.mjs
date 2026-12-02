import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReleaseManifest, parseArgs } from './release-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  const args = parseArgs(process.argv.slice(2));
  if (!args.dist || !args.channel || !args['run-id'] || !args['workflow-name']) throw new Error('Usage: node scripts/create-release-manifest.mjs --dist dist --channel validation|production --run-id ID --workflow-name NAME --expected-source-sha SHA');
  const manifest = await createReleaseManifest({ directory: args.dist, repoRoot: root, channel: args.channel, runId: args['run-id'], workflowName: args['workflow-name'], expectedSourceSha: args['expected-source-sha'] });
  console.log(JSON.stringify({ sourceSha: manifest.source.commit, sourceTree: manifest.source.tree, registryCount: manifest.registryCount, assets: manifest.assets, manifest: 'dist/release-manifest.json' }, null, 2));
} catch (error) {
  console.error(`Release manifest creation failed: ${error.message}`);
  process.exitCode = 1;
}
