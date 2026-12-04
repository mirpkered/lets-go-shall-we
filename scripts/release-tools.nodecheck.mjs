import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { RELEASE_BASE_PATH, RELEASE_MANIFEST_NAME, isProductionSource, sha256, verifyReleaseDirectory } from './release-manifest.mjs';
import { isCanonicalOrigin, staleApplicationAssets } from './publish-release.mjs';
import { finalizeBuildAssetInventory } from './finalize-build-asset-inventory.nodecheck.mjs';
import { assertLiveEntryReferences } from './verify-live-release.mjs';

const sourceSha = 'a'.repeat(40);
const sourceTree = 'b'.repeat(40);

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lgsw-release-fixture-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'assets'));
  await mkdir(path.join(root, 'scenario-data'));
  const js = Buffer.from(`const sourceSha="${sourceSha}";const sourceTree="${sourceTree}";`);
  const css = Buffer.from('body{color:#fff}');
  const fixtureScenes = Object.fromEntries(Array.from({ length: 8 }, (_, index) => [
    `scene-${index}`,
    { text: `The synthetic story scene ${index} reveals a traveler entering the station and checking the lantern.` },
  ]));
  const scenarioData = Buffer.from(`${JSON.stringify({ schema: 'lgsw.scenario-content.v1', groupId: '0', scenarios: [{ id: 'fixture-story', title: 'Fixture Story', scenes: fixtureScenes }] })}\n`);
  const scenarioAsset = { groupId: '0', path: 'scenario-data/g-0-fixture.json', sizeBytes: scenarioData.length, sha256: sha256(scenarioData), scenarioCount: 23 };
  const identity = Buffer.from(`${JSON.stringify({ channel: 'production', sourceSha, sourceTree, dirty: false, registryCount: 23, workflowRunId: 'run-123', scenarioAssets: [scenarioAsset] }, null, 2)}\n`);
  const html = Buffer.from(`<html><head><meta name="lgsw-release-manifest" content="${RELEASE_BASE_PATH}${RELEASE_MANIFEST_NAME}"><script type="module" src="${RELEASE_BASE_PATH}assets/index-fixture.js"></script><link rel="stylesheet" href="${RELEASE_BASE_PATH}assets/index-fixture.css"></head><body><div id="app"></div></body></html>`);
  await writeFile(path.join(root, 'index.html'), html);
  await writeFile(path.join(root, 'assets/index-fixture.js'), js);
  await writeFile(path.join(root, 'assets/index-fixture.css'), css);
  await writeFile(path.join(root, scenarioAsset.path), scenarioData);
  await writeFile(path.join(root, 'lgsw-build-identity.json'), identity);
  const assets = [
    { kind: 'javascript', path: 'assets/index-fixture.js', bytes: js },
    { kind: 'stylesheet', path: 'assets/index-fixture.css', bytes: css },
    { kind: 'build-identity', path: 'lgsw-build-identity.json', bytes: identity },
    { kind: 'scenario-data', path: scenarioAsset.path, bytes: scenarioData },
  ].map(({ kind, path: assetPath, bytes }) => ({ kind, path: assetPath, sizeBytes: bytes.length, sha256: sha256(bytes) }));
  const manifest = {
    schema: 'lgsw.release-manifest.v1', channel: 'production', source: { commit: sourceSha, tree: sourceTree, dirty: false },
    registryCount: 23, basePath: RELEASE_BASE_PATH,
    validation: { workflowName: 'LGSW Validation', runId: 'run-123', sourceSha, status: 'passed' },
    html: { path: 'index.html', sizeBytes: html.length, sha256: sha256(html) }, assets,
  };
  await writeFile(path.join(root, RELEASE_MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`);
  return { root, manifest };
}

test('accepts a complete manifest when the registry count is dynamic', async t => {
  const { root } = await fixture(t);
  const manifest = await verifyReleaseDirectory(root, { expectedSourceSha: sourceSha });
  assert.equal(manifest.registryCount, 23);
});

test('rejects missing, modified, or unexpected scenario data chunks', async t => {
  const { root, manifest } = await fixture(t);
  await writeFile(path.join(root, 'scenario-data/g-0-fixture.json'), '{"schema":"changed"}');
  await assert.rejects(verifyReleaseDirectory(root), /SHA-256 mismatch/);

  const fixture2 = await fixture(t);
  await rm(path.join(fixture2.root, 'scenario-data/g-0-fixture.json'));
  await assert.rejects(verifyReleaseDirectory(fixture2.root), /missing/);

  const fixture3 = await fixture(t);
  await writeFile(path.join(fixture3.root, 'scenario-data/unlisted.json'), '{}');
  await assert.rejects(verifyReleaseDirectory(fixture3.root), /unexpected files/);
  void manifest;
});

test('complete asset inventory covers lazy executable chunks and rejects missing or altered outputs', async t => {
  const { root, manifest } = await fixture(t);
  const qaChunk = Buffer.from('export const qaOnly = true;');
  const artwork = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
  await writeFile(path.join(root, 'assets/qa-fixture.js'), qaChunk);
  await writeFile(path.join(root, 'home-scenes/fixture.svg').replace('home-scenes', 'assets'), artwork);
  const summary = await finalizeBuildAssetInventory(root);
  assert.equal(summary.executable, 2);
  const identityPath = path.join(root, 'lgsw-build-identity.json');
  const identity = JSON.parse(await readFile(identityPath, 'utf8'));
  const identityBytes = await readFile(identityPath);
  const entryJavaScript = 'assets/index-fixture.js';
  const entryStylesheet = 'assets/index-fixture.css';
  manifest.assets = identity.releaseAssets.filter(item => item.path !== 'index.html').map(item => ({
    kind: item.path.startsWith('scenario-data/') ? 'scenario-data' : /\.m?js$/i.test(item.path) ? 'javascript' : /\.css$/i.test(item.path) ? 'stylesheet' : 'asset',
    path: item.path, sizeBytes: item.sizeBytes, sha256: item.sha256,
    ...([entryJavaScript, entryStylesheet].includes(item.path) ? { entry: true } : {}),
  }));
  manifest.assets.push({ kind: 'build-identity', path: 'lgsw-build-identity.json', sizeBytes: identityBytes.length, sha256: sha256(identityBytes) });
  await writeFile(path.join(root, RELEASE_MANIFEST_NAME), JSON.stringify(manifest));
  assert.equal((await verifyReleaseDirectory(root)).assets.some(item => item.path === 'assets/qa-fixture.js'), true);
  await writeFile(path.join(root, 'assets/qa-fixture.js'), 'modified');
  await assert.rejects(verifyReleaseDirectory(root), /SHA-256 mismatch/);
  await writeFile(path.join(root, 'assets/qa-fixture.js'), qaChunk);
  await rm(path.join(root, 'assets/qa-fixture.js'));
  await assert.rejects(verifyReleaseDirectory(root), /missing/);
  void identity;
});

test('live HTML references entry bundles while the manifest separately covers lazy executable chunks', () => {
  const manifest = { assets: [
    { kind: 'javascript', path: 'assets/index-entry.js', entry: true },
    { kind: 'javascript', path: 'assets/qa-lazy.js' },
    { kind: 'javascript', path: 'assets/content-quality-lazy.js' },
    { kind: 'stylesheet', path: 'assets/index-entry.css', entry: true },
    { kind: 'stylesheet', path: 'assets/qa-lazy.css' },
  ] };
  const html = `<script type="module" src="${RELEASE_BASE_PATH}assets/index-entry.js"></script><link rel="stylesheet" href="${RELEASE_BASE_PATH}assets/index-entry.css">`;
  assert.deepEqual(assertLiveEntryReferences(html, manifest), {
    scripts: [`${RELEASE_BASE_PATH}assets/index-entry.js`],
    styles: [`${RELEASE_BASE_PATH}assets/index-entry.css`],
  });
  assert.throws(() => assertLiveEntryReferences(
    html.replace('index-entry.js', 'stale-entry.js'), manifest,
  ), /omits its manifest JavaScript entry bundle/);
  assert.throws(() => assertLiveEntryReferences(
    `${html}<script src="${RELEASE_BASE_PATH}assets/unlisted.js"></script>`, manifest,
  ), /exactly its manifest entry/);
});

test('verified publisher invokes the live persistence harness without npm dependency hooks', async () => {
  const workflow = await readFile(new URL('../.github/workflows/publish-verified-release.yml', import.meta.url), 'utf8');
  assert.match(workflow, /run: node scripts\/save-recovery-browser\.nodecheck\.mjs --base-url https:\/\/mirpkered\.github\.io\/lets-go-shall-we\//);
  assert.doesNotMatch(workflow, /npm run test:save-recovery:browser/);
});

test('rejects a missing or malformed manifest', async t => {
  const { root } = await fixture(t);
  await rm(path.join(root, RELEASE_MANIFEST_NAME));
  await assert.rejects(verifyReleaseDirectory(root), /missing or malformed/);
});

test('rejects an altered JavaScript asset and incorrect source metadata', async t => {
  const { root, manifest } = await fixture(t);
  await writeFile(path.join(root, 'assets/index-fixture.js'), 'changed bytes');
  await assert.rejects(verifyReleaseDirectory(root), /SHA-256 mismatch/);
  await writeFile(path.join(root, 'assets/index-fixture.js'), `const sourceSha="${sourceSha}";const sourceTree="${sourceTree}";`);
  manifest.source.commit = 'c'.repeat(40);
  manifest.validation.sourceSha = manifest.source.commit;
  await writeFile(path.join(root, RELEASE_MANIFEST_NAME), JSON.stringify(manifest));
  await assert.rejects(verifyReleaseDirectory(root), /identity artifact disagrees/);
});

test('rejects missing references, unsafe paths, and mismatched expected source', async t => {
  const { root, manifest } = await fixture(t);
  await assert.rejects(verifyReleaseDirectory(root, { expectedSourceSha: 'f'.repeat(40) }), /does not match/);
  manifest.assets[0].path = '../outside.js';
  await writeFile(path.join(root, RELEASE_MANIFEST_NAME), JSON.stringify(manifest));
  await assert.rejects(verifyReleaseDirectory(root), /escapes output directory/);
});

test('rejects a build identity that disagrees with the manifest', async t => {
  const { root } = await fixture(t);
  const identityPath = path.join(root, 'lgsw-build-identity.json');
  const identity = JSON.parse(await readFile(identityPath, 'utf8'));
  identity.registryCount = 24;
  const bytes = Buffer.from(`${JSON.stringify(identity)}\n`);
  await writeFile(identityPath, bytes);
  const manifestPath = path.join(root, RELEASE_MANIFEST_NAME);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const artifact = manifest.assets.find(item => item.kind === 'build-identity');
  artifact.sizeBytes = bytes.length;
  artifact.sha256 = createHash('sha256').update(bytes).digest('hex');
  await writeFile(manifestPath, JSON.stringify(manifest));
  await assert.rejects(verifyReleaseDirectory(root), /identity artifact disagrees/);
});

test('publisher removes stale entry bundles and scenario data while retaining the prior scenario generation', () => {
  const previousScenario = 'scenario-data/g-0a-0123456789abcdef0123.json';
  const obsoleteScenario = 'scenario-data/g-1b-0123456789abcdef0123.json';
  const stale = staleApplicationAssets([
    'assets/index-old.js', 'assets/index-old.css', 'assets/logo.png', 'assets/vendor-old.js', 'favicon.ico',
    previousScenario, obsoleteScenario,
  ], ['assets/index-current.js', 'assets/index-current.css', 'scenario-data/g-0c-0123456789abcdef0123.json'], [previousScenario]);
  assert.deepEqual(stale, ['assets/index-old.js', 'assets/index-old.css', obsoleteScenario]);
});

test('publisher accepts only the canonical GitHub origin in local and Actions checkout forms', () => {
  assert.equal(isCanonicalOrigin('https://github.com/mirpkered/lets-go-shall-we.git'), true);
  assert.equal(isCanonicalOrigin('https://github.com/mirpkered/lets-go-shall-we'), true);
  assert.equal(isCanonicalOrigin('http://github.com/mirpkered/lets-go-shall-we'), false);
  assert.equal(isCanonicalOrigin('https://github.com.evil/mirpkered/lets-go-shall-we'), false);
  assert.equal(isCanonicalOrigin('https://github.com/mirpkered/lets-go-shall-we-fork.git'), false);
  assert.equal(isCanonicalOrigin('https://user@github.com/mirpkered/lets-go-shall-we.git'), false);
  assert.equal(isCanonicalOrigin('https://github.com/mirpkered/lets-go-shall-we.git?redirect=other'), false);
  assert.equal(isCanonicalOrigin('not a URL'), false);
});

test('accepts a detached CI checkout for a production push to main', () => {
  assert.equal(isProductionSource({
    currentBranch: '',
    sourceBranch: 'main',
    sourceRef: 'refs/heads/main',
    sourceEvent: 'push',
  }), true);
});

test('accepts a local main checkout and rejects non-main or non-push production sources', () => {
  assert.equal(isProductionSource({ currentBranch: 'main' }), true);
  assert.equal(isProductionSource({ currentBranch: 'feature/release' }), false);
  assert.equal(isProductionSource({
    currentBranch: 'feature/release',
    sourceBranch: 'main',
    sourceRef: 'refs/heads/main',
    sourceEvent: 'push',
  }), false);
  assert.equal(isProductionSource({
    currentBranch: '',
    sourceBranch: 'main',
    sourceRef: 'refs/pull/12/merge',
    sourceEvent: 'pull_request',
  }), false);
  assert.equal(isProductionSource({
    currentBranch: '',
    sourceBranch: 'main',
    sourceRef: 'refs/heads/main',
    sourceEvent: 'workflow_dispatch',
  }), false);
});
