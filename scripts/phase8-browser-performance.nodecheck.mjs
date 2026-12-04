import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE_PATH = '/lets-go-shall-we/';

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith('--')) throw new Error(`Unexpected argument ${argv[index]}.`);
    values[argv[index].slice(2)] = argv[++index];
  }
  return values;
}

async function waitFor(predicate, label, timeoutMs = 45_000) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    try { last = await predicate(); if (last) return last; } catch { /* The page is navigating or not ready yet. */ }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`Timed out waiting for ${label}. Last result: ${String(last)}`);
}

class DevToolsPage {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.errors = [];
    this.networkResponses = new Map();
    this.networkFinished = [];
    this.currentLoaderId = '';
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result ?? {});
      } else if (message.method === 'Runtime.exceptionThrown') {
        this.errors.push(message.params.exceptionDetails?.exception?.description ?? message.params.exceptionDetails?.text ?? 'Runtime exception');
      } else if (message.method === 'Network.responseReceived') {
        const response = message.params.response ?? {};
        const request = this.networkResponses.get(message.params.requestId) ?? {};
        this.networkResponses.set(message.params.requestId, { ...request, url: response.url, type: message.params.type, mimeType: response.mimeType });
      } else if (message.method === 'Network.requestWillBeSent') {
        const request = message.params.request ?? {};
        const previous = this.networkResponses.get(message.params.requestId) ?? {};
        this.networkResponses.set(message.params.requestId, { ...previous, url: request.url, loaderId: message.params.loaderId, frameId: message.params.frameId });
      } else if (message.method === 'Network.loadingFinished') {
        const response = this.networkResponses.get(message.params.requestId) ?? {};
        this.networkFinished.push({ ...response, encodedDataLength: message.params.encodedDataLength ?? 0 });
      } else if (message.method === 'Page.frameNavigated' && !message.params.frame?.parentId) {
        this.currentLoaderId = message.params.frame?.loaderId ?? this.currentLoaderId;
      }
    });
  }
  async call(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`DevTools ${method} timed out.`)); }, 20_000);
      this.pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const result = await this.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result?.value;
  }
  async navigate(url) { await this.call('Page.navigate', { url }); }
  close() { try { this.socket.close(); } catch { /* Already closed. */ } }
}

