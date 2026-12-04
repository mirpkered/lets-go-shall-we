import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const generatedRoot = path.join(root, 'src', 'generated');
const contentRoot = path.join(root, 'public', 'scenario-data');
const undefinedMarkerKey = '__lgswGeneratedUndefinedV1';

function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }

function encodeUndefined(value, seen = new Set()) {
  if (value === undefined) return { [undefinedMarkerKey]: true };
  if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') throw new Error(`Scenario content contains unsupported ${typeof value} data.`);
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) throw new Error('Scenario content contains a circular reference.');
  seen.add(value);
  const output = Array.isArray(value)
    ? value.map((entry) => encodeUndefined(entry, seen))
    : Object.fromEntries(Object.entries(value).map(([key, entry]) => {
      if (key === undefinedMarkerKey) throw new Error(`Scenario content uses reserved key ${undefinedMarkerKey}.`);
      return [key, encodeUndefined(entry, seen)];
    }));
  seen.delete(value);
  return output;
}

function assertNoMarkerCollision(value) {
  if (!value || typeof value !== 'object') return;
  if (!Array.isArray(value) && Object.keys(value).length === 1 && value[undefinedMarkerKey] === true) {
    throw new Error(`Scenario content collides with generated marker ${undefinedMarkerKey}.`);
  }
  for (const child of Object.values(value)) assertNoMarkerCollision(child);
}

async function generate() {
  const server = await createServer({
    configFile: false,
    root,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  try {
    const [{ SCENARIOS }, diversity, risk] = await Promise.all([
      server.ssrLoadModule('/src/scenarios/index.ts'),
      server.ssrLoadModule('/src/scenarioDiversity.ts'),
      server.ssrLoadModule('/src/riskClassification.ts'),
    ]);
    const ids = new Set();
    const groups = new Map(Array.from({ length: 32 }, (_, index) => [index.toString(16).padStart(2, '0'), []]));
    const index = [];
    const groupFor = (id) => (Number.parseInt(createHash('sha256').update(id).digest('hex').slice(0, 2), 16) >>> 3).toString(16).padStart(2, '0');

    for (const [order, scenario] of SCENARIOS.entries()) {
      if (!scenario || typeof scenario.id !== 'string' || !scenario.id || ids.has(scenario.id)) {
        throw new Error(`Scenario registry has a missing or duplicate identity at position ${order}.`);
      }
      ids.add(scenario.id);
      assertNoMarkerCollision(scenario);
      const metadata = diversity.classifyScenario(scenario);
      const groupId = groupFor(scenario.id);
      groups.get(groupId).push(encodeUndefined(scenario));
      index.push({
        order,
        id: scenario.id,
        title: scenario.title,
        sceneIds: Object.keys(scenario.scenes),
        nonQualifyingSceneIds: Object.entries(scenario.scenes).filter(([, scene]) => scene.countsForProgression === false).map(([id]) => id),
        selectionCategory: metadata.activities[0] ?? 'other activity',
        selectionRiskTier: risk.scenarioRiskTier(scenario),
        selectionHistoricalPresence: metadata.historicalPresence,
        selectionAvailability: diversity.getSeasonAvailability(scenario),
        ...(scenario.selectionRequirements ? { selectionRequirements: scenario.selectionRequirements } : {}),
        ...(scenario.saveVersion !== undefined ? { saveVersion: scenario.saveVersion } : {}),
        ...(scenario.runRandomSelections ? { runRandomSelections: scenario.runRandomSelections } : {}),
        groupId,
      });
    }

    const assets = [];
    const groupContents = [];
    for (const [groupId, scenarios] of groups) {
      if (!scenarios.length) continue;
      const source = Buffer.from(`${JSON.stringify({ schema: 'lgsw.scenario-content.v1', groupId, scenarios })}\n`);
      const digest = sha256(source);
      const fileName = `g-${groupId}-${digest.slice(0, 20)}.json`;
      const asset = {
        groupId,
        path: `scenario-data/${fileName}`,
        sizeBytes: source.length,
        sha256: digest,
        scenarioIds: index.filter((entry) => entry.groupId === groupId).map((entry) => entry.id),
      };
      assets.push(asset);
      groupContents.push({ fileName, source });
    }

    await mkdir(generatedRoot, { recursive: true });
    await mkdir(contentRoot, { recursive: true });
    // Retire only this generator's content-addressed files. Preserve any
    // unrelated or hand-placed files in the generated-output directories.
    for (const entry of await readdir(contentRoot, { withFileTypes: true })) {
      if (entry.isFile() && /^g-[0-9a-f]{2}-[0-9a-f]{20}\.json$/.test(entry.name)) {
        await rm(path.join(contentRoot, entry.name));
      }
    }
    const json = (value) => JSON.stringify(JSON.stringify(value));
    const moduleSource = [
      "import type { HistoricalPresence, RiskTier, RunRandomSelection, Scenario, ScenarioSelectionRequirement, SeasonAvailability } from '../types';",
      'export interface ScenarioRuntimeEntry { order: number; id: string; title: string; sceneIds: string[]; nonQualifyingSceneIds: string[]; selectionCategory: string; selectionRiskTier: RiskTier; selectionHistoricalPresence: HistoricalPresence; selectionAvailability: SeasonAvailability; selectionRequirements?: ScenarioSelectionRequirement[]; saveVersion?: number; runRandomSelections?: RunRandomSelection[]; groupId: string; }',
      'export interface ScenarioRuntimeAsset { groupId: string; path: string; sizeBytes: number; sha256: string; scenarioIds: string[]; }',
      `export const SCENARIO_INDEX = JSON.parse(${json(index)}) as ScenarioRuntimeEntry[];`,
      `export const SCENARIO_ASSETS = JSON.parse(${json(assets)}) as ScenarioRuntimeAsset[];`,
      '',
    ].join('\n');
    await writeFile(path.join(generatedRoot, 'scenario-runtime.ts'), moduleSource, 'utf8');
    for (const item of groupContents) await writeFile(path.join(contentRoot, item.fileName), item.source);
    console.log(JSON.stringify({
      generated: true,
      scenarios: index.length,
      groups: assets.length,
      selectorIndexBytes: Buffer.byteLength(moduleSource),
      contentBytes: assets.reduce((sum, asset) => sum + asset.sizeBytes, 0),
      contentGzipBytes: groupContents.reduce((sum, item) => sum + gzipSync(item.source).length, 0),
    }));
  } finally {
    await server.close();
  }
}

generate().catch((error) => {
  console.error(`Scenario runtime generation failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
