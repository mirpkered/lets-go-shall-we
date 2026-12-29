import { expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { analyzeScenarioLibrary, validateScenarioMetadata } from '../scenarioDiversity';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { eligibleScenarios } from '../scenarioSelection';
import { EMPTY_SAVE } from '../storage';
import type { SaveData } from '../types';
import { SCENARIOS } from './index';
import { WEEKLY_PILOT_ADVENTURES as pilot } from './weeklyPilotBatch';

it('registers each pilot once and retains year-round selection', () => {
  expect(validateScenarioMetadata(pilot)).toEqual([]);
  for (const scenario of pilot) {
    expect(SCENARIOS.filter(s => s.id === scenario.id)).toEqual([scenario]);
    expect(findScenarioGraphProblems(scenario)).toEqual([]);
    for (let month = 1; month <= 12; month++) {
      expect(eligibleScenarios(SCENARIOS, [], month)).toContain(scenario);
    }
  }
  expect(analyzeScenarioLibrary(pilot).similarityWarnings).toEqual([]);
});

it('keeps all fresh routes actionable and pays only for a posted notice', () => {
  for (const scenario of pilot) {
    const character = newCharacter('Pilot QA');
    const endings = new Set<string>();
    function walk(save: SaveData, visited: string[]) {
      const scene = scenario.scenes[save.run!.sceneId];
      expect(visited).not.toContain(scene.id);
      if (scene.ending) {
        endings.add(scene.id);
        const paid = (scenario.id === 'the-proof-before-the-rain' && ['full', 'small'].includes(scene.id)) ? 1 : 0;
        expect(save.character?.money).toBe(character.money + paid);
        expect(save.character?.adventuresCompleted).toBe(scene.id === 'deferred' ? 0 : 1);
        return;
      }
      const legal = scene.choices.filter(c => meets(c.requirements, save));
      expect(legal.length).toBeGreaterThan(0);
      for (const action of legal) walk(choose(save, scenario, action, () => 0), [...visited, scene.id]);
    }
    walk({ ...structuredClone(EMPTY_SAVE), character, run: startRun(character, scenario, () => 0) }, []);
    expect(endings).toEqual(new Set(Object.values(scenario.scenes).filter(scene => scene.ending && !['sample', 'sorted'].includes(scene.id)).map(scene => scene.id)));
  }
});

it('requires learned Knowledge and a carried, usable Hook for their optional paths', () => {
  const [ , dye, slat ] = pilot;
  const character = newCharacter('Continuity QA');
  const knowledge = dye.scenes.bank.choices.find(c => c.id === 'trace')!;
  const hook = slat.scenes.landing.choices.find(c => c.id === 'hook')!;
  const plain = { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, dye, () => 0) };
  expect(meets(knowledge.requirements, plain)).toBe(false);
  expect(meets(knowledge.requirements, { ...plain, character: { ...character, knowledgeKeys: ['trace-water-path-before-sealing-wall'] } })).toBe(true);
  expect(meets(hook.requirements, plain)).toBe(false);
  const equipped = { ...character, carriedItem: 'drainageHook', carriedItems: ['drainageHook'] };
  const hookRun = startRun(equipped, slat, () => 0);
  expect(meets(hook.requirements, { ...plain, bank: ['drainageHook'] })).toBe(false);
  expect(meets(hook.requirements, { ...plain, character: equipped, run: hookRun })).toBe(true);
  expect(meets(hook.requirements, { ...plain, character: equipped, run: hookRun, itemStates: { drainageHook: { condition: 'BROKEN', upgrades: [], provenance: [] } } })).toBe(false);
  const known = { ...character, knowledgeKeys: ['trace-water-path-before-sealing-wall'] };
  let dyeSave = { ...plain, character: known };
  dyeSave = choose(dyeSave, dye, knowledge, () => 0) as typeof dyeSave;
  expect(dyeSave.run?.sceneId).toBe('trace');
  dyeSave = choose(dyeSave, dye, dye.scenes.trace.choices[0], () => 0) as typeof dyeSave;
  expect(dyeSave.run?.sceneId).toBe('basin');
  const sampled = choose(dyeSave, dye, dye.scenes.basin.choices[0], () => 0);
  expect(sampled.run?.sceneId).toBe('sample');
  expect(sampled.character?.knowledgeKeys).toEqual(known.knowledgeKeys);
  const reached = choose({ ...plain, character: equipped, run: hookRun }, slat, hook, () => 0);
  const sorted = choose(reached, slat, slat.scenes.hook.choices[0], () => 0);
  expect(sorted.run?.sceneId).toBe('sorted');
  expect(sorted.character?.carriedItems).toContain('drainageHook');
});
