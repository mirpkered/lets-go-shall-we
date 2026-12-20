import { SCENARIO_ASSETS, SCENARIO_INDEX, type ScenarioRuntimeEntry } from './generated/scenario-runtime';
import type { Scenario } from './types';

export { SCENARIO_ASSETS, SCENARIO_INDEX };
export type { ScenarioRuntimeEntry };

const entryById = new Map(SCENARIO_INDEX.map((entry) => [entry.id, entry]));
const assetByGroup = new Map(SCENARIO_ASSETS.map((asset) => [asset.groupId, asset]));
const groupPromises = new Map<string, Promise<Scenario[]>>();
// Keep the active/recent content working set small as the library grows.
// Hashed public assets remain available through the browser's normal HTTP cache.
const groupCache = new Map<string, Scenario[]>();
const MAX_CACHED_GROUPS = 1;
const CONTENT_REQUEST_TIMEOUT_MS = 12_000;
const undefinedMarkerKey = '__lgswGeneratedUndefinedV1';

export class ScenarioContentLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScenarioContentLoadError';
  }
}

export function getScenarioMetadata(id: string): ScenarioRuntimeEntry | undefined {
  return entryById.get(id);
}

export function hasScenarioScene(scenarioId: string, sceneId: string): boolean {
  return entryById.get(scenarioId)?.sceneIds.includes(sceneId) ?? false;
}

function restoreUndefinedValues(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;
  if (!Array.isArray(value) && Object.keys(value).length === 1 && (value as Record<string, unknown>)[undefinedMarkerKey] === true) return undefined;
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) value[index] = restoreUndefinedValues(value[index]);
    return value;
  }
  for (const [key, child] of Object.entries(value)) (value as Record<string, unknown>)[key] = restoreUndefinedValues(child);
  return value;
}

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((value) => value.toString(16).padStart(2, '0')).join('');
}

function validateGroup(payload: unknown, groupId: string): Scenario[] {
  const asset = assetByGroup.get(groupId);
  if (!asset || !payload || typeof payload !== 'object') throw new ScenarioContentLoadError('This Adventure content could not be verified. Your saved progress remains unchanged.');
  const envelope = payload as { schema?: unknown; groupId?: unknown; scenarios?: unknown };
  if (envelope.schema !== 'lgsw.scenario-content.v1' || envelope.groupId !== groupId || !Array.isArray(envelope.scenarios)) {
    throw new ScenarioContentLoadError('This Adventure content belongs to a different or incomplete release. Your saved progress remains unchanged.');
  }
  const expected = asset.scenarioIds.map((id) => entryById.get(id));
  if (expected.some((entry) => !entry) || envelope.scenarios.length !== expected.length) {
    throw new ScenarioContentLoadError('This Adventure group does not match the verified index. Your saved progress remains unchanged.');
  }
  const scenarios = restoreUndefinedValues(envelope.scenarios) as Scenario[];
  for (let index = 0; index < scenarios.length; index += 1) {
    const scenario = scenarios[index];
    const metadata = expected[index]!;
    if (!scenario || scenario.id !== metadata.id || scenario.title !== metadata.title || !scenario.scenes || typeof scenario.scenes !== 'object') {
      throw new ScenarioContentLoadError('This Adventure group does not match the verified index. Your saved progress remains unchanged.');
    }
    const sceneIds = Object.keys(scenario.scenes);
    if (sceneIds.length !== metadata.sceneIds.length || sceneIds.some((id, sceneIndex) => id !== metadata.sceneIds[sceneIndex])) {
      throw new ScenarioContentLoadError('This Adventure group does not match the verified scene list. Your saved progress remains unchanged.');
    }
  }
  return scenarios;
}

async function readGroupBytes(url: URL): Promise<ArrayBuffer> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ScenarioContentLoadError('The connection took too long to load this Adventure. Check the connection and try again.'));
      controller.abort();
    }, CONTENT_REQUEST_TIMEOUT_MS);
  });
  const request = async () => {
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new ScenarioContentLoadError('Adventure content is temporarily unavailable. Retry when the connection is available; your progress has not changed.');
      return await response.arrayBuffer();
    } catch (error) {
      if (error instanceof ScenarioContentLoadError) throw error;
      throw new ScenarioContentLoadError('Adventure content could not be reached. Check the connection and retry; your progress has not changed.');
    }
  };
  try {
    // Cover both response headers and body. Late responses cannot reach verification or the cache.
    return await Promise.race([deadline, request()]);
  } finally {
    clearTimeout(timer);
  }
}

async function loadGroup(groupId: string, baseUrl: string): Promise<Scenario[]> {
  const cached = groupCache.get(groupId);
  if (cached) {
    groupCache.delete(groupId);
    groupCache.set(groupId, cached);
    return cached;
  }
  const existing = groupPromises.get(groupId);
  if (existing) return existing;
  const asset = assetByGroup.get(groupId);
  if (!asset) throw new ScenarioContentLoadError('The selected Adventure is not available in this release. Your saved progress remains unchanged.');

  const loading = (async () => {
    const pageUrl = globalThis.location?.href ?? 'http://localhost/';
    const bytes = await readGroupBytes(new URL(asset.path, new URL(baseUrl, pageUrl)));
    if (bytes.byteLength !== asset.sizeBytes) throw new ScenarioContentLoadError('Adventure content did not match this release. Your progress has not changed. Retry loading.');
    try {
      const cryptoApi = globalThis.crypto;
      if (cryptoApi?.subtle) {
        const digest = toHex(await cryptoApi.subtle.digest('SHA-256', bytes));
        if (digest !== asset.sha256) throw new ScenarioContentLoadError('Adventure content failed its release integrity check. Your progress has not changed.');
      }
    } catch (error) {
      if (error instanceof ScenarioContentLoadError) throw error;
      throw new ScenarioContentLoadError('Adventure content could not be integrity-checked. Your progress has not changed.');
    }
    let payload: unknown;
    try { payload = JSON.parse(new TextDecoder().decode(bytes)); }
    catch { throw new ScenarioContentLoadError('Adventure content could not be read. Your progress has not changed.'); }
    return validateGroup(payload, groupId);
  })();
  groupPromises.set(groupId, loading);
  try {
    const scenarios = await loading;
    groupCache.set(groupId, scenarios);
    while (groupCache.size > MAX_CACHED_GROUPS) groupCache.delete(groupCache.keys().next().value!);
    return scenarios;
  } finally {
    groupPromises.delete(groupId);
  }
}

export async function loadScenario(id: string, baseUrl: string): Promise<Scenario | undefined> {
  const entry = entryById.get(id);
  if (!entry) return undefined;
  const group = await loadGroup(entry.groupId, baseUrl);
  return group.find((scenario) => scenario.id === id);
}

export async function loadAllScenarios(baseUrl: string): Promise<Scenario[]> {
  const groups = await Promise.all(SCENARIO_ASSETS.map((asset) => loadGroup(asset.groupId, baseUrl)));
  const byId = new Map(groups.flat().map((scenario) => [scenario.id, scenario]));
  if (byId.size !== SCENARIO_INDEX.length) throw new ScenarioContentLoadError('The complete Adventure library could not be verified.');
  const scenarios = SCENARIO_INDEX.map((entry) => byId.get(entry.id));
  if (scenarios.some((scenario) => !scenario)) throw new ScenarioContentLoadError('The complete Adventure library does not match its index.');
  return scenarios as Scenario[];
}
