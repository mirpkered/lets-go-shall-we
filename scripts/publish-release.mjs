import { execFileSync, spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, verifyReleaseDirectory } from './release-manifest.mjs';
import { verifyLiveRelease } from './verify-live-release.mjs';

const repository = 'mirpkered/lets-go-shall-we';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args, cwd = root, options = {}) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, ...options });
  if (result.error || result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed: ${result.error?.message ?? result.stderr?.trim() ?? result.stdout?.trim()}`);
  return result.stdout.trim();
}

function remoteRefs() {
  const output = run('git', ['ls-remote', 'origin', 'refs/heads/main', 'refs/heads/gh-pages']);
  return Object.fromEntries(output.split(/\r?\n/).filter(Boolean).map(line => { const [sha, ref] = line.split(/\s+/); return [ref, sha]; }));
}

async function filesUnder(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = path.posix.join(prefix, entry.name);
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(full, relative));
    else if (entry.isFile()) result.push(relative);
    else throw new Error(`Unexpected non-file release output: ${relative}`);
  }
  return result;
}

function ghRun(runId) {
  return JSON.parse(run('gh', ['api', `repos/${repository}/actions/runs/${runId}`]));
}

function pagesRuns() {
  return JSON.parse(run('gh', ['api', `repos/${repository}/actions/runs?branch=gh-pages&per_page=30`])).workflow_runs;
}

function pagesRunFor(sha) {
  return pagesRuns().find(item => item.head_sha === sha && item.name === 'pages build and deployment');
}

async function wait(milliseconds) { await new Promise(resolve => setTimeout(resolve, milliseconds)); }

export function staleApplicationAssets(previousPaths, nextPaths, preservedPaths = []) {
  const keep = new Set([...nextPaths, ...preservedPaths]);
  const versionedApplicationAsset = /^assets\/index-[\w-]+\.(?:js|css)$/;
  const versionedScenarioContent = /^scenario-data\/g-[0-9a-f]{2}-[0-9a-f]{20}\.json$/;
  return previousPaths.filter(file => (versionedApplicationAsset.test(file) || versionedScenarioContent.test(file)) && !keep.has(file));
}

export function isCanonicalOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'github.com'
      && !url.port
      && !url.username
      && !url.password
      && !url.search
      && !url.hash
      && ['/mirpkered/lets-go-shall-we', '/mirpkered/lets-go-shall-we.git'].includes(url.pathname);
  } catch {
    return false;
  }
}

async function verifyLiveWithRetry({ expectedSourceSha, validationRunId, chrome }) {
  let lastError;
  for (let attempt = 0; attempt < 12; attempt++) {
    try { return await verifyLiveRelease({ expectedSourceSha, validationRunId, chrome }); }
    catch (error) { lastError = error; if (attempt < 11) await wait(10_000); }
  }
  throw new Error(`Live release verification did not converge after CDN retries: ${lastError?.message ?? 'unknown error'}`);
}

async function verifyPriorDeployment(sha, runId, chrome) {
  const deployment = pagesRunFor(sha);
  if (!deployment || deployment.status !== 'completed' || deployment.conclusion !== 'success') return null;
  return verifyLiveWithRetry({ expectedSourceSha: sha, validationRunId: runId, chrome });
}

async function publish(args) {
  const expectedSha = args['source-sha'];
  const validationRunId = args['validation-run-id'];
  const artifactDir = path.resolve(args['artifact-dir'] ?? 'dist');
  if (!/^[a-f0-9]{40}$/i.test(expectedSha ?? '') || !validationRunId) throw new Error('Provide --source-sha <full SHA> and --validation-run-id <successful LGSW Validation run>.');
  if (path.resolve(run('git', ['rev-parse', '--show-toplevel'])).toLowerCase() !== root.toLowerCase()) throw new Error('Run publication from the canonical repository root.');
  if (!isCanonicalOrigin(run('git', ['remote', 'get-url', 'origin']))) throw new Error('Unexpected origin; refusing publication.');
  if (run('git', ['branch', '--show-current']) !== 'main') throw new Error('Publication requires the canonical main branch.');
  if (run('git', ['rev-parse', 'HEAD']) !== expectedSha) throw new Error('Checked-out main does not equal the requested release source SHA.');
  if (run('git', ['status', '--porcelain'])) throw new Error('Publication requires a clean source worktree.');
  run('git', ['fetch', 'origin', 'main', 'gh-pages']);
  const refs = remoteRefs();
  if (refs['refs/heads/main'] !== expectedSha || run('git', ['rev-parse', 'origin/main']) !== expectedSha) throw new Error('Fresh origin/main no longer matches the validated source SHA.');
  const validation = ghRun(validationRunId);
  if (validation.name !== 'LGSW Validation' || validation.conclusion !== 'success' || validation.status !== 'completed' || validation.event !== 'push' || validation.head_branch !== 'main' || validation.head_sha !== expectedSha) {
    throw new Error('The supplied Actions run is not a successful main-source LGSW Validation run for this exact SHA.');
  }
  const manifest = await verifyReleaseDirectory(artifactDir, { expectedSourceSha: expectedSha, requireProduction: true });
  if (manifest.validation.runId !== String(validationRunId) || manifest.validation.workflowName !== 'LGSW Validation') throw new Error('Artifact manifest names a different validation run.');
  const currentPagesSha = refs['refs/heads/gh-pages'];
  if (!currentPagesSha) throw new Error('Remote gh-pages branch is unavailable.');
  let previousManifest = null;
  try { previousManifest = run('git', ['show', `${currentPagesSha}:${'release-manifest.json'}`]); } catch { /* First manifest-aware release. */ }
  const nextManifest = await readFile(path.join(artifactDir, 'release-manifest.json'), 'utf8');
  if (previousManifest?.trim() === nextManifest.trim()) {
    const verified = await verifyPriorDeployment(currentPagesSha, validationRunId, args.chrome ?? process.env.CHROME_BIN);
    if (verified) return { published: false, alreadyDeployed: true, ghPagesSha: currentPagesSha, live: verified };
    throw new Error('The same manifest is already on gh-pages, but its successful Pages run or live verification is missing; no duplicate publication was made.');
  }

  const sourcePaths = await filesUnder(artifactDir);
  if (!sourcePaths.includes('index.html') || !sourcePaths.includes('release-manifest.json') || !sourcePaths.includes('lgsw-build-identity.json')) throw new Error('Release artifact is incomplete.');
  const parent = await mkdtemp(path.join(os.tmpdir(), 'lgsw-pages-release-'));
  const pagesTree = path.join(parent, 'pages');
  try {
    run('git', ['worktree', 'add', '--detach', pagesTree, 'origin/gh-pages']);
    const previousPaths = await filesUnder(pagesTree);
    const nextPaths = manifest.assets.filter(asset => asset.kind === 'javascript' || asset.kind === 'stylesheet').map(asset => asset.path.replaceAll('\\', '/'));
    const preservedScenarioPaths = previousManifest
      ? (JSON.parse(previousManifest).assets ?? []).filter(asset => asset.kind === 'scenario-data').map(asset => asset.path.replaceAll('\\', '/'))
      : [];
    for (const stale of staleApplicationAssets(previousPaths, [...nextPaths, ...sourcePaths.map(file => file.replaceAll('\\', '/'))], preservedScenarioPaths)) await rm(path.join(pagesTree, stale), { force: true });
    await cp(artifactDir, pagesTree, { recursive: true, force: true });
    run('git', ['add', '-A'], pagesTree);
    const changed = run('git', ['diff', '--cached', '--name-only'], pagesTree).split(/\r?\n/).filter(Boolean);
    const expectedFiles = new Set(sourcePaths.map(file => file.replaceAll('\\', '/')));
    for (const file of changed) {
      if (!expectedFiles.has(file) && !staleApplicationAssets([file], [...nextPaths, ...sourcePaths.map(file => file.replaceAll('\\', '/'))], preservedScenarioPaths).includes(file)) throw new Error(`Refusing to publish unexpected generated change: ${file}`);
    }
    if (!changed.length) throw new Error('The generated release differs from the current manifest but produces no publishable file change.');
    run('git', ['config', 'user.name', 'github-actions[bot]'], pagesTree);
    run('git', ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'], pagesTree);
    run('git', ['commit', '-m', `Publish validated release ${expectedSha.slice(0, 12)}`], pagesTree);
    const publishSha = run('git', ['rev-parse', 'HEAD'], pagesTree);
    run('git', ['fetch', 'origin', 'main', 'gh-pages']);
    const immediatelyBeforePush = remoteRefs();
    if (immediatelyBeforePush['refs/heads/main'] !== expectedSha) throw new Error('origin/main changed during release preparation; publication stopped.');
    if (immediatelyBeforePush['refs/heads/gh-pages'] !== currentPagesSha) throw new Error('origin/gh-pages changed during release preparation; publication stopped for safe reconciliation.');
    run('git', ['push', 'origin', 'HEAD:refs/heads/gh-pages'], pagesTree);
    let pagesRun;
    for (let attempt = 0; attempt < 12; attempt++) {
      pagesRun = pagesRunFor(publishSha);
      if (pagesRun) break;
      await wait(5000);
    }
    if (!pagesRun) {
      run('gh', ['api', '--method', 'POST', `repos/${repository}/pages/builds`]);
      for (let attempt = 0; attempt < 36; attempt++) {
        pagesRun = pagesRunFor(publishSha);
        if (pagesRun && pagesRun.status === 'completed') break;
        await wait(5000);
      }
    } else {
      for (let attempt = 0; attempt < 36; attempt++) {
        if (pagesRun.status === 'completed') break;
        await wait(5000);
        pagesRun = pagesRunFor(publishSha);
      }
    }
    if (!pagesRun || pagesRun.status !== 'completed' || pagesRun.conclusion !== 'success') throw new Error(`GitHub Pages workflow did not succeed for gh-pages ${publishSha}; inspect Actions before retrying.`);
    const live = await verifyLiveWithRetry({ expectedSourceSha: expectedSha, validationRunId, chrome: args.chrome ?? process.env.CHROME_BIN });
    return { published: true, sourceSha: expectedSha, validationRunId: String(validationRunId), ghPagesSha: publishSha, pagesRunId: pagesRun.id, pagesRunUrl: pagesRun.html_url, live };
  } finally {
    const worktreeEntries = run('git', ['worktree', 'list', '--porcelain']).split(/\r?\n\r?\n/);
    if (worktreeEntries.some(entry => entry.includes(pagesTree))) {
      try { run('git', ['worktree', 'remove', '--force', pagesTree]); }
      catch (error) { console.error(`Could not remove the isolated publication worktree ${pagesTree}: ${error.message}`); }
    }
    const resolvedParent = path.resolve(parent);
    if (resolvedParent.startsWith(path.resolve(os.tmpdir()) + path.sep) && path.basename(resolvedParent).startsWith('lgsw-pages-release-')) await rm(resolvedParent, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await publish(parseArgs(process.argv.slice(2))), null, 2)); }
  catch (error) { console.error(`Release publication stopped: ${error.message}`); process.exitCode = 1; }
}
