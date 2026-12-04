import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const RELEASE_MANIFEST_NAME = 'release-manifest.json';
export const RELEASE_BASE_PATH = '/lets-go-shall-we/';

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function isProductionSource({ currentBranch, sourceBranch, sourceRef, sourceEvent }) {
  const branchName = sourceBranch || currentBranch;
  return branchName === 'main'
    && (!currentBranch || currentBranch === 'main')
    && (!sourceRef || sourceRef === 'refs/heads/main')
    && (!sourceEvent || sourceEvent === 'push');
}

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

function safeFile(root, relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0 || path.isAbsolute(relativePath)) {
    throw new Error(`Invalid release asset path: ${String(relativePath)}`);
  }
  const full = path.resolve(root, relativePath);
  if (full !== root && !full.startsWith(`${root}${path.sep}`)) throw new Error(`Release asset escapes output directory: ${relativePath}`);
  return full;
}

function htmlAssets(html) {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js)["'][^>]*>/gi)].map(match => match[1]);
  const styles = [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+\.css)["'])[^>]*>/gi)].map(match => match[1]);
  return { scripts, styles };
}

function assetPathFromUrl(source) {
  let normalized = source;
  while (normalized.startsWith('/')) normalized = normalized.slice(1);
  const base = RELEASE_BASE_PATH.startsWith('/') ? RELEASE_BASE_PATH.slice(1) : RELEASE_BASE_PATH;
  return normalized.startsWith(base) ? normalized.slice(base.length) : normalized;
}

async function filesUnder(directory, prefix = '') {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true }).catch(error => error.code === 'ENOENT' ? [] : Promise.reject(error))) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) output.push(...await filesUnder(path.join(directory, entry.name), relative));
    else if (entry.isFile()) output.push(relative);
    else throw new Error(`Unexpected non-file scenario asset: ${relative}`);
  }
  return output;
}

