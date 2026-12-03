import { describe, expect, it } from 'vitest';
import {
  choose,
  finishRewardResolution,
  meets,
  newCharacter,
  openRewardResolution,
  placeReward,
  sceneText,
  setCarriedItems,
  setItemCondition,
  startAdventure,
  startRun,
} from './engine';
import { EMPTY_SAVE, loadSave, saveGame } from './storage';
import { SCENARIOS } from './scenarios';
import { THE_LONG_WAY_HOME } from './scenarios/longWayHome';
import { THE_LAST_CLEAN_APRON } from './scenarios/surpriseSocialBatch';
import { SUPPER_AT_THE_INN } from './scenarios/surpriseEverydayBatch';
import { THE_BROKEN_ANTLER as BROKEN_ANTLER } from './scenarios/monsterHuntThird';
import { WEEKLY_NOV29_ADVENTURES } from './scenarios/weeklyNov29Batch';
import { WEEKLY_NOV08_ADVENTURES } from './scenarios/weeklyNov08Batch';
import { AGRICULTURE_RANCH_ANIMAL_WORK_GENRE_BATCH } from './scenarios/agricultureRanchAnimalWorkGenreBatch';
import { NESSA_CONTACT, NESSA_MEAL_FAVOR } from './travelerContinuity';
import type { SaveData, Scenario } from './types';

const millerFence = AGRICULTURE_RANCH_ANIMAL_WORK_GENRE_BATCH.find(({ id }) => id === 'the-last-post-at-miller-fence')!;
const nightMile = WEEKLY_NOV29_ADVENTURES.find(({ id }) => id === 'the-night-mile-past-the-siding')!;
const bellBeforeFlag = WEEKLY_NOV08_ADVENTURES.find(({ id }) => id === 'the-bell-before-the-flag')!;

function fresh(scenario: Scenario, name = 'Phase Five Traveler'): SaveData {
  const character = newCharacter(name);
  return { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, scenario, () => 0) };
}

function act(state: SaveData, scenario: Scenario, choiceId: string): SaveData {
  const current = scenario.scenes[state.run!.sceneId];
  const choice = current.choices.find(({ id }) => id === choiceId);
  expect(choice, `Expected ${scenario.id}.${current.id}.${choiceId}`).toBeDefined();
  expect(meets(choice!.requirements, state), `Expected ${scenario.id}.${current.id}.${choiceId} to be available`).toBe(true);
  return choose(state, scenario, choice!, () => 0);
}

function complete(state: SaveData): SaveData {
  return finishRewardResolution(openRewardResolution(state));
}

function reload(state: SaveData): SaveData {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  saveGame(state, storage);
  return loadSave(storage);
}

function unrelatedBellJourney(state: SaveData): SaveData {
  state = startAdventure(state, bellBeforeFlag, () => 0);
  state = act(state, bellBeforeFlag, 'askRunners');
  state = act(state, bellBeforeFlag, 'goToDecision');
  state = act(state, bellBeforeFlag, 'restart');
  return complete(state);
}

