import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { performance } from 'node:perf_hooks';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const markerKey = '__lgswGeneratedUndefinedV1';
const horizons = [907, 1000, 1500, 2000];

function encodeUndefined(value, seen = new Set()) {
  if (value === undefined) return { [markerKey]: true };
  if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') throw new Error(`Unsupported synthetic content value: ${typeof value}`);
  if (!value || typeof value !== 'object') return value;
  if (seen.has(value)) throw new Error('Synthetic Adventure fixture contains a cycle.');
  seen.add(value);
  const output = Array.isArray(value)
    ? value.map(child => encodeUndefined(child, seen))
    : Object.fromEntries(Object.entries(value).map(([key, child]) => [key, encodeUndefined(child, seen)]));
  seen.delete(value);
  return output;
}

function hashGroup(id) { return (Number.parseInt(createHash('sha256').update(id).digest('hex').slice(0, 2), 16) >>> 3).toString(16).padStart(2, '0'); }
function quantile(values, fraction) { const ordered = [...values].sort((a, b) => a - b); return ordered[Math.min(ordered.length - 1, Math.ceil(ordered.length * fraction) - 1)]; }
function seeded(seed) { let value = seed >>> 0; return () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 0x1_0000_0000; }; }

async function run() {
  const server = await createServer({ configFile: false, root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const [{ SCENARIOS }, runtime, selection] = await Promise.all([
      server.ssrLoadModule('/src/scenarios/index.ts'),
      server.ssrLoadModule('/src/scenarioRuntime.ts'),
      server.ssrLoadModule('/src/scenarioSelection.ts'),
    ]);
    const syntheticRows = new Map();
    const selectorSamplesByHorizon = new Map();
    for (const horizon of horizons) {
      const rows = [];
      const groups = new Map(Array.from({ length: 32 }, (_, index) => [index.toString(16).padStart(2, '0'), []]));
      for (let index = 0; index < horizon; index += 1) {
        const sourceIndex = index % SCENARIOS.length;
        const source = SCENARIOS[sourceIndex];
        const scenario = index < SCENARIOS.length ? source : { ...source, id: `phase8-synthetic-${index + 1}`, title: `Synthetic scale fixture ${index + 1}` };
        const sourceRow = runtime.SCENARIO_INDEX[sourceIndex];
        const row = index < SCENARIOS.length ? sourceRow : { ...sourceRow, order: index, id: scenario.id, title: scenario.title };
        rows.push(row);
        const group = groups.get(hashGroup(scenario.id));
        group.push(encodeUndefined(scenario));
      }
      syntheticRows.set(horizon, rows);
      let contentBytes = 0;
      let contentGzipBytes = 0;
      for (const [groupId, scenarios] of groups) {
        if (!scenarios.length) continue;
        const bytes = Buffer.from(`${JSON.stringify({ schema: 'lgsw.scenario-content.v1', groupId, scenarios })}\n`);
        contentBytes += bytes.length;
        contentGzipBytes += gzipSync(bytes).length;
      }
      const indexBytes = Buffer.byteLength(JSON.stringify(rows));
      const samples = [];
      for (let iteration = 0; iteration < 35; iteration += 1) {
        const start = performance.now();
        selection.selectScenarioFromCandidates(rows, [], seeded(iteration + 13), { adventuresCompleted: 18, selectionMonth: 6 });
        const elapsed = performance.now() - start;
        if (iteration >= 5) samples.push(elapsed);
      }
      selectorSamplesByHorizon.set(horizon, samples);
      console.log(JSON.stringify({ horizon, synthetic: horizon !== 907, metadataJsonBytes: indexBytes, contentBytes, contentGzipBytes, selectorSamples: samples.length, selectorMs: { p50: quantile(samples, 0.5), p95: quantile(samples, 0.95), max: Math.max(...samples) } }));
    }
    const baselineSamples = [];
    for (let iteration = 0; iteration < 35; iteration += 1) {
      const start = performance.now();
      selection.selectScenario(SCENARIOS, [], seeded(iteration + 13), { adventuresCompleted: 18, selectionMonth: 6 });
      const elapsed = performance.now() - start;
      if (iteration >= 5) baselineSamples.push(elapsed);
    }
    const indexedSamples = selectorSamplesByHorizon.get(907);
    console.log(JSON.stringify({ comparison: 'original full-object selector vs generated 907-row index', samples: baselineSamples.length, originalFullObjectSelectorMs: { p50: quantile(baselineSamples, 0.5), p95: quantile(baselineSamples, 0.95), max: Math.max(...baselineSamples) }, indexedCandidateSelectorMs: { p50: quantile(indexedSamples, 0.5), p95: quantile(indexedSamples, 0.95), max: Math.max(...indexedSamples) } }));
    void syntheticRows;
  } finally {
    await server.close();
  }
}

run().catch(error => {
  console.error(`Phase 8 synthetic scaling benchmark failed: ${error.stack ?? error.message}`);
  process.exitCode = 1;
});
