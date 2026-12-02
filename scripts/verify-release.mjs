import { pathToFileURL } from 'node:url';
import { verifyReleaseDirectory, parseArgs } from './release-manifest.mjs';

try {
  const args = parseArgs(process.argv.slice(2));
  const directory = args.dist ?? 'dist';
  const manifest = await verifyReleaseDirectory(directory, { expectedSourceSha: args['expected-source-sha'], requireProduction: args.channel !== 'validation' });
  console.log(JSON.stringify({ verified: true, sourceSha: manifest.source.commit, sourceTree: manifest.source.tree, registryCount: manifest.registryCount, channel: manifest.channel, assets: manifest.assets }, null, 2));
} catch (error) {
  console.error(`Release verification failed: ${error.message}`);
  process.exitCode = 1;
}