async function serveDist(directory) {
  const root = path.resolve(directory);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      if (!url.pathname.startsWith(BASE_PATH)) { response.writeHead(404).end('Not found'); return; }
      const relative = decodeURIComponent(url.pathname.slice(BASE_PATH.length)) || 'index.html';
      const candidate = path.resolve(root, relative);
      if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) { response.writeHead(400).end('Bad path'); return; }
      const bytes = await readFile(candidate).catch(() => null);
      if (!bytes) { response.writeHead(404).end('Not found'); return; }
      const type = relative.endsWith('.js') ? 'text/javascript; charset=utf-8'
        : relative.endsWith('.css') ? 'text/css; charset=utf-8'
          : relative.endsWith('.json') ? 'application/json; charset=utf-8'
            : relative.endsWith('.svg') ? 'image/svg+xml'
              : relative.endsWith('.jpg') || relative.endsWith('.jpeg') ? 'image/jpeg'
                : relative.endsWith('.woff2') ? 'font/woff2' : 'text/html; charset=utf-8';
      const compressible = /^(?:text\/|application\/(?:javascript|json)|image\/svg\+xml)/.test(type);
      const body = compressible && request.headers['accept-encoding']?.includes('gzip') ? gzipSync(bytes) : bytes;
      const hashed = /(?:^|\/)(?:assets|scenario-data)\//.test(relative);
      response.writeHead(200, {
        'content-type': type,
        'content-length': body.length,
        'cache-control': relative === 'index.html' ? 'no-cache' : hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        ...(body !== bytes ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}),
      }).end(body);
    } catch { response.writeHead(500).end('Isolated build fixture unavailable'); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}${BASE_PATH}` };
}

async function startChrome(executable, profile) {
  const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--remote-allow-origins=*', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const child = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  let launchError;
  child.on('error', error => { launchError = error; });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { stderr = `${stderr}${chunk}`.slice(-6000); });
  const portPath = path.join(profile, 'DevToolsActivePort');
  let portData;
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (launchError) throw new Error(`Could not start Chromium: ${launchError.message}`);
    if (child.exitCode !== null) throw new Error(`Chromium exited before starting DevTools (${child.exitCode}). ${stderr}`);
    try { portData = await readFile(portPath, 'utf8'); break; } catch { await new Promise(resolve => setTimeout(resolve, 50)); }
  }
  if (!portData) throw new Error(`Timed out waiting for Chromium. ${stderr}`);
  return { child, port: Number(portData.split(/\s+/)[0]) };
}

async function stopChrome(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise(resolve => {
    const timer = setTimeout(resolve, 1200);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
    child.kill();
  });
}

async function removeTemp(directory) {
  // On Windows Chrome can release profile handles shortly after its root
  // process exits; allow that bounded shutdown window before failing cleanup.
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try { await rm(directory, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }); return; }
    catch { await new Promise(resolve => setTimeout(resolve, 200)); }
  }
  throw new Error(`Could not remove isolated benchmark directory ${directory}`);
}

const instrument = `(()=>{
  const startedAt=performance.timeOrigin;
  window.__phase8={usableAt:null,gameUsableAt:null,qaPickerAt:null,beginAt:null,choiceAt:null,choiceResponseMs:null,longTasks:[],storageReads:[],storageWrites:[],saveSerializations:[]};
  try{new PerformanceObserver(list=>{for(const item of list.getEntries())window.__phase8.longTasks.push(item.duration)}).observe({type:'longtask',buffered:true})}catch{}
  const check=()=>{
    const data=window.__phase8;const app=document.querySelector('#app');if(!app)return;
    const appStyle=getComputedStyle(app);const controls=app.querySelector('#begin, #continue, #restore-local-backup, #retry-save-write');
    if(controls&&appStyle.visibility!=='hidden'&&Number(appStyle.opacity)>=0.98&&!app.inert){const splash=document.querySelector('.launch-splash');let covered=false;if(splash&&getComputedStyle(splash).visibility!=='hidden'){const r=controls.getBoundingClientRect();const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);covered=!!top&&!controls.contains(top)}if(!covered&&data.usableAt===null)data.usableAt=performance.now()}
    const qa=app.querySelector('[data-qa-scenario-search]');if(qa&&appStyle.visibility!=='hidden'&&Number(appStyle.opacity)>=0.98&&!app.inert&&data.qaPickerAt===null)data.qaPickerAt=performance.now();
    const playing=app.querySelector('.playing');if(playing&&app.querySelector('[data-choice]')&&!document.querySelector('#save-pending-overlay')&&data.gameUsableAt===null)data.gameUsableAt=performance.now();
    if(data.choiceAt!==null&&data.choiceResponseMs===null){const card=app.querySelector('.story-card');if(card!==data.choiceCard||app.querySelector('.success-ending, .death-screen'))data.choiceResponseMs=performance.now()-data.choiceAt}
  };
  window.__phase8StartChoice=()=>{const button=document.querySelector('[data-choice]');if(!button)return false;window.__phase8.choiceCard=document.querySelector('.story-card');window.__phase8.choiceAt=performance.now();button.click();return true};
  setInterval(check,10);
  const originalSet=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){const capture=typeof key==='string'&&/mirpworks\\.lets-go-shall-we\\.(?:save|qa)\\.v1(?:\\.(?:backup|backup-prior|recovery-raw)\\.v1)?$/.test(key);const start=capture?performance.now():0;const result=originalSet.call(this,key,value);if(capture)window.__phase8.storageWrites.push({key:key.replace(/^mirpworks\\.lets-go-shall-we\\.(?:save|qa)\\.v1/,''),durationMs:performance.now()-start,bytes:String(value).length});return result};
  const originalGet=Storage.prototype.getItem;
  Storage.prototype.getItem=function(key){const capture=typeof key==='string'&&/mirpworks\\.lets-go-shall-we\\.(?:save|qa)\\.v1(?:\\.(?:backup|backup-prior|recovery-raw)\\.v1)?$/.test(key);const start=capture?performance.now():0;const result=originalGet.call(this,key);if(capture)window.__phase8.storageReads.push({key:key.replace(/^mirpworks\\.lets-go-shall-we\\.(?:save|qa)\\.v1/,''),durationMs:performance.now()-start,bytes:result?.length??0});return result};
  const originalStringify=JSON.stringify;
  JSON.stringify=function(value,replacer,space){const capture=!!value&&typeof value==='object'&&value.version===1&&Array.isArray(value.bank)&&!!value.itemStates&&'character'in value&&'run'in value;const start=capture?performance.now():0;const result=originalStringify.call(this,value,replacer,space);if(capture)window.__phase8.saveSerializations.push({durationMs:performance.now()-start,bytes:result?.length??0});return result};
})();`;

async function newPage(port, url, profile, viewport = { width: 390, height: 844 }) {
  const targetResponse = await fetch(`http://127.0.0.1:${port}/json/new?about%3Ablank`, { method: 'PUT' });
  assert.equal(targetResponse.ok, true);
  const target = await targetResponse.json();
  const page = new DevToolsPage(target.webSocketDebuggerUrl);
  await page.ready;
  await page.call('Page.enable');
  await page.call('Runtime.enable');
  await page.call('Network.enable');
  await page.call('Performance.enable');
  await page.call('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: true });
  await page.call('Page.addScriptToEvaluateOnNewDocument', { source: instrument });
  if (profile.cpuRate > 1) await page.call('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
  if (profile.latencyMs > 0 || profile.downloadBytesPerSecond > 0) {
    await page.call('Network.emulateNetworkConditions', { offline: false, latency: profile.latencyMs, downloadThroughput: profile.downloadBytesPerSecond, uploadThroughput: Math.max(12_000, profile.downloadBytesPerSecond / 2), connectionType: 'cellular3g' });
  }
  await page.navigate(url);
  return page;
}

async function pageMetrics(page) {
  const resource = await page.evaluate(`(()=>{const origin=location.origin;const rows=performance.getEntriesByType('resource').filter(item=>item.name.startsWith(origin));const byExt=ext=>rows.filter(item=>new URL(item.name).pathname.endsWith(ext));const total=list=>list.reduce((sum,item)=>sum+(item.transferSize||0),0);return{origin,navigation:(()=>{const n=performance.getEntriesByType('navigation')[0];return n?{domContentLoadedMs:n.domContentLoadedEventEnd,loadEventMs:n.loadEventEnd,transferBytes:n.transferSize}:null})(),totalTransferBytes:total(rows),javascriptTransferBytes:total(rows.filter(item=>/\\.m?js(?:$|\\?)/.test(item.name))),cssTransferBytes:total(byExt('.css')),scenarioDataTransferBytes:total(byExt('.json')),resourceCount:rows.length,decodedBytes:rows.reduce((sum,item)=>sum+(item.decodedBodySize||0),0),phase:window.__phase8,longTaskCount:window.__phase8.longTasks.length,maxLongTaskMs:Math.max(0,...window.__phase8.longTasks)}})()`);
  const metrics = await page.call('Performance.getMetrics');
  const metricMap = Object.fromEntries(metrics.metrics.map(({ name, value }) => [name, value]));
  const network = page.networkFinished.filter(({ loaderId }) => loaderId === page.currentLoaderId);
  const external = network.filter(({ url }) => { try { return new URL(url).origin !== new URL(resource.origin ?? 'http://127.0.0.1').origin; } catch { return false; } });
  return {
    ...resource,
    allNetworkEncodedBytes: network.reduce((sum, entry) => sum + entry.encodedDataLength, 0),
    externalNetworkEncodedBytes: external.reduce((sum, entry) => sum + entry.encodedDataLength, 0),
    networkRequestCount: network.length,
    externalNetworkRequestCount: external.length,
    scriptDurationSeconds: metricMap.ScriptDuration,
    taskDurationSeconds: metricMap.TaskDuration,
    jsHeapUsedBytes: metricMap.JSHeapUsedSize,
  };
}

function quantile(values, probability) {
  if (!values.length) return null;
  const ordered = [...values].sort((left, right) => left - right);
  const index = Math.max(0, Math.min(ordered.length - 1, Math.ceil(probability * ordered.length) - 1));
  return ordered[index];
}

async function trial({ chrome, baseUrl, profile, tempRoot }) {
  const profileRoot = await mkdtemp(path.join(tempRoot, 'profile-'));
  const chromeState = await startChrome(chrome, profileRoot);
  const page = await newPage(chromeState.port, baseUrl, profile);
  try {
    const welcome = await waitFor(() => page.evaluate('window.__phase8.usableAt'), 'usable title controls');
    const startup = await pageMetrics(page);
    await page.evaluate(`(()=>{window.__phase8.beginAt=performance.now();document.querySelector('#begin').click()})()`);
    await waitFor(() => page.evaluate('window.__phase8.gameUsableAt'), 'first playable Adventure');
    const firstAdventure = await pageMetrics(page);
    const initialSaveWrites = firstAdventure.phase.storageWrites;
    await page.call('Page.reload');
    await waitFor(() => page.evaluate('window.__phase8.usableAt'), 'saved Traveler resume controls');
    const warmTitleUsableMs = await page.evaluate('window.__phase8.usableAt');
    const warmTitle = await pageMetrics(page);
    await page.evaluate(`document.querySelector('#continue').click()`);
    await waitFor(() => page.evaluate('window.__phase8.gameUsableAt'), 'active Adventure resume');
    const resume = await pageMetrics(page);
    const firstChoice = await page.evaluate('window.__phase8StartChoice()');
    assert.equal(firstChoice, true, 'first playable screen must offer an accessible native choice button');
    await waitFor(() => page.evaluate('window.__phase8.choiceResponseMs'), 'choice result rendering', 15000);
    const choice = await page.evaluate('window.__phase8.choiceResponseMs');
    await waitFor(() => page.evaluate('!document.querySelector(\'#save-pending-overlay\')'), 'choice save verification');
    const choiceSaveWrites = await page.evaluate('window.__phase8.storageWrites');
    const choiceSaveReads = await page.evaluate('window.__phase8.storageReads');
    const choiceSaveSerializations = await page.evaluate('window.__phase8.saveSerializations');
    assert.deepEqual(page.errors, [], 'measured gameplay must not raise uncaught browser exceptions');
    return {
      titleUsableMs: welcome,
      warmTitleUsableMs,
      firstPlayableMs: firstAdventure.phase.gameUsableAt,
      selectionToPlayableMs: firstAdventure.phase.gameUsableAt - firstAdventure.phase.beginAt,
      choiceToResultMs: choice,
      activeResumePlayableMs: resume.phase.gameUsableAt,
      storageWrites: [...initialSaveWrites, ...choiceSaveWrites],
      storageReads: [
        ...startup.phase.storageReads,
        ...firstAdventure.phase.storageReads.slice(startup.phase.storageReads.length),
        ...warmTitle.phase.storageReads,
        ...resume.phase.storageReads.slice(warmTitle.phase.storageReads.length),
        ...choiceSaveReads.slice(resume.phase.storageReads.length),
      ],
      saveSerializations: [
        ...firstAdventure.phase.saveSerializations,
        ...choiceSaveSerializations.slice(resume.phase.saveSerializations.length),
      ],
      initial: { ...startup, phase: undefined },
      warmTitle: { ...warmTitle, phase: undefined },
      firstPlayable: { ...firstAdventure, phase: undefined },
      resume: { ...resume, phase: undefined },
    };
  } finally {
    page.close();
    await stopChrome(chromeState.child);
    await removeTemp(profileRoot);
  }
}

async function qaTrial({ chrome, baseUrl, profile, tempRoot }) {
  const profileRoot = await mkdtemp(path.join(tempRoot, 'qa-profile-'));
  const chromeState = await startChrome(chrome, profileRoot);
  const page = await newPage(chromeState.port, `${baseUrl}?qa=1`, profile);
  try {
    const pickerReadyMs = await waitFor(() => page.evaluate('window.__phase8.qaPickerAt'), 'complete QA picker and searchable Adventure list', 90_000);
    const metrics = await pageMetrics(page);
    const resultCount = await page.evaluate(`document.querySelector('[data-qa-scenario-count]')?.textContent ?? ''`);
    assert.match(resultCount, /^\d+\s+of\s+\d+/);
    assert.deepEqual(page.errors, [], 'QA library load must not raise uncaught browser exceptions');
    return { pickerReadyMs, resultCount, metrics: { ...metrics, phase: undefined } };
  } finally {
    page.close();
    await stopChrome(chromeState.child);
    await removeTemp(profileRoot);
  }
}

function summarize(results) {
  const keys = ['titleUsableMs', 'warmTitleUsableMs', 'firstPlayableMs', 'selectionToPlayableMs', 'choiceToResultMs', 'activeResumePlayableMs'];
  const summary = Object.fromEntries(keys.map(key => [key, { p50: quantile(results.map(result => result[key]), 0.5), p95: quantile(results.map(result => result[key]), 0.95), samples: results.length }]));
  const writes = results.flatMap(result => result.storageWrites);
  summary.storageWriteMs = writes.length ? { count: writes.length, p50: quantile(writes.map(write => write.durationMs), 0.5), p95: quantile(writes.map(write => write.durationMs), 0.95), maxBytes: Math.max(...writes.map(write => write.bytes)) } : { count: 0 };
  const reads = results.flatMap(result => result.storageReads ?? []);
  summary.storageReadMs = reads.length ? { count: reads.length, p50: quantile(reads.map(read => read.durationMs), 0.5), p95: quantile(reads.map(read => read.durationMs), 0.95), maxBytes: Math.max(...reads.map(read => read.bytes)) } : { count: 0 };
  const serializations = results.flatMap(result => result.saveSerializations ?? []);
  summary.saveSerializationMs = serializations.length ? { count: serializations.length, p50: quantile(serializations.map(entry => entry.durationMs), 0.5), p95: quantile(serializations.map(entry => entry.durationMs), 0.95), maxBytes: Math.max(...serializations.map(entry => entry.bytes)) } : { count: 0 };
  return summary;
}

async function benchmark({ chrome, directory, baseUrl, repetitions, profiles }) {
  const local = baseUrl ? null : await serveDist(directory);
  const root = baseUrl ?? local.baseUrl;
  const temp = await mkdtemp(path.join(os.tmpdir(), 'lgsw-phase8-perf-'));
  const results = {};
  try {
    for (const profile of profiles) {
      const trials = [];
      for (let repetition = 0; repetition < repetitions; repetition += 1) {
        trials.push(await trial({ chrome, baseUrl: root, profile, tempRoot: temp }));
      }
      results[profile.name] = { repetitions, throttle: profile, summary: summarize(trials), samples: trials };
      if (profile.name === 'fast') {
        const qaRepetitions = Math.min(3, repetitions);
        const qaSamples = [];
        for (let repetition = 0; repetition < qaRepetitions; repetition += 1) qaSamples.push(await qaTrial({ chrome, baseUrl: root, profile, tempRoot: temp }));
        results[profile.name].qaPicker = {
          repetitions: qaRepetitions,
          readyMs: { p50: quantile(qaSamples.map(sample => sample.pickerReadyMs), 0.5), p95: quantile(qaSamples.map(sample => sample.pickerReadyMs), 0.95), samples: qaRepetitions },
          samples: qaSamples,
        };
      }
    }
    return { source: root, browser: 'Chromium', coldProfile: 'new temporary browser profile per repetition', gzipServer: true, viewport: '390x844 emulation', results };
  } finally {
    await removeTemp(temp);
    if (local) await new Promise(resolve => local.server.close(resolve));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const chrome = args.chrome ?? process.env.CHROME_BIN;
    if (!chrome) throw new Error('Provide --chrome or CHROME_BIN.');
    const profiles = [
      { name: 'fast', cpuRate: 1, latencyMs: 0, downloadBytesPerSecond: 0 },
      { name: 'typical-mobile', cpuRate: 4, latencyMs: 150, downloadBytesPerSecond: 200_000 },
      { name: 'constrained-mobile', cpuRate: 6, latencyMs: 300, downloadBytesPerSecond: 62_500 },
    ];
    const result = await benchmark({ chrome, directory: args.dist ?? 'dist', baseUrl: args['base-url'], repetitions: Number(args.repetitions ?? 5), profiles: args.profile ? profiles.filter(profile => profile.name === args.profile) : profiles });
    const output = `${JSON.stringify(result, null, 2)}\n`;
    if (args.output) {
      await writeFile(path.resolve(args.output), output, 'utf8');
      console.log(JSON.stringify({ saved: path.resolve(args.output), profiles: Object.keys(result.results), browser: result.browser }));
    } else console.log(output);
  } catch (error) {
    console.error(`Phase 8 browser performance benchmark failed: ${error.stack ?? error.message}`);
    process.exitCode = 1;
  }
}
