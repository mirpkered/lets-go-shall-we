import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, sceneText, startRun } from '../engine';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { validateScenarioRegistry } from '../scenarioRegistryValidation';
import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import { EMPTY_SAVE } from '../storage';
import { SCENARIOS } from './index';
import { WEEKLY_NOV29_ADVENTURES } from './weeklyNov29Batch';
import type { SaveData, Scenario } from '../types';

function start(scenario: Scenario, informed = false): SaveData {
  const character = newCharacter('November 29 Batch Tester');
  if (informed) {
    character.knowledge ??= [];
    character.knowledgeKeys ??= [];
    character.knowledge.push(KNOWLEDGE_FACTS.ironCompassBearing.text);
    character.knowledgeKeys.push(KNOWLEDGE_FACTS.ironCompassBearing.id);
  }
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

function exploreEveryRoute(scenario: Scenario, informed = false): void {
  const queue = [start(scenario, informed)];
  const seen = new Set<string>();
  while (queue.length) {
    const state = queue.shift()!;
    const run = state.run!;
    const key = JSON.stringify([run.sceneId, run.flags, run.visitedSceneIds, state.character?.knowledgeKeys]);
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

describe('November 29 weekly backlog batch', () => {
  const scenario = WEEKLY_NOV29_ADVENTURES[0];

  it('registers one distinct, year-round Adventure with no new inventory definitions', () => {
    expect(WEEKLY_NOV29_ADVENTURES).toHaveLength(1);
    expect(new Set(SCENARIOS.map(({ id }) => id)).size).toBe(SCENARIOS.length);
    expect(SCENARIOS).toHaveLength(907);
    expect(scenario.diversity?.availability?.season).toBe('ALL_YEAR');
    expect(scenario.diversity?.depthClass).toBe('ADVENTURE');
  });

  it('keeps fresh and Knowledge-informed routes reachable and actionable', () => {
    expect(findScenarioGraphProblems(scenario)).toEqual([]);
    for (const node of Object.values(scenario.scenes)) {
      if (!node.ending) expect(node.choices.length).toBeGreaterThan(0);
      expect(node.text.length).toBeLessThanOrEqual(400);
      for (const choice of node.choices) expect(choice.label.length).toBeLessThanOrEqual(70);
    }
    exploreEveryRoute(scenario);
    exploreEveryRoute(scenario, true);
    expect(validateScenarioRegistry(SCENARIOS).errors).toEqual([]);
  });

  it('applies the new fact from November 15 without exposing it to an uninformed traveler', () => {
    const uninformed = start(scenario);
    const informed = start(scenario, true);
    const choice = scenario.scenes.siding.choices.find(entry => entry.id === 'useKnownBearing')!;
    expect(meets(choice.requirements, uninformed)).toBe(false);
    expect(meets(choice.requirements, informed)).toBe(true);
    expect(sceneText(scenario.scenes.siding, uninformed)).not.toContain('iron can deflect');
    expect(sceneText(scenario.scenes.siding, informed)).toContain('iron can deflect');
    const moved = act(informed, scenario, 'siding', 'useKnownBearing');
    expect(moved.run?.sceneId).toBe('clearGround');
  });

  it('keeps the compass as evidence, not a guarantee, and reports the route actually chosen', () => {
    const state = act(start(scenario), scenario, 'siding', 'followNeedle');
    expect(state.run?.sceneId).toBe('eastSpur');
    const returned = act(state, scenario, 'eastSpur', 'turnBack');
    expect(returned.run?.sceneId).toBe('advice');
    const arrived = act(returned, scenario, 'advice', 'takeSignedLane');
    expect(arrived.run?.sceneId).toBe('arrived');
    expect(scenario.scenes.arrived.text).toContain('signed lane');
    expect(scenario.scenes.late.text).toContain('choose to wait or continue');
  });
});
