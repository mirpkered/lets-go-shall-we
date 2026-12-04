import { describe, expect, it } from 'vitest';
import { performance } from 'node:perf_hooks';
import { newCharacter, startRun } from './engine';
import { AFTER_THE_STORM } from './scenarios/afterTheStorm';
import { SCENARIOS } from './scenarios';
import { createSaveExport, parseSaveExport } from './saveBackup';
import { backupStorageKey, EMPTY_SAVE, loadSaveResult, SAVE_KEY, saveGame } from './storage';
import type { SaveData } from './types';

class CountingStorage implements Storage {
  values = new Map<string, string>();
  writes = 0;
  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.writes += 1; this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

function syntheticSave(completions: number): SaveData {
  const character = newCharacter(`Synthetic ${completions}`);
  character.id = `phase7-stress-${completions}`;
  character.adventuresCompleted = completions;
  character.money = completions * 2;
  character.carriedItems = ['travelCompass', 'travelRope'];
  character.carriedItem = 'travelCompass';
  character.lore = Array.from({ length: Math.min(completions, 40) }, (_, index) => `Synthetic place memory ${index + 1}`);
  character.knowledge = Array.from({ length: Math.min(completions, 33) }, (_, index) => `Synthetic learned fact ${index + 1}`);
  character.historyFlags = Array.from({ length: completions }, (_, index) => `synthetic_experience_${index + 1}`);
  character.scenarioCategoryHistory = Array.from({ length: Math.min(completions, 8) }, (_, index) => `synthetic_category_${index + 1}`);
  character.scenarioPlayCounts = Object.fromEntries(SCENARIOS.slice(0, completions).map((scenario) => [scenario.id, 1]));
  character.quickExitEndingIds = SCENARIOS.slice(0, completions).map((scenario) => `${scenario.id}:syntheticEnding`);
  character.contacts = Array.from({ length: Math.min(completions, 20) }, (_, index) => ({ id: `synthetic_contact_${index}`, name: `Contact ${index}`, role: 'local helper', sourceScenarioId: AFTER_THE_STORM.id }));
  character.favors = Array.from({ length: Math.min(completions, 20) }, (_, index) => ({ id: `synthetic_favor_${index}`, contactId: `synthetic_contact_${index}`, description: `A specific synthetic offer ${index}`, sourceScenarioId: AFTER_THE_STORM.id, status: index % 2 ? 'consumed' as const : 'available' as const }));
  character.supplies = { ritualChalk: Math.min(2, Math.ceil(completions / 10)) };
  const state: SaveData = {
    ...structuredClone(EMPTY_SAVE), bank: ['graveCoin', 'brassCandlestick', 'bronzeMaskFragment', 'boneKey', 'yewCharm'], character,
    itemStates: Object.fromEntries(['travelCompass', 'travelRope'].map((id, index) => [id, { condition: index ? 'DAMAGED' as const : 'NORMAL' as const, upgrades: [], provenance: ['synthetic Phase 7 stress fixture'] }])),
    recentScenarioIds: SCENARIOS.slice(0, 5).map((scenario) => scenario.id),
    recentRiskHistory: SCENARIOS.slice(0, 8).map((scenario, index) => ({ scenarioId: scenario.id, tier: (['LOW', 'MODERATE', 'HIGH', 'SEVERE'] as const)[index % 4] })),
  };
  if (completions > 0) {
    state.run = startRun(character, AFTER_THE_STORM, () => 0.25);
    state.run.runId = `phase7-stress-run-${completions}`;
  }
  return state;
}

describe('bounded synthetic save stress round trips', () => {
  it('round-trips all requested journey horizons with the maximum current Bank and continuity payloads', () => {
    const measurements: Array<Record<string, number>> = [];
    for (const horizon of [0, 1, 5, 10, 20, 50, 100, 200]) {
      const fixture = syntheticSave(horizon);
      const storage = new CountingStorage();
      const writeStarted = performance.now();
      saveGame(fixture, storage);
      const firstWriteMs = performance.now() - writeStarted;
      fixture.character!.money += 1;
      const rotateStarted = performance.now();
      saveGame(fixture, storage);
      const backupRotationMs = performance.now() - rotateStarted;
      const loadStarted = performance.now();
      const firstReload = loadSaveResult(storage);
      if (firstReload.status === 'MIGRATED') saveGame(firstReload.data, storage, SAVE_KEY, firstReload.raw);
      const reloaded = loadSaveResult(storage);
      const loadMs = performance.now() - loadStarted;
      expect(reloaded.status).toBe('VALID');
      if (!('data' in reloaded)) throw new Error(`Synthetic ${horizon}-completion save did not reload.`);
      const exportStarted = performance.now();
      const text = createSaveExport(reloaded.data!, SAVE_KEY, '2026-12-03T00:00:00.000Z');
      const exported = parseSaveExport(text, SAVE_KEY);
      const exportImportMs = performance.now() - exportStarted;
      expect(exported.data).toMatchObject(reloaded.data!);
      expect(JSON.parse(storage.getItem(backupStorageKey(SAVE_KEY))!).saveText).toBeTruthy();
      const primaryBytes = new TextEncoder().encode(storage.getItem(SAVE_KEY)!).byteLength;
      const backupBytes = new TextEncoder().encode(storage.getItem(backupStorageKey(SAVE_KEY))!).byteLength;
      const exportBytes = new TextEncoder().encode(text).byteLength;
      measurements.push({ horizon, primaryBytes, backupBytes, exportBytes, firstWriteMs: Number(firstWriteMs.toFixed(3)), backupRotationMs: Number(backupRotationMs.toFixed(3)), loadMs: Number(loadMs.toFixed(3)), exportImportMs: Number(exportImportMs.toFixed(3)), storageWrites: storage.writes });
    }
    console.info(`PHASE7_SYNTHETIC_SAVE_MEASUREMENTS ${JSON.stringify(measurements)}`);
    expect(measurements).toHaveLength(8);
  });
});
