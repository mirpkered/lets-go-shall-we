import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RELEASE_BASE_PATH, RELEASE_MANIFEST_NAME, parseArgs, sha256 } from './release-manifest.mjs';

const publicUrl = 'https://mirpkered.github.io/lets-go-shall-we/';
const qaUrl = `${publicUrl}?qa=1`;

async function get(url) {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'cache-control': 'no-cache' } });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}.`);
  return Buffer.from(await response.arrayBuffer());
}

function references(html) {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js)["'][^>]*>/gi)].map(m => m[1]);
  const styles = [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+\.css)["'])[^>]*>/gi)].map(m => m[1]);
  return { scripts, styles };
}

export function assertLiveEntryReferences(html, manifest, surface = 'Production') {
  const refs = references(html);
  const entryScripts = manifest.assets.filter(asset => asset.kind === 'javascript' && asset.entry === true);
  const entryStyles = manifest.assets.filter(asset => asset.kind === 'stylesheet' && asset.entry === true);
  if (refs.scripts.length !== entryScripts.length || refs.styles.length !== entryStyles.length) {
    throw new Error(`${surface} HTML must reference exactly its manifest entry JavaScript and CSS bundles.`);
  }
  for (const asset of entryScripts) {
    if (!refs.scripts.some(ref => ref.endsWith(`/${asset.path}`))) throw new Error(`${surface} HTML omits its manifest JavaScript entry bundle.`);
  }
  for (const asset of entryStyles) {
    if (!refs.styles.some(ref => ref.endsWith(`/${asset.path}`))) throw new Error(`${surface} HTML omits its manifest CSS entry bundle.`);
  }
  return refs;
}

async function checkBrowser(chrome, url, { sourceSha, registryCount, qa }) {
  const profile = await mkdtemp(path.join(os.tmpdir(), `lgsw-browser-${process.pid}-${qa ? 'qa' : 'public'}-`));
  let result;
  try {
    result = spawnSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--enable-logging=stderr', '--log-level=0', `--user-data-dir=${profile}`, '--virtual-time-budget=12000', '--dump-dom', url], { encoding: 'utf8', timeout: 45000, maxBuffer: 20 * 1024 * 1024 });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
  if (result.error || result.status !== 0) throw new Error(`Browser failed on ${qa ? 'QA' : 'public'} screen: ${result.error?.message ?? result.stderr.slice(-1200)}`);
  if (!/<div id="app"[^>]*>\s*<(?:main|div|section)/i.test(result.stdout)) throw new Error(`${qa ? 'QA' : 'Public'} application did not render into #app.`);
  if (qa && !result.stdout.includes('QA MODE')) throw new Error('QA application did not expose QA mode.');
  if (qa && !result.stdout.includes(sourceSha)) throw new Error('QA application does not show the expected full source SHA.');
  if (qa && (!result.stdout.includes(`registered Adventures: ${registryCount}`) || !result.stdout.includes(`${registryCount} Adventures`))) throw new Error('QA library count does not match the release manifest.');
  const consoleErrors = result.stderr.split(/\r?\n/).filter(line => /CONSOLE.*(?:Uncaught|Error:|Failed to load module|SyntaxError|TypeError)/i.test(line));
  if (consoleErrors.length) throw new Error(`Browser reported JavaScript errors: ${consoleErrors.join('\n').slice(-1800)}`);
  return { rendered: true, consoleErrors: 0 };
}

export async function verifyLiveRelease({ expectedSourceSha, validationRunId, chrome = process.env.CHROME_BIN }) {
  if (!chrome) throw new Error('A Chromium executable is required for live rendering verification.');
  const manifestBytes = await get(`${publicUrl}${RELEASE_MANIFEST_NAME}`);
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  if (manifest.schema !== 'lgsw.release-manifest.v1' || manifest.channel !== 'production') throw new Error('Live release manifest is not a production manifest.');
  if (manifest.source?.commit !== expectedSourceSha) throw new Error(`Live source SHA ${manifest.source?.commit} does not match expected ${expectedSourceSha}.`);
  if (manifest.validation?.runId !== String(validationRunId) || manifest.validation?.status !== 'passed') throw new Error('Live manifest validation run identity does not match the approved run.');
  if (manifest.basePath !== RELEASE_BASE_PATH) throw new Error('Live release manifest has an incorrect project base path.');
  const [publicHtmlBytes, qaHtmlBytes] = await Promise.all([get(publicUrl), get(qaUrl)]);
  if (sha256(publicHtmlBytes) !== manifest.html.sha256 || sha256(qaHtmlBytes) !== manifest.html.sha256) throw new Error('Public or QA HTML bytes do not match the release manifest.');
  for (const [index, htmlBytes] of [publicHtmlBytes, qaHtmlBytes].entries()) {
    const html = htmlBytes.toString('utf8');
    if (!html.includes(`name="lgsw-release-manifest" content="${RELEASE_BASE_PATH}${RELEASE_MANIFEST_NAME}"`)) throw new Error('Live HTML omits its canonical manifest reference.');
    assertLiveEntryReferences(html, manifest, index ? 'QA' : 'Public');
  }
  for (const asset of manifest.assets) {
    const response = await get(`${publicUrl}${asset.path}`);
    if (response.length !== asset.sizeBytes || sha256(response) !== asset.sha256) throw new Error(`Live asset mismatch: ${asset.path}.`);
  }
  const [publicResult, qaResult] = await Promise.all([
    checkBrowser(chrome, publicUrl, { sourceSha: expectedSourceSha, registryCount: manifest.registryCount, qa: false }),
    checkBrowser(chrome, qaUrl, { sourceSha: expectedSourceSha, registryCount: manifest.registryCount, qa: true }),
  ]);
  return { verified: true, publicUrl, qaUrl, sourceSha: expectedSourceSha, registryCount: manifest.registryCount, manifestSha256: createHash('sha256').update(manifestBytes).digest('hex'), assets: manifest.assets, browsers: { public: publicResult, qa: qaResult } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const report = await verifyLiveRelease({ expectedSourceSha: args['expected-source-sha'], validationRunId: args['validation-run-id'], chrome: args.chrome });
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(`Live release verification failed: ${error.message}`);
    process.exitCode = 1;
  }
}
