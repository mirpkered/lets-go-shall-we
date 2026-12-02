import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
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
  for (const asset of manifest.assets) {
    if (!['javascript', 'stylesheet', 'build-identity'].includes(asset.kind)) throw new Error(`Unsupported manifest asset kind: ${String(asset.kind)}`);
    if (kinds.has(asset.kind)) throw new Error(`Duplicate manifest asset kind: ${asset.kind}`);
    kinds.add(asset.kind);
    if (!/^[a-f0-9]{64}$/i.test(asset.sha256 ?? '') || !Number.isSafeInteger(asset.sizeBytes) || asset.sizeBytes < 0) throw new Error(`Invalid size or SHA-256 metadata for ${asset.path}.`);
    const assetPath = safeFile(root, asset.path);
    const bytes = await readFile(assetPath).catch(() => { throw new Error(`Referenced release asset is missing: ${asset.path}`); });
    if (bytes.length !== asset.sizeBytes || sha256(bytes) !== asset.sha256) throw new Error(`Release asset size or SHA-256 mismatch: ${asset.path}`);
    if (asset.kind === 'javascript' && !scripts.some(src => src.endsWith(`/${asset.path.replaceAll('\\', '/')}`))) throw new Error(`HTML does not reference JavaScript asset ${asset.path}.`);
    if (asset.kind === 'stylesheet' && !styles.some(href => href.endsWith(`/${asset.path.replaceAll('\\', '/')}`))) throw new Error(`HTML does not reference stylesheet ${asset.path}.`);
    if (asset.kind === 'javascript') {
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
  const referenced = [
    { kind: 'javascript', path: scripts[0].replace(/^\//, '') },
    { kind: 'stylesheet', path: styles[0].replace(/^\//, '') },
    { kind: 'build-identity', path: 'lgsw-build-identity.json' },
  ];
  for (const entry of referenced) if (entry.path.startsWith(RELEASE_BASE_PATH.slice(1))) entry.path = entry.path.slice(RELEASE_BASE_PATH.length - 1);
  const assets = [];
  for (const entry of referenced) {
    const bytes = await readFile(safeFile(dist, entry.path));
    assets.push({ ...entry, sizeBytes: bytes.length, sha256: sha256(bytes) });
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
