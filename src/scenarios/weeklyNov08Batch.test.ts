import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, startRun } from '../engine';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { validateScenarioRegistry } from '../scenarioRegistryValidation';
import { EMPTY_SAVE } from '../storage';
import { SCENARIOS } from './index';
import { WEEKLY_NOV08_ADVENTURES } from './weeklyNov08Batch';
import type { SaveData, Scenario } from '../types';

function start(scenario: Scenario): SaveData {
  const character = newCharacter('November 8 Batch Tester');
  const run = startRun(character, scenario, () => 0);
  return { ...structuredClone(EMPTY_SAVE), character, run };
}

function exploreEveryRoute(scenario: Scenario): void {
  const queue = [start(scenario)];
  const seen = new Set<string>();
  while (queue.length) {
    const state = queue.shift()!;
    const run = state.run!;
    const key = JSON.stringify([run.sceneId, run.flags, run.visitedSceneIds, state.character?.money, state.character?.historyFlags]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (run.status !== 'active') continue;
    const node = scenario.scenes[run.sceneId];
    expect(node, `${scenario.id}.${run.sceneId}`).toBeTruthy();
    if (node.ending) continue;
    const available = node.choices.filter(choice => meets(choice.requirements, state));
    expect(available.length, `${scenario.id}.${node.id} leaves an action`).toBeGreaterThan(0);
    expect(available.length, `${scenario.id}.${node.id} fits the screen`).toBeLessThanOrEqual(4);
    for (const choice of available) {
      const next = choose(state, scenario, choice, () => 0);
      expect(next.run?.sceneId === run.sceneId && next.run?.status === 'active').toBe(false);
      expect(new Set(next.run?.visitedSceneIds).size).toBe(next.run?.visitedSceneIds?.length);
      queue.push(next);
    }
    expect(seen.size).toBeLessThan(1000);
  }
}

const byId = (id: string) => WEEKLY_NOV08_ADVENTURES.find(scenario => scenario.id === id)!;

describe('November 8 weekly backlog batch', () => {
  it('adds three distinct, explicitly classified Adventures without changing catalog IDs', () => {
    expect(WEEKLY_NOV08_ADVENTURES).toHaveLength(3);
    expect(new Set(WEEKLY_NOV08_ADVENTURES.map(({ id }) => id)).size).toBe(3);
    expect(new Set(WEEKLY_NOV08_ADVENTURES.map(({ title }) => title)).size).toBe(3);
    expect(WEEKLY_NOV08_ADVENTURES.every(({ diversity }) => diversity?.availability?.season === 'ALL_YEAR' && diversity.depthClass === 'ADVENTURE')).toBe(true);
    expect(new Set(SCENARIOS.map(({ id }) => id)).size).toBe(SCENARIOS.length);
    expect(SCENARIOS).toHaveLength(907);
  });

  it('keeps every fresh-character route reachable, actionable, concise, and QA-launchable', () => {
    for (const scenario of WEEKLY_NOV08_ADVENTURES) {
      expect(findScenarioGraphProblems(scenario), scenario.title).toEqual([]);
      for (const node of Object.values(scenario.scenes)) {
        if (!node.ending) expect(node.choices.length, `${scenario.id}.${node.id}`).toBeGreaterThan(0);
        expect(node.text.length, `${scenario.id}.${node.id} text`).toBeLessThanOrEqual(400);
        for (const choice of node.choices) expect(choice.label.length, `${scenario.id}.${node.id}.${choice.id}`).toBeLessThanOrEqual(70);
      }
      exploreEveryRoute(scenario);
    }
    const report = validateScenarioRegistry(SCENARIOS);
    expect(report.errors).toEqual([]);
  });

  it('preserves the difference between a counted vote and applause or an open proposal', () => {
    const scenario = byId('applause-is-not-a-vote');
    let state = start(scenario);
    state = choose(state, scenario, scenario.scenes.green.choices[0], () => 0);
    state = choose(state, scenario, scenario.scenes.procedure.choices[0], () => 0);
    state = choose(state, scenario, scenario.scenes.decision.choices[0], () => 0);
    expect(state.run?.sceneId).toBe('vote');
    const [record, decline] = scenario.scenes.vote.choices;
    const recorded = choose(state, scenario, record, () => 0);
    const open = choose(state, scenario, decline, () => 0);
    expect(recorded.character?.historyFlags).toContain('recorded_counted_noticeboard_site_vote');
    expect(open.character?.historyFlags).not.toContain('recorded_counted_noticeboard_site_vote');
  });

  it('keeps the understudy’s own ending distinct from the written page', () => {
    const scenario = byId('the-line-left-for-the-understudy');
    let state = start(scenario);
    state = choose(state, scenario, scenario.scenes.stage.choices[0], () => 0);
    state = choose(state, scenario, scenario.scenes.lead.choices[0], () => 0);
    state = choose(state, scenario, scenario.scenes.plan.choices[0], () => 0);
    state = choose(state, scenario, scenario.scenes.reading.choices[0], () => 0);
    expect(state.run?.sceneId).toBe('newEnding');
    expect(scenario.scenes.newEnding.text).toContain('in her own words');
    expect(scenario.scenes.newEnding.text).toContain('credit the adaptation');
    expect(scenario.scenes.newEnding.text).not.toContain('Elias’s unfinished lines');
  });
});
