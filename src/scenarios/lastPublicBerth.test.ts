import { expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { validateScenarioMetadata } from '../scenarioDiversity';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { EMPTY_SAVE } from '../storage';
import type { SaveData } from '../types';
import { SCENARIOS } from './index';
import { LAST_PUBLIC_BERTH as berth } from './lastPublicBerth';

it('registers a single year-round encounter with a connected graph', () => {
  expect(SCENARIOS.filter(s => s.id === 'the-last-public-berth')).toEqual([berth]);
  expect(berth.diversity?.availability).toEqual({ season: 'ALL_YEAR', weightBoost: 1 });
  expect(validateScenarioMetadata([berth])).toEqual([]);
  expect(findScenarioGraphProblems(berth)).toEqual([]);
});

for (const opening of [['askPassenger', 'checkTurns'], ['askNell', 'askDuration', 'checkBoard']]) {
  it.each([
    { decisions: ['offerSteps', 'confirm'], ending: 'landed', detail: 'ferry backs clear' },
    { decisions: ['offerNight'], ending: 'outside', detail: 'replaces only your name' },
    { decisions: ['keepTurn'], ending: 'south', detail: 'lacing her boots again' },
    { decisions: ['offerSteps', 'decline'], ending: 'south', detail: 'leaves both names' },
  ])(opening[0] + ' resolves $decisions as $ending without a payout', ({ decisions, ending, detail }) => {
    const character = newCharacter('Ada');
    let state: SaveData = { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, berth, () => 0) };
    for (const id of [...opening, ...decisions]) {
      const scene = berth.scenes[state.run!.sceneId];
      const action = scene.choices.find(c => c.id === id)!;
      expect(meets(action.requirements, state)).toBe(true);
      if (id === 'confirm') expect(scene.text).toContain('skipper agrees');
      state = choose(state, berth, action, () => 0);
    }
    expect(state.run).toMatchObject({ sceneId: ending, status: 'success', flags: [], acquiredThisRun: [] });
    expect(berth.scenes[ending].text).toContain(detail);
    expect(state.character?.money).toBe(character.money);
    expect(state.character?.adventuresCompleted).toBe(1);
  });
}
