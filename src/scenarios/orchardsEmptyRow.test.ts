import { expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { validateScenarioMetadata } from '../scenarioDiversity';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { eligibleScenarios } from '../scenarioSelection';
import { EMPTY_SAVE } from '../storage';
import type { SaveData } from '../types';
import { SCENARIOS } from './index';
import { ORCHARDS_EMPTY_ROW as orchard } from './orchardsEmptyRow';

it('registers one spring exchange and offers it only from March through May', () => {
  expect(SCENARIOS.filter(s => s.id === 'the-orchards-empty-row')).toEqual([orchard]);
  expect(validateScenarioMetadata([orchard])).toEqual([]);
  expect(findScenarioGraphProblems(orchard)).toEqual([]);
  for (let month = 1; month <= 12; month++) {
    expect(eligibleScenarios(SCENARIOS, [], month).includes(orchard)).toBe(month >= 3 && month <= 5);
  }
});

it('keeps every fresh route actionable and respects refusals, compatibility and care', () => {
  const character = newCharacter('Lou');
  const endings = new Set<string>();
  const visited = new Set<string>();
  function walk(state: SaveData, path: string[]) {
    const run = state.run!;
    const scene = orchard.scenes[run.sceneId];
    expect(path).not.toContain(scene.id);
    visited.add(scene.id);
    if (scene.ending) {
      endings.add(scene.id);
      expect(run).toMatchObject({ status: 'success', flags: [], acquiredThisRun: [] });
      expect(state.character?.money).toBe(character.money);
      expect(state.character?.adventuresCompleted).toBe(1);
      if (scene.id === 'distributed') {
        expect(path.slice(-2)).toEqual(['plots', 'offers']);
        expect(scene.text).toContain('Sol plants one Lacecap');
        expect(scene.text).toContain('Em plants another');
        expect(scene.text).toContain('six grafted Reds');
      } else if (scene.id === 'shared') {
        expect(['row', 'reconsider']).toContain(path.at(-1));
        expect(scene.text).toContain('three double-marked stocks');
        expect(scene.text).toContain('Kit signs three labels');
      } else {
        expect(scene.text).toContain('sixth Red');
        expect(scene.text).toContain('old tree still stands alone');
      }
      expect(scene.text).not.toMatch(/Fen|Bea/);
      return;
    }
    expect(scene.choices.length).toBeGreaterThan(0);
    for (const action of scene.choices) {
      expect(meets(action.requirements, state)).toBe(true);
      expect(action.effects).toBeUndefined();
      walk(choose(state, orchard, action, () => 0), [...path, scene.id]);
    }
  }
  walk({ ...structuredClone(EMPTY_SAVE), character, run: startRun(character, orchard, () => 0) }, []);
  expect(visited).toEqual(new Set(Object.keys(orchard.scenes)));
  expect(endings).toEqual(new Set(['reds', 'shared', 'distributed']));
  expect(orchard.scenes.plots.text).toContain('I can’t spare it');
  expect(orchard.scenes.plots.text).toContain('won’t take Lacecap');
  expect(orchard.scenes.offers.text).toContain('Both offer to tend');
});