export async function verifyReleaseDirectory(directory, { expectedSourceSha, requireProduction = true } = {}) {
  const root = path.resolve(directory);
  let manifest;
  try {
    manifest = JSON.parse(await readFile(path.join(root, RELEASE_MANIFEST_NAME), 'utf8'));
  } catch (error) {
    throw new Error(`Release manifest is missing or malformed: ${error.message}`);
  }
  if (manifest.schema !== 'lgsw.release-manifest.v1') throw new Error('Unsupported release manifest schema.');
  if (requireProduction && manifest.channel !== 'production') throw new Error(`Release channel must be production; found ${manifest.channel}.`);
  if (!/^[a-f0-9]{40}$/i.test(manifest.source?.commit ?? '')) throw new Error('Manifest source commit must be a full Git SHA.');
  if (!/^[a-f0-9]{40}$/i.test(manifest.source?.tree ?? '')) throw new Error('Manifest source tree must be a full Git tree SHA.');
  if (expectedSourceSha && manifest.source.commit.toLowerCase() !== expectedSourceSha.toLowerCase()) throw new Error('Manifest source commit does not match the expected source SHA.');
  if (manifest.source.dirty !== false) throw new Error('Release source must be clean.');
  if (!Number.isSafeInteger(manifest.registryCount) || manifest.registryCount < 1) throw new Error('Manifest registry count must be a positive integer.');
  if (manifest.basePath !== RELEASE_BASE_PATH) throw new Error('Manifest base path is incorrect.');
  if (requireProduction && (manifest.validation?.status !== 'passed' || !manifest.validation?.runId || manifest.validation?.sourceSha !== manifest.source.commit)) {
    throw new Error('Manifest lacks successful validation evidence for this exact source commit.');
  }

  const htmlPath = safeFile(root, manifest.html?.path);
  const htmlBytes = await readFile(htmlPath);
  if (htmlBytes.length !== manifest.html.sizeBytes || sha256(htmlBytes) !== manifest.html.sha256) throw new Error('Generated HTML size or SHA-256 does not match the manifest.');
  const html = htmlBytes.toString('utf8');
  if (!html.includes(`name="lgsw-release-manifest" content="${RELEASE_BASE_PATH}${RELEASE_MANIFEST_NAME}"`)) throw new Error('HTML does not declare the canonical release manifest path.');
  const { scripts, styles } = htmlAssets(html);
  if (scripts.length === 0 || styles.length === 0) throw new Error('Generated HTML must reference JavaScript and CSS assets.');

  if (!Array.isArray(manifest.assets) || manifest.assets.length < 3) throw new Error('Manifest must include JavaScript, CSS, and build identity assets.');
  const kinds = new Set();
  const assetPaths = new Set();
  for (const asset of manifest.assets) {
    if (!['javascript', 'stylesheet', 'build-identity', 'scenario-data', 'asset'].includes(asset.kind)) throw new Error(`Unsupported manifest asset kind: ${String(asset.kind)}`);
    if (asset.kind === 'build-identity' && kinds.has(asset.kind)) throw new Error(`Duplicate manifest asset kind: ${asset.kind}`);
    if (assetPaths.has(asset.path)) throw new Error(`Duplicate manifest asset path: ${asset.path}`);
    assetPaths.add(asset.path);
    kinds.add(asset.kind);
    if (!/^[a-f0-9]{64}$/i.test(asset.sha256 ?? '') || !Number.isSafeInteger(asset.sizeBytes) || asset.sizeBytes < 0) throw new Error(`Invalid size or SHA-256 metadata for ${asset.path}.`);
    const assetPath = safeFile(root, asset.path);
    const bytes = await readFile(assetPath).catch(() => { throw new Error(`Referenced release asset is missing: ${asset.path}`); });
    if (bytes.length !== asset.sizeBytes || sha256(bytes) !== asset.sha256) throw new Error(`Release asset size or SHA-256 mismatch: ${asset.path}`);
    if (asset.entry && asset.kind === 'javascript' && !scripts.some(src => src.endsWith(`/${asset.path.replaceAll('\\', '/')}`))) throw new Error(`HTML does not reference entry JavaScript asset ${asset.path}.`);
    if (asset.entry && asset.kind === 'stylesheet' && !styles.some(href => href.endsWith(`/${asset.path.replaceAll('\\', '/')}`))) throw new Error(`HTML does not reference entry stylesheet ${asset.path}.`);
    if (asset.kind === 'javascript' && asset.entry) {
      const js = bytes.toString('utf8');
      if (!js.includes(manifest.source.commit) || !js.includes(manifest.source.tree)) throw new Error('JavaScript bundle does not contain the manifest source identity.');
    }
  }
  for (const kind of ['javascript', 'stylesheet', 'build-identity']) if (!kinds.has(kind)) throw new Error(`Manifest is missing its ${kind} asset.`);

  const identityAsset = manifest.assets.find(asset => asset.kind === 'build-identity');
  const identity = JSON.parse(await readFile(safeFile(root, identityAsset.path), 'utf8'));
  if (identity.channel !== manifest.channel || identity.sourceSha !== manifest.source.commit || identity.sourceTree !== manifest.source.tree || identity.registryCount !== manifest.registryCount || identity.dirty !== false) {
    throw new Error('Build identity artifact disagrees with the release manifest.');
  }
  if (identity.releaseAssets !== undefined) {
    if (!Array.isArray(identity.releaseAssets) || !identity.releaseAssets.length) throw new Error('Build identity has an empty or invalid release asset inventory.');
    const expectedAssets = new Map();
    for (const item of identity.releaseAssets) {
      if (!item || typeof item.path !== 'string' || !item.path || item.path === identityAsset.path || item.path === RELEASE_MANIFEST_NAME || !/^[a-f0-9]{64}$/i.test(item.sha256 ?? '') || !Number.isSafeInteger(item.sizeBytes) || item.sizeBytes < 0) {
        throw new Error('Build identity contains invalid release asset metadata.');
      }
      if (expectedAssets.has(item.path)) throw new Error(`Build identity repeats release asset ${item.path}.`);
      expectedAssets.set(item.path, item);
      const bytes = await readFile(safeFile(root, item.path)).catch(() => { throw new Error(`Build identity references missing asset ${item.path}.`); });
      if (bytes.length !== item.sizeBytes || sha256(bytes) !== item.sha256) throw new Error(`Build identity asset size or SHA-256 mismatch: ${item.path}.`);
    }
    const actual = (await filesUnder(root)).filter(file => file !== identityAsset.path && file !== RELEASE_MANIFEST_NAME).sort();
    const expected = [...expectedAssets.keys()].sort();
    if (actual.length !== expected.length || actual.some((file, index) => file !== expected[index])) throw new Error('Release output contains a missing or unexpected asset.');
    const manifestFiles = new Map(manifest.assets.filter(asset => asset.kind !== 'build-identity').map(asset => [asset.path, asset]));
    const htmlRecord = expectedAssets.get(manifest.html.path);
    if (!htmlRecord || htmlRecord.sizeBytes !== manifest.html.sizeBytes || htmlRecord.sha256 !== manifest.html.sha256) throw new Error('Manifest HTML does not match the complete build asset inventory.');
    expectedAssets.delete(manifest.html.path);
    if (manifestFiles.size !== expectedAssets.size) throw new Error('Release manifest does not cover every build asset.');
    for (const [assetPath, record] of expectedAssets) {
      const listed = manifestFiles.get(assetPath);
      if (!listed || listed.sizeBytes !== record.sizeBytes || listed.sha256 !== record.sha256) throw new Error(`Manifest does not match build asset ${assetPath}.`);
    }
    for (const source of scripts) {
      const assetPath = assetPathFromUrl(source);
      const listed = manifestFiles.get(assetPath);
      if (!listed || listed.kind !== 'javascript' || listed.entry !== true) throw new Error(`HTML entry script is missing from the release manifest: ${assetPath}.`);
    }
    for (const source of styles) {
      const assetPath = assetPathFromUrl(source);
      const listed = manifestFiles.get(assetPath);
      if (!listed || listed.kind !== 'stylesheet' || listed.entry !== true) throw new Error(`HTML stylesheet is missing from the release manifest: ${assetPath}.`);
    }
  }
  if (identity.scenarioAssets !== undefined) {
    if (!Array.isArray(identity.scenarioAssets) || !identity.scenarioAssets.length) throw new Error('Build identity has an empty or invalid scenario asset inventory.');
    const expectedScenarioAssets = new Map();
    let scenarioCount = 0;
    for (const item of identity.scenarioAssets) {
      if (!item || typeof item.path !== 'string' || !item.path.startsWith('scenario-data/') || !/^[a-f0-9]{64}$/i.test(item.sha256 ?? '') || !Number.isSafeInteger(item.sizeBytes) || item.sizeBytes < 0 || !Number.isSafeInteger(item.scenarioCount) || item.scenarioCount < 1) {
        throw new Error('Build identity contains invalid scenario asset metadata.');
      }
      if (expectedScenarioAssets.has(item.path)) throw new Error(`Build identity repeats scenario asset ${item.path}.`);
      scenarioCount += item.scenarioCount;
      expectedScenarioAssets.set(item.path, item);
    }
    if (scenarioCount !== manifest.registryCount) throw new Error('Build identity scenario asset count does not match the registry count.');
    const manifestScenarioAssets = new Map(manifest.assets.filter(asset => asset.kind === 'scenario-data').map(asset => [asset.path, asset]));
    if (manifestScenarioAssets.size !== expectedScenarioAssets.size) throw new Error('Release manifest scenario asset inventory is incomplete.');
    for (const [assetPath, expected] of expectedScenarioAssets) {
      const actual = manifestScenarioAssets.get(assetPath);
      if (!actual || actual.sizeBytes !== expected.sizeBytes || actual.sha256 !== expected.sha256) throw new Error(`Scenario asset does not match the exact build identity: ${assetPath}.`);
    }
    const actualPaths = await filesUnder(path.join(root, 'scenario-data'), 'scenario-data');
    if (actualPaths.length !== expectedScenarioAssets.size || actualPaths.some(assetPath => !expectedScenarioAssets.has(assetPath))) throw new Error('Scenario data directory contains missing or unexpected files.');
  } else if (manifest.assets.some(asset => asset.kind === 'scenario-data')) {
    throw new Error('Manifest lists scenario data without a build identity inventory.');
  }
  return manifest;
}