describe('Phase 5 acquisition-to-application chains', () => {
  it('carries legitimately acquired Fencing Pliers through an intervening Adventure and reload to a distinct animal rescue choice', () => {
    let state = fresh(millerFence, 'Wire Traveler');
    for (const id of ['measure', 'joint', 'finish', 'tool']) state = act(state, millerFence, id);
    state = openRewardResolution(state);
    expect(state.run?.rewardPendingItems).toContain('fencingPliers');
    state = finishRewardResolution(placeReward(state, 'fencingPliers', 'carry'));
    expect(state.character?.carriedItems).toContain('fencingPliers');

    state = reload(state);
    state = unrelatedBellJourney(state);
    state = reload(state);
    state = startAdventure(state, BROKEN_ANTLER, () => 0);
    state = act(state, BROKEN_ANTLER, 'inspectLoop');
    state = reload(state);
    const pliers = BROKEN_ANTLER.scenes.elkWire.choices.find(({ id }) => id === 'cutWireWithPliers')!;
    expect(meets(pliers.requirements, state)).toBe(true);
    state = choose(state, BROKEN_ANTLER, pliers, () => 0);

    expect(state.run?.sceneId).toBe('elkFreed');
    expect(state.run?.status).toBe('success');
    expect(state.character?.carriedItems).toContain('fencingPliers');
    expect(pliers.effects?.damageItems).toBeUndefined();
    expect(BROKEN_ANTLER.scenes.elkWire.text).toContain('No one needs to grab the antler itself');
  });

  it('keeps the Fencing Pliers route optional and condition-correct', () => {
    const choice = BROKEN_ANTLER.scenes.elkWire.choices.find(({ id }) => id === 'cutWireWithPliers')!;
    const noTool = fresh(BROKEN_ANTLER);
    expect(meets(choice.requirements, noTool)).toBe(false);
    expect(BROKEN_ANTLER.scenes.elkWire.choices.some(({ id }) => id === 'waitHandler')).toBe(true);

    const equippedCharacter = newCharacter('Condition check');
    setCarriedItems(equippedCharacter, ['fencingPliers']);
    let equipped: SaveData = { ...structuredClone(EMPTY_SAVE), character: equippedCharacter, run: startRun(equippedCharacter, BROKEN_ANTLER, () => 0) };
    expect(meets(choice.requirements, equipped)).toBe(true);
    equipped = setItemCondition(equipped, 'fencingPliers', 'DAMAGED');
    expect(meets(choice.requirements, equipped)).toBe(true);
    equipped = setItemCondition(equipped, 'fencingPliers', 'BROKEN');
    expect(meets(choice.requirements, equipped)).toBe(false);

    const bankedCharacter = newCharacter('Banked tool');
    setCarriedItems(bankedCharacter, []);
    const banked = { ...structuredClone(EMPTY_SAVE), bank: ['fencingPliers'], character: bankedCharacter, run: startRun(bankedCharacter, BROKEN_ANTLER, () => 0) };
    expect(meets(choice.requirements, banked)).toBe(false);
  });

  it('carries an earned Trail Compass through an unrelated Adventure and reload to a useful, non-guaranteeing bearing choice', () => {
    let state = fresh(THE_LONG_WAY_HOME, 'Compass Traveler');
    for (const id of ['askAboutJourney', 'takeHerAtHerWord', 'takeUpperRidge', 'continueFromRidge', 'takeUpperRoadToTown', 'standWithRowan', 'acceptTrailCompass']) {
      state = act(state, THE_LONG_WAY_HOME, id);
    }
    state = openRewardResolution(state);
    expect(state.run?.rewardPendingItems).toContain('trailCompass');
    state = finishRewardResolution(placeReward(state, 'trailCompass', 'carry'));
    expect(state.character?.carriedItems).toContain('trailCompass');

    state = reload(state);
    state = unrelatedBellJourney(state);
    state = reload(state);
    state = startAdventure(state, nightMile, () => 0);
    state = reload(state);
    expect(sceneText(nightMile.scenes.siding, state)).not.toContain('earlier field comparison');
    state = act(state, nightMile, 'useTravelerCompass');
    expect(state.run?.sceneId).toBe('clearGround');
    expect(state.character?.knowledgeKeys).not.toContain('nearby-iron-can-deflect-a-compass');
    state = act(state, nightMile, 'tryRidgeCut');
    state = act(state, nightMile, 'descendToLane');
    expect(state.run?.sceneId).toBe('arrived');
  });

  it('exposes the Trail Compass option only when carried and usable while preserving fresh and Knowledge routes', () => {
    const choice = nightMile.scenes.siding.choices.find(({ id }) => id === 'useTravelerCompass')!;
    const freshTraveler = fresh(nightMile);
    expect(meets(choice.requirements, freshTraveler)).toBe(false);
    expect(meets(nightMile.scenes.siding.choices.find(({ id }) => id === 'askSignalman')?.requirements, freshTraveler)).toBe(true);

    const character = newCharacter('Compass condition');
    setCarriedItems(character, ['trailCompass']);
    let state: SaveData = { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, nightMile, () => 0) };
    expect(meets(choice.requirements, state)).toBe(true);
    state = setItemCondition(state, 'trailCompass', 'DAMAGED');
    expect(meets(choice.requirements, state)).toBe(true);
    state = setItemCondition(state, 'trailCompass', 'BROKEN');
    expect(meets(choice.requirements, state)).toBe(false);
  });

  it('preserves Nessa’s specific meal Favor across unrelated play and reload, consuming it only when requested', () => {
    let state = fresh(THE_LAST_CLEAN_APRON, 'Nessa Traveler');
    state = act(state, THE_LAST_CLEAN_APRON, 'askForDryCloth');
    state = act(state, THE_LAST_CLEAN_APRON, 'cutSack');
    state = act(state, THE_LAST_CLEAN_APRON, 'checkDishwasher');
    expect(state.character?.contacts).toContainEqual(NESSA_CONTACT);
    expect(state.character?.favors).toContainEqual(NESSA_MEAL_FAVOR);
    state = complete(state);
    state = reload(state);
    state = unrelatedBellJourney(state);
    state = reload(state);
    state = startAdventure(state, SUPPER_AT_THE_INN, () => 0);
    state = reload(state);

    expect(sceneText(SUPPER_AT_THE_INN.scenes.kitchen, state)).toContain('recognizes you from the evening the spare apron ran out');
    expect(meets(SUPPER_AT_THE_INN.scenes.kitchen.choices.find(({ id }) => id === 'callOnOldCourtesy')?.requirements, state)).toBe(true);
    state = act(state, SUPPER_AT_THE_INN, 'callOnOldCourtesy');
    expect(state.run?.sceneId).toBe('meal');
    expect(state.character?.favors?.find(({ id }) => id === NESSA_MEAL_FAVOR.id)?.status).toBe('consumed');
    expect(state.character?.contacts).toContainEqual(NESSA_CONTACT);
    expect(SUPPER_AT_THE_INN.scenes.meal.text).toContain('asks no work or debt in return');

    const declined = fresh(THE_LAST_CLEAN_APRON, 'Nessa Declines');
    let earned = act(act(declined, THE_LAST_CLEAN_APRON, 'askForDryCloth'), THE_LAST_CLEAN_APRON, 'cutSack');
    earned = act(earned, THE_LAST_CLEAN_APRON, 'checkDishwasher');
    const supper = startAdventure(complete(earned), SUPPER_AT_THE_INN, () => 0);
    const leave = act(supper, SUPPER_AT_THE_INN, 'declineKitchen');
    expect(leave.character?.favors?.find(({ id }) => id === NESSA_MEAL_FAVOR.id)?.status).toBe('available');
    expect(SUPPER_AT_THE_INN.scenes.kitchen.choices.find(({ id }) => id === 'callOnOldCourtesy')?.effects?.consumeFavors).toEqual([NESSA_MEAL_FAVOR.id]);
  });

  it('preserves the revised Adventures’ stable identities and scene IDs', () => {
    expect(SCENARIOS.find(({ id }) => id === 'the-night-mile-past-the-siding')).toBe(nightMile);
    expect(SCENARIOS.find(({ id }) => id === 'the-broken-antler')).toBe(BROKEN_ANTLER);
    expect(WEEKLY_NOV29_ADVENTURES.find(({ id }) => id === nightMile.id)?.scenes.siding.choices.map(({ id }) => id)).toContain('useTravelerCompass');
    expect(Object.keys(nightMile.scenes)).toEqual(['siding', 'advice', 'clearGround', 'northLane', 'eastSpur', 'ridgeCut', 'arrived', 'late']);
    expect(Object.keys(BROKEN_ANTLER.scenes)).toEqual(['antlerRoad', 'elkSpace', 'elkWire', 'elkCorridor', 'elkFreed', 'elkMoved', 'elkWaited', 'elkKick']);
  });
});
