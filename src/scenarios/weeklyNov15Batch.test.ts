import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { validateScenarioRegistry } from '../scenarioRegistryValidation';
import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import { itemsOfClass } from '../items';
import { EMPTY_SAVE } from '../storage';
import { SCENARIOS } from './index';
import { WEEKLY_NOV15_ADVENTURES } from './weeklyNov15Batch';
import type { SaveData, Scenario } from '../types';

function start(scenario: Scenario, carriedItem: string | null = null): SaveData {
  const character = newCharacter('November 15 Batch Tester');
  character.carriedItem = carriedItem;
  const run = startRun(character, scenario, () => 0);
  return { ...structuredClone(EMPTY_SAVE), character, run };
}

function walk(scenario: Scenario, path: [string, string][], carriedItem: string | null = null): SaveData {
  let state = start(scenario, carriedItem);
  for (const [sceneId, choiceId] of path) {
    expect(state.run?.sceneId).toBe(sceneId);
    const choice = scenario.scenes[sceneId].choices.find(entry => entry.id === choiceId)!;
    expect(choice, scenario.id + '.' + sceneId + '.' + choiceId).toBeTruthy();
    expect(meets(choice.requirements, state)).toBe(true);
    state = choose(state, scenario, choice, () => 0);
  }
  return state;
}

function exploreEveryRoute(scenario: Scenario): void {
  const queue = [start(scenario)];
  const seen = new Set<string>();
  while (queue.length) {
    const state = queue.shift()!;
    const run = state.run!;
    const key = JSON.stringify([run.sceneId, run.flags, run.visitedSceneIds, state.character?.knowledgeKeys, state.character?.historyFlags]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (run.status !== 'active') continue;
    const node = scenario.scenes[run.sceneId];
    expect(node, scenario.id + '.' + run.sceneId).toBeTruthy();
    if (node.ending) continue;
    const choices = node.choices.filter(choice => meets(choice.requirements, state));
    expect(choices.length, scenario.id + '.' + node.id + ' leaves an action').toBeGreaterThan(0);
    for (const choice of choices) queue.push(choose(state, scenario, choice, () => 0));
    expect(seen.size).toBeLessThan(1000);
  }
}

describe('November 15 weekly backlog batch', () => {
  const scenario = WEEKLY_NOV15_ADVENTURES[0];

  it('registers one distinct, year-round Adventure without changing Gear inventory', () => {
    expect(WEEKLY_NOV15_ADVENTURES).toHaveLength(1);
    expect(new Set(SCENARIOS.map(({ id }) => id)).size).toBe(SCENARIOS.length);
    expect(SCENARIOS).toHaveLength(907);
    expect(scenario.diversity?.availability?.season).toBe('ALL_YEAR');
    expect(scenario.diversity?.depthClass).toBe('ADVENTURE');
    expect(itemsOfClass('GEAR')).toHaveLength(74);
    expect(Object.keys(KNOWLEDGE_FACTS)).toHaveLength(33);
  });

  it('keeps all fresh-character routes reachable, actionable, and registry-valid', () => {
    expect(findScenarioGraphProblems(scenario)).toEqual([]);
    for (const node of Object.values(scenario.scenes)) {
      if (!node.ending) expect(node.choices.length).toBeGreaterThan(0);
      expect(node.text.length).toBeLessThanOrEqual(400);
      for (const choice of node.choices) expect(choice.label.length).toBeLessThanOrEqual(70);
    }
    exploreEveryRoute(scenario);
    expect(validateScenarioRegistry(SCENARIOS).errors).toEqual([]);
  });

  it('records the compass fact only after a second bearing is actually taken', () => {
    const observed = walk(scenario, [['field', 'checkBearing'], ['bearing', 'checkClearGround'], ['clearGround', 'recordComparison']]);
    expect(observed.character?.knowledgeKeys).toContain(KNOWLEDGE_FACTS.ironCompassBearing.id);
    expect(observed.character?.knowledge).toContain(KNOWLEDGE_FACTS.ironCompassBearing.text);

    const deferred = walk(scenario, [['field', 'askOwners'], ['accounts', 'leaveLineOpen']]);
    expect(deferred.character?.knowledgeKeys).not.toContain(KNOWLEDGE_FACTS.ironCompassBearing.id);
  });


  it('offers the carried Trail Compass as an optional comparison, not a boundary guarantee', () => {
    const choice = scenario.scenes.field.choices.find(entry => entry.id === 'useTrailCompass')!;
    expect(meets(choice.requirements, start(scenario))).toBe(false);
    expect(meets(choice.requirements, start(scenario, 'trailCompass'))).toBe(true);
    const state = walk(scenario, [['field', 'useTrailCompass'], ['ownCompass', 'checkClearGround'], ['clearGround', 'recordComparison']], 'trailCompass');
    expect(state.character?.knowledgeKeys).toContain(KNOWLEDGE_FACTS.ironCompassBearing.id);
    expect(scenario.scenes.ownCompass.text).toContain('not the property boundary');
  });

  it('keeps the decision route-specific and does not claim the disputed boundary is settled', () => {
    const state = walk(scenario, [['field', 'readPlan'], ['evidence', 'checkClearGround'], ['clearGround', 'recordComparison'], ['decision', 'markProvisional']]);
    expect(state.character?.historyFlags).toContain('recorded_provisional_fence_line_after_compass_recheck');
    expect(scenario.scenes.provisional.text).toContain('boundary has been settled');
    expect(scenario.scenes.moved.text).toContain('as you chose');
  });
});