export async function createReleaseManifest({ directory, repoRoot, channel, runId, workflowName, expectedSourceSha }) {
  const root = path.resolve(repoRoot);
  const dist = path.resolve(directory);
  if (!['validation', 'production'].includes(channel)) throw new Error('Manifest channel must be validation or production.');
  const sourceCommit = git(root, 'rev-parse', 'HEAD');
  const sourceTree = git(root, 'rev-parse', 'HEAD^{tree}');
  if (expectedSourceSha && sourceCommit.toLowerCase() !== expectedSourceSha.toLowerCase()) throw new Error('Checked-out source does not match the expected GitHub source SHA.');
  if (channel === 'production' && !isProductionSource({
    currentBranch: git(root, 'branch', '--show-current'),
    sourceBranch: process.env.GITHUB_REF_NAME,
    sourceRef: process.env.GITHUB_REF,
    sourceEvent: process.env.GITHUB_EVENT_NAME,
  })) throw new Error('Production manifest can only be built from a push to main.');
  if (channel === 'production' && git(root, 'status', '--porcelain')) throw new Error('Production manifest requires a clean source worktree.');
  if (!runId || !workflowName) throw new Error('A validation workflow name and run ID are required.');

  const identity = JSON.parse(await readFile(path.join(dist, 'lgsw-build-identity.json'), 'utf8'));
  if (identity.sourceSha !== sourceCommit || identity.sourceTree !== sourceTree || identity.channel !== channel || identity.dirty !== false || identity.workflowRunId !== String(runId)) {
    throw new Error('Compiled build identity does not match the checked-out source and validation run.');
  }
  const htmlBytes = await readFile(path.join(dist, 'index.html'));
  const { scripts, styles } = htmlAssets(htmlBytes.toString('utf8'));
  if (scripts.length !== 1 || styles.length !== 1) throw new Error('Expected exactly one application JavaScript bundle and stylesheet in generated HTML.');
  const referenced = [];
  if (identity.releaseAssets !== undefined) {
    if (!Array.isArray(identity.releaseAssets) || !identity.releaseAssets.length) throw new Error('Build identity release asset inventory is invalid.');
    const scriptPaths = new Set(scripts.map(assetPathFromUrl));
    const stylePaths = new Set(styles.map(assetPathFromUrl));
    for (const asset of identity.releaseAssets) {
      const assetPath = asset.path;
      const kind = assetPath === 'index.html' ? null
        : assetPath.startsWith('scenario-data/') ? 'scenario-data'
          : /\.(?:m?js)$/i.test(assetPath) ? 'javascript'
            : /\.css$/i.test(assetPath) ? 'stylesheet' : 'asset';
      if (assetPath === 'index.html') continue;
      referenced.push({ kind, path: assetPath, expectedSizeBytes: asset.sizeBytes, expectedSha256: asset.sha256, entry: scriptPaths.has(assetPath) || stylePaths.has(assetPath) });
    }
    referenced.push({ kind: 'build-identity', path: 'lgsw-build-identity.json' });
  } else {
    referenced.push(
      { kind: 'javascript', path: scripts[0].replace(/^\//, ''), entry: true },
      { kind: 'stylesheet', path: styles[0].replace(/^\//, ''), entry: true },
      { kind: 'build-identity', path: 'lgsw-build-identity.json' },
    );
  }
  if (identity.scenarioAssets !== undefined && identity.releaseAssets === undefined) {
    if (!Array.isArray(identity.scenarioAssets)) throw new Error('Build identity scenario asset inventory is invalid.');
    for (const asset of identity.scenarioAssets) referenced.push({ kind: 'scenario-data', path: asset.path, expectedSizeBytes: asset.sizeBytes, expectedSha256: asset.sha256 });
  }
  for (const entry of referenced) if (entry.path.startsWith(RELEASE_BASE_PATH.slice(1))) entry.path = entry.path.slice(RELEASE_BASE_PATH.length - 1);
  const assets = [];
  for (const entry of referenced) {
    const bytes = await readFile(safeFile(dist, entry.path));
    if (entry.expectedSizeBytes !== undefined && (bytes.length !== entry.expectedSizeBytes || sha256(bytes) !== entry.expectedSha256)) throw new Error(`Scenario asset does not match the build identity: ${entry.path}.`);
    assets.push({ kind: entry.kind, path: entry.path, sizeBytes: bytes.length, sha256: sha256(bytes), ...(entry.entry ? { entry: true } : {}) });
  }
  const manifest = {
    schema: 'lgsw.release-manifest.v1',
    channel,
    source: { commit: sourceCommit, tree: sourceTree, dirty: false },
    registryCount: identity.registryCount,
    basePath: RELEASE_BASE_PATH,
    toolchain: { node: process.version, npm: process.env.npm_config_user_agent?.match(/npm\/[^ ]+/)?.[0]?.slice(4) ?? null, vite: JSON.parse(await readFile(path.join(root, 'node_modules/vite/package.json'), 'utf8')).version },
    configuration: { viteConfigSha256: sha256(await readFile(path.join(root, 'vite.config.ts'))) },
    validation: { workflowName, runId: String(runId), sourceSha: sourceCommit, status: 'passed' },
    html: { path: 'index.html', sizeBytes: htmlBytes.length, sha256: sha256(htmlBytes) },
    assets,
  };
  await writeFile(path.join(dist, RELEASE_MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await verifyReleaseDirectory(dist, { expectedSourceSha: sourceCommit, requireProduction: channel === 'production' });
  return manifest;
}

export function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith('--')) throw new Error(`Unexpected argument: ${key}`);
    const value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${key}`);
    result[key.slice(2)] = value;
  }
  return result;
}
