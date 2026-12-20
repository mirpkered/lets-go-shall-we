import { expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { validateScenarioMetadata } from '../scenarioDiversity';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { eligibleScenarios } from '../scenarioSelection';
import { EMPTY_SAVE } from '../storage';
import type { SaveData } from '../types';
import { SCENARIOS } from './index';
import { SLOWEST_CART_WINS as race } from './slowestCartWins';

it('registers one connected race with ordinary year-round eligibility', () => {
  expect(SCENARIOS.filter(s => s.id === 'the-slowest-cart-wins')).toEqual([race]);
  expect(validateScenarioMetadata([race])).toEqual([]);
  expect(findScenarioGraphProblems(race)).toEqual([]);
  expect(race.diversity?.availability).toEqual({ season: 'ALL_YEAR', weightBoost: 1 });
  for (let month = 1; month <= 12; month++) {
    expect(eligibleScenarios(SCENARIOS, [], month)).toContain(race);
  }
});

function play(actions: string[], ending: string) {
  const character = newCharacter('Pat');
  let state: SaveData = { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, race, () => 0) };
  for (const id of actions) {
    const scene = race.scenes[state.run!.sceneId];
    expect(state.run?.status).toBe('active');
    const action = scene.choices.find(choice => choice.id === id)!;
    expect(meets(action.requirements, state)).toBe(true);
    expect(action.effects).toBeUndefined();
    state = choose(state, race, action, () => 0);
  }
  expect(state.run).toMatchObject({ sceneId: ending, status: 'success', acquiredThisRun: [], flags: [] });
  expect(state.character).toMatchObject({
    money: character.money, historyFlags: [], knowledge: [], carriedItems: [],
    adventuresCompleted: ending === 'rail' ? 0 : 1, quickExitCreditRemainder: ending === 'rail' ? 1 : 0,
  });
  return state.run!.visitedSceneIds;
}

it('explains the stakes before commitment and gives a refusal only quick-exit credit', () => {
  expect(race.scenes.lanes.text).toContain('Stop, roll backward or block');
  expect(race.scenes.lanes.text).toContain('No wager, no prize');
  play(['decline'], 'rail');
});

for (const prep of ['study', 'watch', 'practice']) {
  it.each([
    { moves: ['tiptoe', 'lengthen', 'ease'], ending: 'last' },
    { moves: ['tiptoe', 'lengthen', 'coast'], ending: 'first' },
    { moves: ['tiptoe', 'rush', 'shuffle'], ending: 'last' },
    { moves: ['tiptoe', 'rush', 'steady'], ending: 'first' },
    { moves: ['stride', 'shuffle'], ending: 'last' },
    { moves: ['stride', 'steady'], ending: 'first' },
    { moves: ['tiptoe', 'risk', 'parade'], ending: 'encore' },
    { moves: ['tiptoe', 'risk', 'bow'], ending: 'bowed' },
  ])(prep + ' then $moves leads to $ending', ({ moves, ending }) => {
    const visited = play([prep, ...moves], ending);
    expect(visited?.includes('still')).toBe(moves.includes('risk'));
    expect(visited?.includes('rise')).toBe(moves.includes('tiptoe'));
    expect(visited?.includes('crown')).toBe(moves.includes('lengthen'));
    expect(race.scenes[ending].text).toContain({
      last: 'You win!', first: 'half a wheel ahead', encore: 'stop still counts', bowed: 'never reach the chalk',
    }[ending]);
  });
}
