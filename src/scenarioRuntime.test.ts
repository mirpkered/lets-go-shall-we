import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS } from './scenarios';
import { classifyScenario, getSeasonAvailability } from './scenarioDiversity';
import { scenarioRiskTier } from './riskClassification';
import { selectionDiagnostics, selectionDiagnosticsFromCandidates, selectScenario, selectScenarioFromCandidates } from './scenarioSelection';
import type { SelectionPressure } from './scenarioSelection';
import { SCENARIO_ASSETS, SCENARIO_INDEX, hasScenarioScene, loadScenario } from './scenarioRuntime';
import { newCharacter } from './engine';
import type { Character } from './types';

const root = path.resolve(import.meta.dirname, '..');
const markerKey = '__lgswGeneratedUndefinedV1';

function restoreGeneratedUndefined(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;
  if (!Array.isArray(value) && Object.keys(value).length === 1 && (value as Record<string, unknown>)[markerKey] === true) return undefined;
  if (Array.isArray(value)) return value.map(restoreGeneratedUndefined);
  for (const [key, child] of Object.entries(value)) (value as Record<string, unknown>)[key] = restoreGeneratedUndefined(child);
  return value;
}

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x1_0000_0000; };
}

function scenariosForSelection(character: Character, completions: number): Character {
  return { ...character, adventuresCompleted: completions };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('generated scenario runtime', () => {
  it('derives a complete ordered selector and save-identity index from the canonical registry', () => {
    expect(SCENARIO_INDEX.map(({ id }) => id)).toEqual(SCENARIOS.map(({ id }) => id));
    for (let index = 0; index < SCENARIOS.length; index += 1) {
      const scenario = SCENARIOS[index];
      const entry = SCENARIO_INDEX[index];
      const diversity = classifyScenario(scenario);
      expect(entry.order).toBe(index);
      expect(entry.title).toBe(scenario.title);
      expect(entry.sceneIds).toEqual(Object.keys(scenario.scenes));
      expect(entry.nonQualifyingSceneIds).toEqual(Object.entries(scenario.scenes).filter(([, scene]) => scene.countsForProgression === false).map(([id]) => id));
      expect(entry.selectionCategory).toBe(diversity.activities[0] ?? 'other activity');
      expect(entry.selectionRiskTier).toBe(scenarioRiskTier(scenario));
      expect(entry.selectionHistoricalPresence).toBe(diversity.historicalPresence);
      expect(entry.selectionAvailability).toEqual(getSeasonAvailability(scenario));
      expect(entry.selectionRequirements).toEqual(scenario.selectionRequirements);
      for (const sceneId of Object.keys(scenario.scenes)) expect(hasScenarioScene(scenario.id, sceneId)).toBe(true);
    }
    expect(SCENARIO_ASSETS).toHaveLength(32);
    expect(new Set(SCENARIO_ASSETS.flatMap(({ scenarioIds }) => scenarioIds)).size).toBe(SCENARIOS.length);
  });

  it('preserves deterministic eligible sets, weights, order and seeded selections', () => {
    const character = newCharacter('Mara');
    character.historyFlags = ['saw-the-signal', 'helped-at-the-inn'];
    character.lore = ['old-railroad-custom'];
    character.knowledge = ['iron-misleads-compass'];
    character.knowledgeKeys = ['rail-compass-bearing'];
    character.contacts = [{ id: 'station-master', name: 'Inez', role: 'station keeper', sourceScenarioId: 'the-pie-with-no-recipe' }];
    character.favors = [{ id: 'clean-apron', contactId: 'innkeeper', description: 'A supper at the inn', sourceScenarioId: 'the-last-clean-apron', status: 'available' }];
    const profiles: Array<SelectionPressure & { recent: string[]; categories: string[]; counts: Record<string, number> }> = [
      { selectionMonth: 1, adventuresCompleted: 0, character: null, recent: [], categories: [], counts: {} },
      { selectionMonth: 4, adventuresCompleted: 5, character: scenariosForSelection(character, 5), recent: ['bridge-out', 'the-empty-wagon'], categories: ['labor/repair'], counts: { 'the-pass-before-snow': 2 } },
      { selectionMonth: 7, adventuresCompleted: 20, character: scenariosForSelection(character, 20), recent: ['the-pie-with-no-recipe'], categories: ['social interaction', 'animals'], counts: { 'the-night-mile-past-the-siding': 1, 'the-broken-antler': 3 } },
      { selectionMonth: 10, adventuresCompleted: 50, character: scenariosForSelection(character, 50), recent: ['christmas-at-the-station', 'the-third-knock'], categories: ['investigation/mystery', 'travel/exploration'], counts: {} },
      { selectionMonth: 12, adventuresCompleted: 80, character: scenariosForSelection(character, 80), recent: ['ice-lanterns', 'the-thaw', 'road-under-snow'], categories: ['survival', 'negotiation/trade'], counts: { 'the-long-way-home': 1 } },
    ];

    for (let profileIndex = 0; profileIndex < profiles.length; profileIndex += 1) {
      const profile = profiles[profileIndex];
      const pressure = {
        selectionMonth: profile.selectionMonth,
        adventuresCompleted: profile.adventuresCompleted,
        character: profile.character,
        categoryHistory: profile.categories,
        scenarioPlayCounts: profile.counts,
        recentRiskHistory: [{ scenarioId: 'synthetic-low', tier: 'LOW' as const }, { scenarioId: 'synthetic-high', tier: 'HIGH' as const }],
      };
      const full = selectionDiagnostics(SCENARIOS, profile.recent, pressure);
      const indexed = selectionDiagnosticsFromCandidates(SCENARIO_INDEX, profile.recent, pressure);
      expect(indexed.eligibleCount).toBe(full.eligibleCount);
      expect(indexed.seasonEligibleCount).toBe(full.seasonEligibleCount);
      expect(indexed.relaxedRecentIds).toEqual(full.relaxedRecentIds);
      expect(indexed.categoryWeights).toEqual(full.categoryWeights);
      expect(indexed.tierSummary).toEqual(full.tierSummary);
      expect(indexed.scenarios.map(({ scenario, tier, category, weight, seasonalWeight, historicalWeight, replayWeight }) => [scenario.id, tier, category, weight, seasonalWeight, historicalWeight, replayWeight]))
        .toEqual(full.scenarios.map(({ scenario, tier, category, weight, seasonalWeight, historicalWeight, replayWeight }) => [scenario.id, tier, category, weight, seasonalWeight, historicalWeight, replayWeight]));

      for (let seed = 0; seed < 40; seed += 1) {
        const seedValue = (profileIndex + 1) * 1000 + seed;
        expect(selectScenarioFromCandidates(SCENARIO_INDEX, profile.recent, seeded(seedValue), pressure)?.id)
          .toBe(selectScenario(SCENARIOS, profile.recent, seeded(seedValue), pressure)?.id);
      }
    }
  });

  it('round-trips all grouped content without changing authored fields or scene order', async () => {
    const sourceById = new Map(SCENARIOS.map((scenario) => [scenario.id, scenario]));
    const seen = new Set<string>();
    for (const asset of SCENARIO_ASSETS) {
      const bytes = await readFile(path.join(root, 'public', asset.path));
      expect(bytes.length).toBe(asset.sizeBytes);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.sha256);
      const envelope = JSON.parse(bytes.toString('utf8')) as { schema: string; groupId: string; scenarios: unknown[] };
      expect(envelope.schema).toBe('lgsw.scenario-content.v1');
      expect(envelope.groupId).toBe(asset.groupId);
      const scenarios = restoreGeneratedUndefined(envelope.scenarios) as typeof SCENARIOS;
      expect(scenarios.map(({ id }) => id)).toEqual(asset.scenarioIds);
      for (const scenario of scenarios) {
        expect(seen.has(scenario.id)).toBe(false);
        seen.add(scenario.id);
        expect(scenario).toEqual(sourceById.get(scenario.id));
      }
    }
    expect(seen.size).toBe(SCENARIOS.length);
  });

  it('retries an unavailable content group without touching the selected identity', async () => {
    const entry = SCENARIO_INDEX.find(({ id }) => id === 'broken-bell')!;
    const asset = SCENARIO_ASSETS.find(({ groupId }) => groupId === entry.groupId)!;
    const bytes = await readFile(path.join(root, 'public', asset.path));
    const fetchMock = vi.fn(async () => new Response('temporarily unavailable', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadScenario(entry.id, '/lets-go-shall-we/')).rejects.toThrow(/temporarily unavailable/);
    expect(entry.id).toBe('broken-bell');

    vi.stubGlobal('fetch', vi.fn(async () => new Response(bytes, { status: 200 })));
    const scenario = await loadScenario(entry.id, '/lets-go-shall-we/');
    expect(scenario?.id).toBe(entry.id);
    expect(Object.keys(scenario?.scenes ?? {})).toEqual(entry.sceneIds);
  });

  it.each(['headers', 'body'] as const)('times out stalled %s, aborts the shared request, and retries the same group', async (phase) => {
    // Isolate the one-group cache from other cases.
    vi.resetModules();
    const { loadScenario: loadFresh } = await import('./scenarioRuntime');
    const asset = SCENARIO_ASSETS[0];
    const [id, anotherId] = asset.scenarioIds;
    const bytes = await readFile(path.join(root, 'public', asset.path));
    vi.useFakeTimers();

    let finishBody!: (body: ArrayBuffer) => void;
    const delayedBody = new Promise<ArrayBuffer>((resolve) => { finishBody = resolve; });
    let finishHeaders!: (response: Response) => void;
    const delayedHeaders = new Promise<Response>((resolve) => { finishHeaders = resolve; });
    const arrayBuffer = vi.fn(() => delayedBody);
    const fetchMock = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>()
      .mockImplementationOnce(async () => phase === 'headers' ? delayedHeaders : { ok: true, arrayBuffer } as unknown as Response)
      .mockImplementationOnce(async () => new Response(bytes));
    vi.stubGlobal('fetch', fetchMock);

    const shared = Promise.allSettled([loadFresh(id, '/'), loadFresh(anotherId, '/')]);
    const signal = fetchMock.mock.calls[0][1].signal;
    await vi.advanceTimersByTimeAsync(11_999);
    expect(signal?.aborted).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(arrayBuffer).toHaveBeenCalledTimes(phase === 'body' ? 1 : 0);

    await vi.advanceTimersByTimeAsync(1);
    const failures = await shared;
    expect(failures).toEqual(Array(2).fill(expect.objectContaining({
      status: 'rejected',
      reason: expect.objectContaining({ name: 'ScenarioContentLoadError', message: expect.stringMatching(/took too long/i) }),
    })));
    expect(signal?.aborted).toBe(true);

    const retry = loadFresh(id, '/');
    const lateInvalidResponse = new Response('not the group');
    finishHeaders(lateInvalidResponse);
    finishBody(await new Response('invalid body').arrayBuffer());
    await expect(retry).resolves.toMatchObject({ id });
    await expect(loadFresh(anotherId, '/')).resolves.toMatchObject({ id: anotherId });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0].href).toBe(fetchMock.mock.calls[0][0].href);
    expect(fetchMock.mock.calls[1][1].signal?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('bounds the retained content working set while allowing cached asset reloads', async () => {
    const uniqueGroups = [...new Map(SCENARIO_INDEX.map((entry) => [entry.groupId, entry])).values()].slice(0, 3);
    expect(uniqueGroups).toHaveLength(3);
    const bytesByPath = new Map<string, Uint8Array>();
    for (const asset of SCENARIO_ASSETS) {
      const bytes = await readFile(path.join(root, 'public', asset.path));
      bytesByPath.set(asset.path, bytes);
    }
    const requests = new Map<string, number>();
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      const asset = SCENARIO_ASSETS.find(({ path: assetPath }) => url.includes(assetPath));
      if (!asset) return new Response('unknown fixture', { status: 404 });
      requests.set(asset.groupId, (requests.get(asset.groupId) ?? 0) + 1);
      const bytes = bytesByPath.get(asset.path);
      return new Response(bytes ? new TextDecoder().decode(bytes) : null, { status: 200 });
    }));

    const [first, second, third] = uniqueGroups;
    await loadScenario(first.id, '/lets-go-shall-we/');
    await loadScenario(second.id, '/lets-go-shall-we/');
    await loadScenario(third.id, '/lets-go-shall-we/');
    await loadScenario(first.id, '/lets-go-shall-we/');
    await loadScenario(second.id, '/lets-go-shall-we/');

    expect(requests.get(first.groupId)).toBeGreaterThanOrEqual(1);
    expect(requests.get(second.groupId)).toBeGreaterThanOrEqual(2);
    expect(requests.get(third.groupId)).toBeGreaterThanOrEqual(1);
  });
});
