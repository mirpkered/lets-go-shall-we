import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function filesUnder(root, current = root, prefix = '') {
  const entries = await readdir(current, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(root, path.join(current, entry.name), relative));
    else if (entry.isFile()) result.push(relative);
    else throw new Error(`Build output contains an unsupported filesystem entry: ${relative}`);
  }
  return result;
}

export async function finalizeBuildAssetInventory(directory) {
  const root = path.resolve(directory);
  const identityPath = path.join(root, 'lgsw-build-identity.json');
  const identity = JSON.parse(await readFile(identityPath, 'utf8'));
  const files = (await filesUnder(root)).filter((file) => file !== 'lgsw-build-identity.json' && file !== 'release-manifest.json').sort();
  if (!files.includes('index.html')) throw new Error('Build output is missing index.html.');
  const html = await readFile(path.join(root, 'index.html'), 'utf8');
  const entryMatch = html.match(/<script\b[^>]*\bsrc=["']([^"']+\/assets\/index-[\w-]+\.js)["'][^>]*>/i);
  if (!entryMatch) throw new Error('Build output has no identifiable application entry script.');
  const entryPath = entryMatch[1].replace(/^\/lets-go-shall-we\//, '').replace(/^\//, '');
  const entryScript = await readFile(path.join(root, entryPath), 'utf8');
  const textSamples = [];
  if (identity.scenarioAssets !== undefined) {
    if (!Array.isArray(identity.scenarioAssets) || identity.scenarioAssets.length === 0) throw new Error('Build identity has an invalid scenario asset inventory.');
    for (const file of files.filter((relative) => relative.startsWith('scenario-data/') && relative.endsWith('.json'))) {
      const payload = JSON.parse(await readFile(path.join(root, file), 'utf8'));
      for (const scenario of payload.scenarios ?? []) {
        for (const scene of Object.values(scenario.scenes ?? {})) {
          if (typeof scene?.text !== 'string') continue;
          const words = scene.text.replace(/\s+/g, ' ').trim().split(' ');
          if (words.length >= 9) textSamples.push(words.slice(3, 9).join(' '));
          if (textSamples.length >= 12) break;
        }
        if (textSamples.length >= 12) break;
      }
      if (textSamples.length >= 12) break;
    }
    if (textSamples.length < 8) throw new Error('Production build output lacks enough generated story text for the eager-bundle guard.');
    if (textSamples.some((sample) => entryScript.includes(sample))) throw new Error('Authored Adventure narrative was found in the initial JavaScript entry; story groups must remain deferred.');
  }
  const releaseAssets = [];
  for (const file of files) {
    const bytes = await readFile(path.join(root, file));
    releaseAssets.push({ path: file, sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  identity.releaseAssets = releaseAssets;
  await writeFile(identityPath, `${JSON.stringify(identity, null, 2)}\n`, 'utf8');
  return { assets: releaseAssets.length, executable: releaseAssets.filter(({ path: file }) => /\.(?:m?js)$/i.test(file)).length, deferredStoryTextSamples: textSamples.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const directory = process.argv.includes('--dist') ? process.argv[process.argv.indexOf('--dist') + 1] : 'dist';
    if (!directory || directory.startsWith('--')) throw new Error('Provide an output directory with --dist.');
    console.log(JSON.stringify(await finalizeBuildAssetInventory(directory)));
  } catch (error) {
    console.error(`Build asset inventory failed: ${error.stack ?? error.message}`);
    process.exitCode = 1;
  }
}
