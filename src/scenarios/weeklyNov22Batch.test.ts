import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { validateScenarioRegistry } from '../scenarioRegistryValidation';
import { EMPTY_SAVE } from '../storage';
import { SCENARIOS } from './index';
import { WEEKLY_NOV22_ADVENTURES } from './weeklyNov22Batch';
import type { SaveData, Scenario } from '../types';

function start(scenario: Scenario): SaveData {
  const character = newCharacter('November 22 Batch Tester');
  const run = startRun(character, scenario, () => 0);
  return { ...structuredClone(EMPTY_SAVE), character, run };
}

function act(state: SaveData, scenario: Scenario, sceneId: string, choiceId: string): SaveData {
  expect(state.run?.sceneId).toBe(sceneId);
  const choice = scenario.scenes[sceneId].choices.find(entry => entry.id === choiceId)!;
  expect(choice, scenario.id + '.' + sceneId + '.' + choiceId).toBeTruthy();
  expect(meets(choice.requirements, state)).toBe(true);
  return choose(state, scenario, choice, () => 0);
}

function exploreEveryRoute(scenario: Scenario): void {
  const queue = [start(scenario)];
  const seen = new Set<string>();
  while (queue.length) {
    const state = queue.shift()!;
    const run = state.run!;
    const key = JSON.stringify([run.sceneId, run.flags, run.visitedSceneIds, state.character?.historyFlags]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (run.status !== 'active') continue;
    const node = scenario.scenes[run.sceneId];
    expect(node, scenario.id + '.' + run.sceneId).toBeTruthy();
    if (node.ending) continue;
    const choices = node.choices.filter(choice => meets(choice.requirements, state));
    expect(choices.length).toBeGreaterThan(0);
    for (const choice of choices) queue.push(choose(state, scenario, choice, () => 0));
    expect(seen.size).toBeLessThan(1000);
  }
}

describe('November 22 weekly backlog batch', () => {
  const scenario = WEEKLY_NOV22_ADVENTURES[0];

  it('registers one distinct, year-round Adventure', () => {
    expect(WEEKLY_NOV22_ADVENTURES).toHaveLength(1);
    expect(new Set(SCENARIOS.map(({ id }) => id)).size).toBe(SCENARIOS.length);
    expect(SCENARIOS).toHaveLength(907);
    expect(scenario.diversity?.availability?.season).toBe('ALL_YEAR');
    expect(scenario.diversity?.depthClass).toBe('ADVENTURE');
  });

  it('keeps every fresh-character route reachable, actionable, and registry-valid', () => {
    expect(findScenarioGraphProblems(scenario)).toEqual([]);
    for (const node of Object.values(scenario.scenes)) {
      if (!node.ending) expect(node.choices.length).toBeGreaterThan(0);
      expect(node.text.length).toBeLessThanOrEqual(400);
      for (const choice of node.choices) expect(choice.label.length).toBeLessThanOrEqual(70);
    }
    exploreEveryRoute(scenario);
    expect(validateScenarioRegistry(SCENARIOS).errors).toEqual([]);
  });

  it('keeps the decision and ending truthful for closure, monitoring, and refusal', () => {
    const closed = act(act(start(scenario), scenario, 'bank', 'decide'), scenario, 'decision', 'closeNow');
    expect(closed.run?.sceneId).toBe('closed');
    expect(closed.character?.historyFlags).toContain('stopped_millrace_flow_after_observing_wet_seam');
    const noticed = act(closed, scenario, 'closed', 'postNotice');
    expect(noticed.character?.historyFlags).toContain('posted_mill_order_delay_for_wall_inspection');
    expect(scenario.scenes.noticePosted.text).toContain('no repair or safe reopening is claimed');

    const watched = act(act(start(scenario), scenario, 'bank', 'decide'), scenario, 'decision', 'reduceFlow');
    const held = act(watched, scenario, 'monitoring', 'holdLowUntilNoon');
    expect(held.character?.historyFlags).toContain('kept_reduced_millrace_flow_until_noon_inspection');
    expect(scenario.scenes.heldLowUntilNoon.text).toContain('wall has not been certified or repaired');

    const deferred = act(act(start(scenario), scenario, 'bank', 'decide'), scenario, 'decision', 'leaveToTavia');
    expect(deferred.run?.sceneId).toBe('deferred');
    expect(deferred.character?.historyFlags).not.toContain('stopped_millrace_flow_after_observing_wet_seam');
  });
});
