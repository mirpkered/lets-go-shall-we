import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { RELEASE_MANIFEST_NAME, verifyReleaseDirectory } from './release-manifest.mjs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SAVE_KEY = 'mirpworks.lets-go-shall-we.save.v1';
const QA_KEY = 'mirpworks.lets-go-shall-we.qa.v1';
const BACKUP_KEY = `${SAVE_KEY}.backup.v1`;
const BASE_PATH = '/lets-go-shall-we/';

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith('--')) throw new Error(`Unexpected argument ${argv[index]}.`);
    values[argv[index].slice(2)] = argv[++index];
  }
  return values;
}

async function waitFor(predicate, label, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    try { last = await predicate(); if (last) return last; } catch { /* Page is navigating or not ready yet. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${label}. Last result: ${String(last)}`);
}

class DevToolsPage {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result ?? {});
      } else if (message.method === 'Runtime.exceptionThrown') {
        this.errors.push(message.params.exceptionDetails?.exception?.description ?? message.params.exceptionDetails?.text ?? 'Runtime exception');
      }
    });
  }
  async call(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`DevTools ${method} timed out.`)); }, 15000);
      this.pending.set(id, { resolve: (value) => { clearTimeout(timer); resolve(value); }, reject: (error) => { clearTimeout(timer); reject(error); } });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const result = await this.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result?.value;
  }
  async navigate(url) { await this.call('Page.navigate', { url }); }
  async waitSelector(selector) { return waitFor(() => this.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`), selector); }
  async click(selector) {
    const clicked = await this.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled)return false;e.click();return true})()`);
    assert.equal(clicked, true, `Expected enabled control ${selector}`);
  }
  close() { try { this.socket.close(); } catch { /* Already closed. */ } }
}

async function serveDist(directory) {
  const root = path.resolve(directory);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      if (!url.pathname.startsWith(BASE_PATH)) { response.writeHead(404).end('Not found'); return; }
      const relative = decodeURIComponent(url.pathname.slice(BASE_PATH.length));
      const candidate = path.resolve(root, relative || 'index.html');
      if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) { response.writeHead(400).end('Bad path'); return; }
      let body;
      let served = candidate;
      try { body = await readFile(candidate); }
      catch { served = path.join(root, 'index.html'); body = await readFile(served); }
      const ext = path.extname(served);
      const contentType = ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : ext === '.json' ? 'application/json' : ext === '.svg' ? 'image/svg+xml' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'text/html; charset=utf-8';
      response.writeHead(200, { 'content-type': contentType, 'cache-control': 'no-store' }).end(body);
    } catch { response.writeHead(500).end('Local isolated browser fixture unavailable'); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return { server, baseUrl: `http://127.0.0.1:${address.port}${BASE_PATH}` };
}

async function startChrome(executable, profile) {
  const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--no-default-browser-check', '--remote-allow-origins=*', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const process = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  let launchError = null;
  process.on('error', (error) => { launchError = error; });
  process.stderr.setEncoding('utf8');
  process.stderr.on('data', (chunk) => { stderr = `${stderr}${chunk}`.slice(-12000); });
  const activePort = path.join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + 15000;
  let portData = null;
  while (Date.now() < deadline) {
    if (launchError) { await stopChrome(process); throw new Error(`Could not start Chromium: ${launchError.message}`); }
    if (process.exitCode !== null) throw new Error(`Chromium exited before exposing DevTools (exit ${process.exitCode}). ${stderr}`);
    try { portData = await readFile(activePort, 'utf8'); break; } catch { /* Wait for Chromium startup. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!portData) { await stopChrome(process); throw new Error(`Timed out waiting for Chromium DevTools endpoint. ${stderr}`); }
  const port = Number(portData.split(/\s+/)[0]);
  return { process, port, getStderr: () => stderr };
}

async function stopChrome(process) {
  if (!process || process.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 1500);
    process.once('exit', () => { clearTimeout(timer); resolve(); });
    process.kill();
  });
}

async function removeTemporaryDirectory(directory) {
  let lastError;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try { await rm(directory, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }); return; }
    catch (error) { lastError = error; await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  throw lastError;
}

async function openPage(port, url, viewport = { width: 390, height: 844 }) {
  const targetResponse = await fetch(`http://127.0.0.1:${port}/json/new?about%3Ablank`, { method: 'PUT' });
  assert.equal(targetResponse.ok, true, 'Chromium must create an isolated tab');
  const target = await targetResponse.json();
  const page = new DevToolsPage(target.webSocketDebuggerUrl);
  await page.ready;
  await page.call('Page.enable');
  await page.call('Runtime.enable');
  await page.call('DOM.enable');
  await page.call('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: true });
  await page.call('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: process.env.LGSW_BROWSER_DOWNLOAD_DIR });
  await page.navigate(url);
  return page;
}

async function setFile(page, selector, filePath) {
  const root = await page.call('DOM.getDocument', { depth: -1 });
  const found = await page.call('DOM.querySelector', { nodeId: root.root.nodeId, selector });
  assert.notEqual(found.nodeId, 0, `Expected file input ${selector}`);
  await page.call('DOM.setFileInputFiles', { nodeId: found.nodeId, files: [filePath] });
}

async function assertNoRuntimeExceptions(page, label) {
  assert.deepEqual(page.errors, [], `${label} raised browser runtime exceptions`);
}

async function expectedRegistryCount(dist, baseUrl, explicit) {
  // Only pre-manifest builds may use --expected-count N from an independent registry audit.
  let manifest;
  if (baseUrl) {
    // The publisher verifies this release before invoking the live check.
    const response = await fetch(new URL(RELEASE_MANIFEST_NAME, baseUrl), { cache: 'no-store' });
    if (response.status !== 404) {
      assert.ok(response.ok, `Release manifest request failed: ${response.status}`);
      manifest = await response.json();
      assert.equal(manifest?.schema, 'lgsw.release-manifest.v1');
    }
  } else if (existsSync(path.join(dist, RELEASE_MANIFEST_NAME))) {
    manifest = await verifyReleaseDirectory(dist, { requireProduction: false });
  }
  if (!manifest) {
    assert.match(explicit ?? '', /^[1-9][0-9]*$/, 'Missing release manifest. For legacy builds supply --expected-count N.');
    assert.ok(Number.isSafeInteger(Number(explicit)), 'Expected count must be a safe integer.');
    return Number(explicit);
  }
  assert.ok(Number.isSafeInteger(manifest.registryCount) && manifest.registryCount > 0);
  if (explicit !== undefined) assert.equal(explicit, String(manifest.registryCount));
  return manifest.registryCount;
}

async function runSaveRecoveryBrowserCheck({ chrome, dist, baseUrl, expectedCount }) {
  const registryCount = await expectedRegistryCount(dist, baseUrl, expectedCount);
  if (!chrome) throw new Error('Set CHROME_BIN to a supported Chromium executable.');
  let server;
  let root = baseUrl;
  if (!root) { const local = await serveDist(dist ?? 'dist'); server = local.server; root = local.baseUrl; }
  const temp = await mkdtemp(path.join(os.tmpdir(), 'lgsw-phase7-browser-'));
  const profile = path.join(temp, 'profile');
  const downloads = path.join(temp, 'downloads');
  const fixtures = path.join(temp, 'fixtures');
  const fs = await import('node:fs/promises');
  await fs.mkdir(downloads); await fs.mkdir(fixtures); await fs.mkdir(profile);
  process.env.LGSW_BROWSER_DOWNLOAD_DIR = downloads;
  let browser;
  const pages = [];
  const results = { browser: '', source: root, isolation: 'temporary Chromium profile', assertions: [] };
  try {
    browser = await startChrome(chrome, profile);
    const initial = await openPage(browser.port, root);
    pages.push(initial);
    await waitFor(() => initial.evaluate(`document.querySelector('#begin') && !document.querySelector('.launch-splash')`), 'normal-mode new Traveler screen');
    await initial.evaluate(`(() => {
      const original = window.fetch.bind(window);
      const attempt = window.adventureTimeoutFixture = { paths: [], aborted: false };
      window.fetch = (input, init) => {
        const url = input instanceof Request ? input.url : String(input);
        if (!url.includes('/scenario-data/')) return original(input, init);
        attempt.paths.push(url);
        if (attempt.paths.length > 1) return original(input, init);
        const body = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{'));
            init?.signal?.addEventListener('abort', () => {
              attempt.aborted = true;
              controller.error(init.signal.reason);
            }, { once: true });
          }
        });
        return Promise.resolve(new Response(body));
      };
    })()`);
    await initial.click('#begin');
    await waitFor(() => initial.evaluate(`window.adventureTimeoutFixture.paths.length === 1 && document.querySelector('[role="status"] h1')?.textContent === 'Loading your Adventure'`), 'Adventure loading screen');
    const selectedTitle = await initial.evaluate(`document.querySelector('[role="status"] p:last-child').textContent`);
    await waitFor(() => initial.evaluate(`Boolean(document.querySelector('#retry-adventure-content'))`), 'timeout retry screen');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), null, 'timed-out content must not create or replace a save');
    assert.equal(await initial.evaluate(`window.adventureTimeoutFixture.aborted`), true, 'timed-out content request must be aborted');
    const timeoutScreen = await initial.evaluate(`document.querySelector('.recovery-screen').innerText`);
    assert.match(timeoutScreen, /took too long/i);
    assert.ok(timeoutScreen.includes(selectedTitle), 'the timeout screen must keep the same Adventure');
    await initial.click('#retry-adventure-content');
    await waitFor(() => initial.evaluate(`Boolean(document.querySelector('.playing') || document.querySelector('#retry-adventure-content'))`), 'new Traveler Adventure start or safe retry failure');
    assert.equal(await initial.evaluate(`Boolean(document.querySelector('.playing'))`), true, `Adventure retry should complete without changing progress. ${await initial.evaluate(`document.querySelector('.recovery-screen')?.innerText ?? ''`)}`);
    const [stalledPath, retryPath] = await initial.evaluate(`window.adventureTimeoutFixture.paths`);
    assert.equal(retryPath, stalledPath, 'retry must request the same Adventure group');
    results.assertions.push('stalled Adventure body is aborted, opens Retry without writing a save, and retries the same Adventure group');
    let firstSave;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await initial.click('[data-choice]');
      await waitFor(() => initial.evaluate(`Boolean(localStorage.getItem(${JSON.stringify(SAVE_KEY)})) && !document.querySelector('#save-pending-overlay')`), 'first durable Adventure action');
      firstSave = await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
      if (JSON.parse(firstSave).run.status === 'active') break;
      assert.equal(JSON.parse(firstSave).run.status, 'success', 'first-choice completion must be a valid ending, not an unsafe save state');
      await initial.call('Page.reload');
      await initial.waitSelector('#openRewards');
      await waitFor(() => initial.evaluate(`!document.querySelector('.launch-splash')`), 'ending reload splash completion');
      await initial.click('#openRewards');
      await waitFor(() => initial.evaluate(`Boolean(document.querySelector('#finish-rewards') || document.querySelector('#carry-reward'))`), 'first ending reward resolution');
      if (await initial.evaluate(`Boolean(document.querySelector('#carry-reward'))`)) {
        await initial.click('#decline-reward');
        await initial.waitSelector('#finish-rewards');
      }
      await initial.click('#finish-rewards');
      await waitFor(() => initial.evaluate(`Boolean(document.querySelector('#begin')) && !document.querySelector('.launch-splash')`), 'next normal Adventure');
      await initial.click('#begin');
      await waitFor(() => initial.evaluate(`Boolean(document.querySelector('.playing'))`), 'next Adventure start');
    }
    assert.equal(JSON.parse(firstSave).run.status, 'active', 'a normal-mode route must reach an active save within eight tries');
    await initial.call('Page.reload');
    await initial.waitSelector('#continue');
    await waitFor(() => initial.evaluate(`!document.querySelector('.launch-splash')`), 'reload splash completion');
    await initial.click('#continue');
    await waitFor(() => initial.evaluate(`Boolean(document.querySelector('.playing'))`), 'active Adventure resume');
    async function assertSaveToolsRoundTrip(selector, label) {
      const before = await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
      const sceneTitle = await initial.evaluate(`document.querySelector('.scene-count')?.textContent ?? document.querySelector('h1')?.textContent ?? ''`);
      await initial.click('#open-save-tools');
      await initial.waitSelector('#back-to-game');
      assert.equal(await initial.evaluate(`document.activeElement?.textContent`), 'Save & Recovery');
      await initial.click('#back-to-game');
      assert.equal(await initial.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`), true, `Return to game must return to ${label}`);
      assert.equal(await initial.evaluate(`document.querySelector('.scene-count')?.textContent ?? document.querySelector('h1')?.textContent ?? ''`), sceneTitle);
      assert.equal(await initial.evaluate(`document.activeElement?.id`), 'open-save-tools', `focus returns to the opener on ${label}`);
      assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), before, `return from Save & Recovery must not write the ${label} save`);
    }
    await assertSaveToolsRoundTrip('.playing', 'the active scene');
    await initial.click('#inventory');
    assert.equal(await initial.evaluate(`Boolean(document.querySelector('.inventory-panel'))`), true, 'inventory must remain reachable after reload');
    await initial.click('#closeInventory');
    for (const viewport of [
      { width: 320, height: 568 }, { width: 320, height: 720 }, { width: 375, height: 667 },
      { width: 390, height: 844 }, { width: 393, height: 852 }, { width: 430, height: 932 },
      { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1280, height: 800 },
    ]) {
      await initial.call('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: true });
      const layout = await initial.evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,choices:[...document.querySelectorAll('[data-choice]')].map(button=>Math.round(button.getBoundingClientRect().height))})`);
      assert.equal(layout.scrollWidth <= layout.width, true, `gameplay overflows horizontally at ${viewport.width}x${viewport.height}`);
      assert.equal(layout.choices.every((height) => height >= 44), true, `an Adventure choice is smaller than the preferred 44px touch target at ${viewport.width}x${viewport.height}`);
    }
    const activeSceneBeforeKeyboard = await initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).run.sceneId`);
    await initial.evaluate(`document.querySelector('[data-choice]').focus()`);
    const focusedChoice = await initial.evaluate(`({tag:document.activeElement?.tagName,choice:document.activeElement?.getAttribute('data-choice'),inert:document.querySelector('#app')?.inert})`);
    await initial.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r' });
    await initial.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await new Promise((resolve) => setTimeout(resolve, 150));
    const keyboardState = await initial.evaluate(`({save:JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})),heading:document.activeElement?.tagName,focus:document.activeElement?.textContent?.slice(0,80)})`);
    assert.equal(keyboardState.save.run.sceneId !== activeSceneBeforeKeyboard || keyboardState.save.run.status !== 'active', true, `Enter must activate the focused Adventure choice. Focus state: ${JSON.stringify(focusedChoice)}`);
    assert.equal(await initial.evaluate(`document.activeElement?.tagName === 'H1'`), true, `keyboard gameplay transition must focus the new scene or ending heading; observed ${JSON.stringify(keyboardState)}`);
    results.assertions.push('six portrait mobile sizes, landscape/tablet/desktop reflow, preferred touch sizing and keyboard scene focus');
    results.assertions.push('new Traveler, choice save and reload');

    await initial.evaluate(`(()=>{const data=JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)}));data.bank=['graveCoin','brassCandlestick','bronzeMaskFragment','boneKey','yewCharm'];data.run.status='success';data.run.authoredEndingRecorded=true;data.run.completionCountRecorded=true;data.run.rewardSelectionOpen=false;delete data.run.rewardPendingItems;data.run.inventory=[...new Set([...data.run.inventory,'fencingPliers'])];data.run.acquiredThisRun=[...new Set([...data.run.acquiredThisRun,'fencingPliers'])];data.run.inventorySources={...data.run.inventorySources,fencingPliers:'found'};localStorage.setItem(${JSON.stringify(SAVE_KEY)},JSON.stringify(data));return true})()`);
    await initial.call('Page.reload');
    await initial.waitSelector('#openRewards');
    await waitFor(() => initial.evaluate(`!document.querySelector('.launch-splash')`), 'pending reward reload splash completion');
    assert.match(await initial.evaluate(`document.querySelector('.success-ending').innerText`), /Adventure complete/i);
    await assertSaveToolsRoundTrip('#openRewards', 'the Adventure ending');
    await initial.click('#openRewards');
    await initial.waitSelector('#carry-reward');
    await waitFor(() => initial.evaluate(`!document.querySelector('#save-pending-overlay')`), 'pending reward checkpoint persistence');
    assert.deepEqual(await initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).run.rewardPendingItems`), ['fencingPliers']);
    assert.equal(await initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).bank.length`), 5);
    await assertSaveToolsRoundTrip('#carry-reward', 'the pending Gear decision');
    results.assertions.push('synthetic pending Gear reward reload');

    await initial.click('#open-save-tools');
    await initial.waitSelector('#export-save');
    await initial.call('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await initial.click('#export-save');
    const exportedPath = await waitFor(async () => {
      const files = await readdir(downloads);
      const file = files.find((name) => name.startsWith('lets-go-shall-we-save-') && name.endsWith('.json'));
      return file ? path.join(downloads, file) : null;
    }, 'local JSON save export');
    const exportText = await readFile(exportedPath, 'utf8');
    const exportEnvelope = JSON.parse(exportText);
    assert.equal(exportEnvelope.game, 'lets-go-shall-we');
    assert.equal(exportEnvelope.namespace, 'production');
    const imported = structuredClone(exportEnvelope);
    imported.save.character.name = 'Imported synthetic traveler';
    imported.exportedAt = new Date().toISOString();
    const importPath = path.join(fixtures, 'synthetic-import.json');
    await writeFile(importPath, JSON.stringify(imported));
    const beforeCancelledImport = await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
    const earlier = structuredClone(imported);
    earlier.save.character.name = 'Earlier synthetic selection';
    const earlierPath = path.join(fixtures, 'earlier-synthetic-import.json');
    await writeFile(earlierPath, JSON.stringify(earlier));
    // Use real file inputs and only control when File.text() settles.
    await initial.evaluate(`(() => {
      const original = File.prototype.text;
      const reads = new Map();
      window.testImportReads = {
        async settle(name, fail = false) {
          const complete = reads.get(name);
          if (!complete) throw new Error('No pending file read for ' + name);
          reads.delete(name);
          await complete(fail);
          await new Promise(resolve => setTimeout(resolve, 0));
        },
        restore() { File.prototype.text = original; delete window.testImportReads; }
      };
      File.prototype.text = function () {
        const read = original.call(this);
        return new Promise((resolve, reject) => reads.set(this.name, async fail => {
          if (fail) { await read; reject(new Error('Synthetic file read failed')); }
          else resolve(await read);
        }));
      };
    })()`);
    const settle = (filePath, fail = false) => initial.evaluate(`window.testImportReads.settle(${JSON.stringify(path.basename(filePath))}, ${fail})`);
    const previewText = () => initial.evaluate("document.querySelector('#confirm-save-import')?.closest('.save-preview')?.textContent ?? ''");
    try {
      await setFile(initial, '#save-import-file', earlierPath);
      await setFile(initial, '#save-import-file', importPath);
      await settle(importPath);
      assert.match(await previewText(), /Imported synthetic traveler/);
      await settle(earlierPath);
      assert.match(await previewText(), /Imported synthetic traveler/, 'a slow earlier read cannot replace the latest file preview');

      await setFile(initial, '#save-import-file', earlierPath);
      assert.equal(await previewText(), '', 'an old preview cannot be confirmed while its replacement loads');
      await setFile(initial, '#save-import-file', importPath);
      await settle(importPath);
      await settle(earlierPath, true);
      assert.match(await previewText(), /Imported synthetic traveler/, 'an earlier failure cannot clear the latest file preview');
      await initial.click('#cancel-save-import');

      await setFile(initial, '#save-import-file', earlierPath);
      await initial.click('#back-to-game');
      await initial.waitSelector('#carry-reward');
      await initial.click('#open-save-tools');
      await initial.waitSelector('#export-save');
      await settle(earlierPath);
      assert.equal(await previewText(), '', 'an abandoned read cannot surface on a reopened screen');
      assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), beforeCancelledImport, 'racing and abandoned imports cannot write the save');
      results.assertions.push('only the newest backup selection can preview; stale successes and failures are ignored');
    } finally {
      await initial.evaluate('window.testImportReads.restore()');
    }
    await setFile(initial, '#save-import-file', importPath);
    await initial.waitSelector('#confirm-save-import');
    await initial.click('#cancel-save-import');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), beforeCancelledImport, 'cancelled import must leave primary data unchanged');
    await setFile(initial, '#save-import-file', importPath);
    await initial.waitSelector('#confirm-save-import');
    await initial.click('#back-to-game');
    await initial.waitSelector('#carry-reward');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), beforeCancelledImport, 'leaving an unconfirmed import must not write the save');
    await initial.click('#open-save-tools');
    await initial.waitSelector('#export-save');
    assert.equal(await initial.evaluate(`Boolean(document.querySelector('#confirm-save-import'))`), false, 'an abandoned import preview must not reopen');
    await setFile(initial, '#save-import-file', importPath);
    await initial.waitSelector('#confirm-save-import');
    await initial.evaluate('window.confirm = () => true');
    await initial.click('#confirm-save-import');
    await waitFor(() => initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).character.name === 'Imported synthetic traveler' && !document.querySelector('#save-pending-overlay')`), 'confirmed local backup import');
    await initial.waitSelector('#carry-reward');
    results.assertions.push('local export, cancelled import, confirmed import');

    await initial.click('#carry-reward');
    await waitFor(() => initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).run.rewardPendingItems.length === 0 && JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).character.carriedItems.includes('fencingPliers') && !document.querySelector('#save-pending-overlay')`), 'Gear reward placement');
    await initial.call('Page.reload');
    await initial.waitSelector('#finish-rewards');
    assert.equal(await initial.evaluate(`Boolean(document.querySelector('#carry-reward'))`), false);
    await initial.click('#finish-rewards');
    await waitFor(() => initial.evaluate(`Boolean(document.querySelector('#begin')) && !document.querySelector('.launch-splash')`), 'reward resolution completion');
    results.assertions.push('reward placement survives reload without duplication');

    await assertSaveToolsRoundTrip('#begin', 'Home');
    await initial.click('#bank');
    await initial.waitSelector('.bank-section');
    await assertSaveToolsRoundTrip('.bank-section', 'Inventory & Bank');
    await initial.click('#back');
    results.assertions.push('Save & Recovery returns to the same scene, ending, reward decision, Home or Bank, restoring focus without writing progress');

    const productionBeforeQa = await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
    const qa = await openPage(browser.port, `${root}?qa=1`);
    pages.push(qa);
    await qa.waitSelector('.qa-panel');
    await waitFor(() => qa.evaluate(`!document.querySelector('.launch-splash')`), 'QA launch splash completion');
    await qa.evaluate(`document.querySelector('.qa-panel').open = true`);
    await qa.waitSelector('[data-qa-start]');
    assert.equal(await qa.evaluate(`Boolean(document.querySelector('.qa-mode-banner'))`), true);
    const qaPicker = await qa.evaluate(`(()=>{const search=document.querySelector('[data-qa-scenario-search]');const count=document.querySelector('[data-qa-scenario-count]')?.textContent??'';const entries=document.querySelectorAll(search?'[data-qa-picker-entry]':'.qa-launches [data-qa-start]:not(.qa-risk-launches *)').length;if(search){search.value='the-broken-antler';search.dispatchEvent(new Event('input',{bubbles:true}));return{searchable:true,count,entries,match:!!document.querySelector('[data-qa-start="the-broken-antler"]')}}return{searchable:false,count,entries,match:!!document.querySelector('[data-qa-start="the-broken-antler"]')}})()`);
    assert.equal(qaPicker.match, true, 'any registered Adventure must remain available in QA, through search or the complete legacy list');
    if (qaPicker.searchable) {
      assert.equal(qaPicker.count, `${qaPicker.entries} of ${registryCount} matching · ${registryCount} Adventures`);
      assert.equal(qaPicker.entries <= 50, true, 'QA should render a bounded initial page');
    } else assert.equal(qaPicker.entries, registryCount, 'legacy QA direct launch must retain every registered Adventure');
    await qa.click('[data-qa-start="the-broken-antler"]');
    await waitFor(() => qa.evaluate(`Boolean(document.querySelector('.playing'))`), 'QA Adventure start');
    await waitFor(() => qa.evaluate(`Boolean(localStorage.getItem(${JSON.stringify(QA_KEY)}) && !document.querySelector('#save-pending-overlay'))`), 'QA initial save confirmation');
    assert.equal(await qa.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(QA_KEY)})).run.scenarioId`), 'the-broken-antler');
    await qa.click('[data-choice]');
    await waitFor(() => qa.evaluate(`Boolean(localStorage.getItem(${JSON.stringify(QA_KEY)})) && !document.querySelector('#save-pending-overlay')`), 'QA save write');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), productionBeforeQa, 'QA activity must leave production save unchanged');
    results.assertions.push('production and QA key separation');

    await qa.evaluate(`(()=>{for(const key of [${JSON.stringify(QA_KEY)},${JSON.stringify(`${QA_KEY}.backup.v1`)},${JSON.stringify(`${QA_KEY}.backup-prior.v1`)},${JSON.stringify(`${QA_KEY}.recovery-raw.v1`)}])localStorage.removeItem(key)})()`);
    await qa.call('Page.reload');
    await qa.waitSelector('#begin');
    await waitFor(() => qa.evaluate(`!document.querySelector('.launch-splash')`), 'fresh isolated QA fixture');
    await qa.evaluate(`window.__phase7OriginalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===${JSON.stringify(QA_KEY)})throw new DOMException('Synthetic quota failure','QuotaExceededError');return window.__phase7OriginalSetItem.call(this,key,value)}`);
    await qa.click('#begin');
    await waitFor(() => qa.evaluate(`Boolean(document.querySelector('#retry-save-write'))`), 'visible failed-write recovery state');
    assert.equal(await qa.evaluate(`localStorage.getItem(${JSON.stringify(QA_KEY)})`), null, 'failed initial write must not be represented as durably saved');
    assert.match(await qa.evaluate(`document.querySelector('.recovery-screen').innerText`), /could not be verified|could not be safely stored/i);
    results.assertions.push('injected browser quota failure is reported as unsaved, with no false primary write');

    const stale = await openPage(browser.port, root);
    pages.push(stale);
    await stale.waitSelector('#begin');
    await waitFor(() => stale.evaluate(`!document.querySelector('.launch-splash')`), 'second tab initialization');
    await initial.waitSelector('#begin');
    await initial.click('#begin');
    await waitFor(() => initial.evaluate(`Boolean(document.querySelector('.playing')) && !document.querySelector('#save-pending-overlay')`), 'current tab start persisted before interaction');
    await initial.click('[data-choice]');
    await waitFor(() => initial.evaluate(`!document.querySelector('#save-pending-overlay')`), 'current tab choice persisted');
    await waitFor(() => stale.evaluate(`Boolean(document.querySelector('.recovery-screen'))`), 'stale tab conflict screen');
    assert.match(await stale.evaluate(`document.querySelector('.recovery-screen').innerText`), /changed in another tab/i);
    await stale.click('#reload-latest-save');
    await waitFor(() => stale.evaluate(`!document.querySelector('.recovery-screen') && !document.querySelector('.launch-splash')`), 'stale tab reload of latest save');
    results.assertions.push('stale-tab writes stop after external save changes');

    await initial.evaluate(`localStorage.setItem(${JSON.stringify(SAVE_KEY)}, '{"raw malformed synthetic progress"')`);
    await initial.call('Page.reload');
    await initial.waitSelector('.recovery-screen');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), '{"raw malformed synthetic progress"');
    const restoreAvailable = await initial.evaluate(`Boolean(document.querySelector('#restore-local-backup'))`);
    assert.equal(restoreAvailable, true, 'validated local backup must be offered explicitly');
    for (const viewport of [{ width: 320, height: 720 }, { width: 375, height: 667 }, { width: 390, height: 844 }, { width: 430, height: 932 }]) {
      await initial.call('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: true });
      const dimensions = await initial.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight})');
      assert.equal(dimensions.scrollWidth <= dimensions.width, true, `recovery content overflows horizontally at ${viewport.width}x${viewport.height}`);
      assert.equal(await initial.evaluate(`Boolean(document.querySelector('#restore-local-backup')?.getBoundingClientRect().width)`), true);
    }
    await initial.evaluate('window.confirm = () => true');
    await initial.evaluate('window.confirm = () => false');
    const malformedBeforeCancelledRestore = await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
    await initial.click('#restore-local-backup');
    assert.equal(await initial.evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`), malformedBeforeCancelledRestore, 'cancelled backup restoration must leave primary data unchanged');
    await initial.evaluate('window.confirm = () => true');
    await initial.click('#restore-local-backup');
    await waitFor(() => initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).character.name === 'Imported synthetic traveler' && !document.querySelector('.recovery-screen')`), 'explicit validated backup restoration');
    const rawRecovery = await initial.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(`${SAVE_KEY}.recovery-raw.v1`)})).raw`);
    assert.equal(rawRecovery, '{"raw malformed synthetic progress"');
    await initial.click('#open-save-tools');
    await initial.waitSelector('#export-recovery-record');
    await initial.click('#export-recovery-record');
    const recoveryExportPath = await waitFor(async () => {
      const files = await readdir(downloads);
      const file = files.find((name) => name.startsWith('lets-go-shall-we-recovery-record-') && name.endsWith('.json'));
      return file ? path.join(downloads, file) : null;
    }, 'raw recovery record export');
    const recoveryExport = JSON.parse(await readFile(recoveryExportPath, 'utf8'));
    assert.equal(recoveryExport.raw, '{"raw malformed synthetic progress"');
    results.assertions.push('malformed save is protected, cancelled restore is inert, recovery export preserves exact bytes');

    for (const page of pages) await assertNoRuntimeExceptions(page, 'isolated persistence session');
    results.assertions.push('no uncaught application runtime exceptions');
    results.browser = await (await fetch(`http://127.0.0.1:${browser.port}/json/version`)).json().then((info) => info.Browser);
    return results;
  } finally {
    for (const page of pages) page.close();
    await stopChrome(browser?.process);
    if (server) await new Promise((resolve) => server.close(resolve));
    await removeTemporaryDirectory(temp);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = await runSaveRecoveryBrowserCheck({ chrome: args.chrome ?? process.env.CHROME_BIN, dist: args.dist ?? 'dist', baseUrl: args['base-url'], expectedCount: args['expected-count'] });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Save recovery browser check failed: ${error.stack ?? error.message}`);
    process.exitCode = 1;
  }
}
