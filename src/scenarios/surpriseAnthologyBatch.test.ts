import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, sceneText, startRun } from '../engine';
import { auditContentQuality } from '../contentQuality';
import { analyzeScenarioLibrary, validateScenarioMetadata } from '../scenarioDiversity';
import { findScenarioGraphProblems } from '../scenarioGraph';
import { scenarioRiskTier } from '../riskClassification';
import { simulateScenarioSelection } from '../scenarioSelection';
import { filterQaScenarios, renderQaPanel } from '../qaPanel';
import { ITEMS } from '../items';
import { EMPTY_SAVE, loadSave, saveGame } from '../storage';
import { LOTTE_PIE_CONTACT, NESSA_CONTACT, NESSA_MEAL_FAVOR, OUTCOME_HISTORY_FLAGS } from '../travelerContinuity';
import type { SaveData, Scenario } from '../types';
import { SCENARIOS } from './index';
import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import { COMPETITION_SURPRISE_ADVENTURES } from './surpriseCompetitionBatch';
import { EVERYDAY_SURPRISE_ADVENTURES } from './surpriseEverydayBatch';
import { SOCIAL_SURPRISE_ADVENTURES } from './surpriseSocialBatch';

const ANTHOLOGY = [...SOCIAL_SURPRISE_ADVENTURES, ...COMPETITION_SURPRISE_ADVENTURES, ...EVERYDAY_SURPRISE_ADVENTURES];

function start(scenario: Scenario, historyFlags: string[] = [], money = 2): SaveData {
  const character = newCharacter('Anthology Tester');
  character.historyFlags = [...historyFlags];
  character.money = money;
  return { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, scenario, () => 0) };
}

function act(state: SaveData, scenario: Scenario, sceneId: string, choiceId: string, roll?: number): SaveData {
  expect(state.run?.sceneId).toBe(sceneId);
  const choice = scenario.scenes[sceneId].choices.find((entry) => entry.id === choiceId);
  expect(choice, `${scenario.title}.${sceneId}.${choiceId}`).toBeTruthy();
  expect(meets(choice!.requirements, state), `${scenario.title}.${sceneId}.${choiceId} requirements`).toBe(true);
  return choose(state, scenario, choice!, () => roll ?? 0);
}

function explore(scenario: Scenario): number {
  const queue = [start(scenario)];
  const seen = new Set<string>();
  while (queue.length) {
    const state = queue.shift()!;
    const run = state.run!;
    const key = JSON.stringify([run.sceneId, run.status, run.health, run.inventory, run.flags, run.visitedSceneIds, run.elapsedMinutes, state.character?.money, state.character?.historyFlags, state.character?.knowledge, state.character?.lore]);
    if (seen.has(key)) continue;
    seen.add(key);
    expect(new Set(run.visitedSceneIds).size, `${scenario.title} has no scene revisit`).toBe(run.visitedSceneIds?.length);
    if (run.status !== 'active') continue;
    const current = scenario.scenes[run.sceneId];
    expect(current, `${scenario.title}.${run.sceneId} exists`).toBeTruthy();
    expect(current.ending, `${scenario.title}.${current.id} active scene is not terminal`).toBeFalsy();
    const choices = current.choices.filter((choice) => meets(choice.requirements, state));
    expect(choices.length, `${scenario.title}.${current.id} has a valid action`).toBeGreaterThan(0);
    expect(choices.length, `${scenario.title}.${current.id} fits the 2x2 grid`).toBeLessThanOrEqual(4);
    for (const choice of choices) for (const roll of choice.chance ? [0, 0.999999] : [0]) {
      const next = choose(state, scenario, choice, () => roll);
      expect(next.run?.sceneId === run.sceneId && next.run?.status === 'active').toBe(false);
      queue.push(next);
    }
    expect(seen.size).toBeLessThan(3000);
  }
  return seen.size;
}

describe('surprise anthology and library gap-fill', () => {
  it('persists five directly learned anthology facts independently of later sharing choices', () => {
    const dates = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'two-dates-on-one-photograph')!;
    const datesFact = 'A portrait had two sittings; the first showed four family members, the second three.';
    let sleeves = act(start(dates), dates, 'studio', 'checkNegativeSleeve');
    expect(sleeves.character?.knowledge).toContain(datesFact);
    sleeves = act(sleeves, dates, 'sleeve', 'leaveSleevesPrivate');
    expect(sleeves.character?.knowledge).toContain(datesFact);
    const datesWithoutSleeves = act(start(dates), dates, 'studio', 'deliverPortrait');
    expect(datesWithoutSleeves.character?.knowledge).not.toContain(datesFact);

    const clock = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-clock-that-kept-local-time')!;
    const clockFact = 'This railway timetable uses standard line time, while the small station clock keeps local time.';
    let note = act(start(clock), clock, 'platform', 'askForTimetableNote');
    expect(note.run?.sceneId).toBe('timetable');
    expect(note.character?.knowledge).toContain(clockFact);
    const askMaster = act(note, clock, 'timetable', 'askMasterToConfirm');
    expect(askMaster.character?.knowledge).toContain(clockFact);
    let passengerNote = act(start(clock), clock, 'platform', 'askWaitingPassengers');
    passengerNote = act(passengerNote, clock, 'passengers', 'lookForPrintedNote');
    expect(passengerNote.character?.knowledge).toContain(clockFact);
    const clockWithoutNote = act(start(clock), clock, 'platform', 'followStationClock');
    expect(clockWithoutNote.character?.knowledge).not.toContain(clockFact);

    const play = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-play-with-an-unwritten-ending')!;
    const audienceFact = 'A theater audience read the missing ending as a choice about work and family, not escape.';
    const heardAudience = act(start(play), play, 'curtain', 'askAudience');
    expect(heardAudience.character?.knowledge).toContain(audienceFact);
    const privateReading = act(heardAudience, play, 'audience', 'keepInterpretationPrivate');
    expect(privateReading.character?.knowledge).toContain(audienceFact);
    const noAudience = act(start(play), play, 'curtain', 'askActors');
    expect(noAudience.character?.knowledge).not.toContain(audienceFact);

    const invitation = SOCIAL_SURPRISE_ADVENTURES.find(({ id }) => id === 'an-invitation-for-someone-else')!;
    const invitationFact = 'The farmhouse invitation was meant for a brother who may return only by choice.';
    let intention = act(start(invitation), invitation, 'doorstep', 'askAboutGuest');
    intention = act(intention, invitation, 'letter', 'askWhatSheWants');
    expect(intention.character?.knowledge).toContain(invitationFact);
    const declineMessage = act(intention, invitation, 'choice', 'declineMessage');
    expect(declineMessage.character?.knowledge).toContain(invitationFact);
    const noIntention = act(start(invitation), invitation, 'doorstep', 'askAboutGuest');
    expect(act(noIntention, invitation, 'letter', 'leaveLetterAlone').character?.knowledge).not.toContain(invitationFact);

    const place = SOCIAL_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-empty-place-setting')!;
    const accountFact = 'The harvest quarrel concerned who was expected to stay late, not how much work was done.';
    let cousin = act(start(place), place, 'supper', 'askAboutPlate');
    cousin = act(cousin, place, 'account', 'listenToCousin');
    expect(cousin.character?.knowledge).toContain(accountFact);
    const privateAccount = act(cousin, place, 'cousin', 'keepOutOfIt');
    expect(privateAccount.character?.knowledge).toContain(accountFact);
    const noCousin = act(start(place), place, 'supper', 'sayNothing');
    expect(noCousin.character?.knowledge).not.toContain(accountFact);

    const saved: Record<string, string> = {};
    saveGame(privateAccount, { setItem: (key, value) => { saved[key] = value; } });
    expect(loadSave({ getItem: (key) => saved[key] ?? null }).character?.knowledge).toContain(accountFact);
  });

  it('follows through on the supper-then-explain choice without changing other supper routes', () => {
    const invitation = SOCIAL_SURPRISE_ADVENTURES.find(({ id }) => id === 'an-invitation-for-someone-else')!;
    let promisedFollowThrough = start(invitation);
    promisedFollowThrough = act(promisedFollowThrough, invitation, 'doorstep', 'acceptMeal');
    expect(promisedFollowThrough.run?.sceneId).toBe('meal');
    expect(promisedFollowThrough.run?.flags).toContain('acceptedMealBeforeExplaining');
    expect(sceneText(invitation.scenes.meal, promisedFollowThrough)).toMatch(/when it is over, you explain that you arrived by chance/i);

    let privacyRoute = start(invitation);
    privacyRoute = act(privacyRoute, invitation, 'doorstep', 'askAboutGuest');
    privacyRoute = act(privacyRoute, invitation, 'letter', 'leaveLetterAlone');
    expect(privacyRoute.run?.flags).not.toContain('acceptedMealBeforeExplaining');
    expect(sceneText(invitation.scenes.meal, privacyRoute)).not.toMatch(/when it is over, you explain/i);

    let alreadyExplained = start(invitation);
    alreadyExplained = act(alreadyExplained, invitation, 'doorstep', 'explainMistake');
    alreadyExplained = act(alreadyExplained, invitation, 'explanation', 'stayAsTraveler');
    expect(sceneText(invitation.scenes.meal, alreadyExplained)).not.toMatch(/when it is over, you explain/i);
  });
  it('adds 38 distinct all-year adventures without changing existing stable IDs', () => {
    expect(ANTHOLOGY).toHaveLength(38);
    expect(new Set(ANTHOLOGY.map(({ id }) => id)).size).toBe(38);
    expect(ANTHOLOGY.every((scenario) => SCENARIOS.includes(scenario))).toBe(true);
    expect(ANTHOLOGY.every(({ diversity }) => diversity?.availability?.season === 'ALL_YEAR')).toBe(true);
    expect(validateScenarioMetadata(ANTHOLOGY)).toEqual([]);
    expect(ANTHOLOGY.filter(({ diversity }) => diversity?.activities?.includes('competition/game')).length).toBeGreaterThanOrEqual(5);
    expect(ANTHOLOGY.filter(({ diversity }) => diversity?.activities?.includes('communication/witness')).length).toBeGreaterThanOrEqual(5);
    expect(SCENARIOS.slice(370, 408).map(({ id }) => id)).toEqual(ANTHOLOGY.map(({ id }) => id));
    const qaMarkup = renderQaPanel(true, structuredClone(EMPTY_SAVE), SCENARIOS, ITEMS);
    expect(qaMarkup).toContain('data-qa-scenario-search');
    for (const scenario of ANTHOLOGY) expect(filterQaScenarios(SCENARIOS, scenario.id).map(({ id }) => id)).toContain(scenario.id);
  });

  it('uses individually authored forward-only graphs with no active dead ends, unresolved labels, or oversized choice screens', () => {
    const shapes = new Set<string>();
    for (const scenario of ANTHOLOGY) {
      expect(findScenarioGraphProblems(scenario), scenario.title).toEqual([]);
      shapes.add(Object.values(scenario.scenes).map(({ choices }) => choices.length).join('-'));
      for (const current of Object.values(scenario.scenes)) {
        expect(current.text.length, `${scenario.title}.${current.id} copy`).toBeLessThanOrEqual(400);
        expect(current.text).not.toMatch(/\{\{[^}]+\}\}/);
        expect(current.choices.length).toBeLessThanOrEqual(4);
        for (const choice of current.choices) expect(choice.label.length, `${scenario.title}.${current.id}.${choice.id}`).toBeLessThanOrEqual(70);
      }
      expect(explore(scenario), `${scenario.title} explores authored states`).toBeGreaterThan(1);
    }
    expect(shapes.size).toBeGreaterThanOrEqual(16);
  });

  it('gives games and demonstrations more than a single entry choice and a terminal result', () => {
    for (const scenario of COMPETITION_SURPRISE_ADVENTURES) {
      const activeScenes = Object.values(scenario.scenes).filter(({ ending }) => !ending);
      expect(activeScenes.length, scenario.title).toBeGreaterThanOrEqual(3);
      expect(Object.values(scenario.scenes).some(({ choices }) => choices.some(({ next }) => next && !scenario.scenes[next].ending)), scenario.title).toBe(true);
    }
    const audit = analyzeScenarioLibrary(COMPETITION_SURPRISE_ADVENTURES);
    expect(audit.structuralWarnings.length).toBeLessThan(20);
  });

  it('keeps The Pie with No Recipe centered on a clear, informed contest judgment', () => {
    const pie = COMPETITION_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-pie-with-no-recipe')!;
    expect(pie.id).toBe('the-pie-with-no-recipe');
    expect(pie.diversity?.playerRoles).toContain('judge');
    expect(pie.scenes.tasting.text).toMatch(/keeper asks you to judge taste, texture, and execution—not recipe ownership/i);

    const tastingNotes = pie.scenes.flavor.text;
    for (const detail of ['Hester’s plum-and-pepper pie', 'Lotte’s apple pie', 'Vale’s pear tart']) {
      expect(tastingNotes).toContain(detail);
    }
    expect(pie.scenes.accounts.text).toMatch(/keeper offers slices by card/i);
    expect(pie.scenes.accounts.text).toMatch(/ribbon goes to the entry you judge best/i);
    expect(pie.scenes.accounts.textVariants?.[0].requirements).toEqual({ flags: ['pie_entries_tasted'] });
    expect(pie.scenes.rule.text).toMatch(/prize is for the pie, not ownership/i);

    const award = pie.scenes.award;
    expect(award.choices.map(({ label }) => label)).toEqual([
      'Award Hester’s plum-and-pepper pie',
      'Award Lotte’s apple pie',
      'Award Vale’s pear tart',
      'Ask for a shared ribbon',
    ]);
    expect(award.choices.map(({ next }) => next)).toEqual(['winner', 'winnerApple', 'winnerPear', 'shared']);

    const fresh = start(pie);
    const alreadyTasted = act(fresh, pie, 'tasting', 'tasteBeforeNames');
    expect(meets(pie.scenes.accounts.textVariants![0].requirements, fresh)).toBe(false);
    expect(meets(pie.scenes.accounts.textVariants![0].requirements, alreadyTasted)).toBe(true);
    for (const [choiceId, endingId] of [
      ['awardPlum', 'winner'],
      ['awardApple', 'winnerApple'],
      ['awardPear', 'winnerPear'],
      ['splitRibbon', 'shared'],
    ] as const) {
      let result = act(start(pie), pie, 'tasting', 'tasteBeforeNames');
      result = act(result, pie, 'flavor', 'judgeTasteOnly');
      result = act(result, pie, 'award', choiceId);
      expect(result.run?.sceneId).toBe(endingId);
      expect(result.run?.status).toBe('success');
      expect(result.character?.knowledge).toEqual([]);
      expect(result.character?.knowledgeKeys).toEqual([]);
      expect(result.character?.lore).toEqual([]);
      expect(result.character?.historyFlags).toEqual(choiceId === 'awardPlum' ? [OUTCOME_HISTORY_FLAGS.awardedHestersPie] : []);
      expect(result.character?.contacts?.some(({ id }) => id === LOTTE_PIE_CONTACT.id)).toBe(choiceId === 'awardPlum');
    }
    for (const current of Object.values(pie.scenes)) for (const choice of current.choices) {
      expect(choice.effects?.knowledge).toBeUndefined();
      expect(choice.effects?.lore).toBeUndefined();
      if (current.id === 'award' && choice.id === 'awardPlum') {
        expect(choice.effects?.historyFlags).toEqual([OUTCOME_HISTORY_FLAGS.awardedHestersPie]);
        expect(choice.effects?.gainContacts).toEqual([LOTTE_PIE_CONTACT]);
      } else {
        expect(choice.effects?.historyFlags).toBeUndefined();
      }
    }
    const recipeFirst = act(act(start(pie), pie, 'tasting', 'askAboutRecipe'), pie, 'accounts', 'separateRecipeAndPrize');
    expect(recipeFirst.run?.sceneId).toBe('award');
    const keeperRoute = act(act(act(start(pie), pie, 'tasting', 'askAboutRecipe'), pie, 'accounts', 'askFairKeeper'), pie, 'rule', 'acceptRule');
    expect(keeperRoute.run?.sceneId).toBe('award');
    expect(pie.scenes.winner.text).toMatch(/Hester accepts the ribbon/i);
    expect(pie.scenes.winnerApple.text).toMatch(/Lotte accepts the ribbon/i);
    expect(pie.scenes.winnerPear.text).toMatch(/Vale accepts the ribbon/i);
    expect(pie.scenes.shared.text).toMatch(/share the ribbon/i);
  });

  it('uses current-run history, knowledge, and carried gear only when the related experience exists', () => {
    const supper = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'supper-at-the-inn')!;
    const fresh = start(supper);
    expect(supper.scenes.kitchen.choices.find(({ id }) => id === 'callOnOldCourtesy')?.requirements).toEqual({ contacts: [NESSA_CONTACT.id], favors: [NESSA_MEAL_FAVOR.id] });
    expect(meets(supper.scenes.kitchen.choices.find(({ id }) => id === 'callOnOldCourtesy')!.requirements, fresh)).toBe(false);
    const legacy = start(supper, ['improvised_a_kitchen_work_cloth_from_clean_sack']);
    const returning = loadSave({ getItem: () => JSON.stringify(legacy) });
    expect(meets(supper.scenes.kitchen.choices.find(({ id }) => id === 'callOnOldCourtesy')!.requirements, returning)).toBe(true);

    const lamp = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-back-room-lantern')!;
    const withKit = start(lamp);
    expect(meets(lamp.scenes.shop.choices.find(({ id }) => id === 'useLantern')!.requirements, withKit)).toBe(true);
    const withoutLantern = structuredClone(withKit);
    withoutLantern.run!.inventory = withoutLantern.run!.inventory.filter((id) => id !== 'lantern');
    expect(meets(lamp.scenes.shop.choices.find(({ id }) => id === 'useLantern')!.requirements, withoutLantern)).toBe(false);
    expect(lamp.scenes.shop.choices.some(({ id }) => id === 'searchByTouch')).toBe(true);

    const care = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'a-chair-beside-the-sickbed')!;
    const knows = start(care, [KNOWLEDGE_FACTS.riverBendSupper.text]);
    knows.character!.knowledge = [KNOWLEDGE_FACTS.riverBendSupper.text];
    knows.character!.knowledgeKeys = [KNOWLEDGE_FACTS.riverBendSupper.id];
    expect(meets(care.scenes.company.choices.find(({ id }) => id === 'shareKnownRiverFact')!.requirements, knows)).toBe(true);
    expect(meets(care.scenes.company.choices.find(({ id }) => id === 'shareKnownRiverFact')!.requirements, start(care))).toBe(false);
  });

  it('lets the traveler err, exploit ambiguity, and see a consequence without guaranteed moral punishment', () => {
    const toss = COMPETITION_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-three-ring-toss')!;
    expect(Object.values(toss.scenes).flatMap(({ choices }) => choices).every(({ effects }) => effects?.money === undefined)).toBe(true);
    expect(toss.diversity?.rewardShapes).toEqual(['narrative-only payoff']);

    const parcel = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-parcel-with-no-address')!;
    let state = act(start(parcel), parcel, 'counter', 'askEachMercer');
    state = act(state, parcel, 'claims', 'takeWrongfulRisk');
    state = act(state, parcel, 'opened', 'giveBookToClaimant');
    expect(state.run?.sceneId).toBe('taken');
    expect(state.character?.historyFlags).toContain('opened_an_unclaimed_parcel_to_resolve_a_station_dispute');

    const curtain = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-pocket-in-the-curtain')!;
    const quietChoice = act(start(curtain), curtain, 'curtain', 'keepNote');
    expect(quietChoice.run?.sceneId).toBe('kept');
    expect(quietChoice.run?.status).toBe('success');
  });

  it('does not describe the already-read curtain note as unopened or unseen', () => {
    const curtain = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-pocket-in-the-curtain')!;
    const directorChoice = curtain.scenes.curtain.choices.find(({ id }) => id === 'returnNoteToDirector')!;
    expect(directorChoice.label).toMatch(/without naming its author/i);
    expect(directorChoice.label).not.toMatch(/unopened|unseen/i);

    const directorRoute = act(start(curtain), curtain, 'curtain', 'returnNoteToDirector');
    expect(directorRoute.run?.sceneId).toBe('director');
    expect(curtain.scenes.director.text).toMatch(/recognizes the handwriting but does not say whose it is/i);

    const singerChoice = curtain.scenes.singer.choices.find(({ id }) => id === 'offerToReturnNote')!;
    expect(singerChoice.label).toMatch(/without repeating its contents/i);
    expect(singerChoice.label).not.toMatch(/unopened|unseen/i);
    const singerRoute = act(act(start(curtain), curtain, 'curtain', 'askSingerPrivately'), curtain, 'singer', 'offerToReturnNote');
    expect(singerRoute.run?.sceneId).toBe('quietChange');
    expect(curtain.scenes.quietChange.text).toMatch(/without naming the note’s author/i);
  });

  it('keeps explicit danger fair and accurately resolves injury and death branches', () => {
    const stage = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-stage-rigging')!;
    const risky = stage.scenes.stage.choices.find(({ id }) => id === 'grabLooseLine')!;
    expect(risky.hint).toMatch(/load is twisting overhead/i);
    expect(risky.chance?.probability).toBeGreaterThan(0);
    expect(risky.chance?.probability).toBeLessThan(1);
    expect(act(start(stage), stage, 'stage', 'grabLooseLine', 0).run?.status).toBe('success');
    expect(act(start(stage), stage, 'stage', 'grabLooseLine', 0.999999).run?.status).toBe('death');
    expect(scenarioRiskTier(stage)).toBe('HIGH');

    const table = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-trestle-table')!;
    const hurt = act(start(table), table, 'market', 'holdLeg', 0.999999);
    expect(hurt.run?.health).toBe(9);
    expect(hurt.run?.sceneId).toBe('cut');
    const asked = act(act(act(start(table), table, 'market', 'warnSeller'), table, 'warning', 'fetchCrate'), table, 'crate', 'askForPayment');
    expect(asked.run?.sceneId).toBe('safe');
    const paid = act(asked, table, 'safe', 'takeMarketCoin');
    const offered = act(act(act(start(table), table, 'market', 'warnSeller'), table, 'warning', 'fetchCrate'), table, 'crate', 'finishMarket');
    const accepted = act(offered, table, 'safe', 'takeMarketCoin');
    const unpaid = act(offered, table, 'safe', 'declineMarketCoin');
    expect(paid.character?.money).toBe(3);
    expect(accepted.character?.money).toBe(3);
    expect(unpaid.character?.money).toBe(2);
    expect(unpaid.run?.sceneId).toBe('safeEnd');
    expect(scenarioRiskTier(table)).toBe('MODERATE');
  });

  it('preserves exact state across a save/reload boundary and keeps the selector shared', () => {
    const story = SOCIAL_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-toast-nobody-ordered')!;
    const state = act(start(story), story, 'supper', 'askCouple');
    const restored = structuredClone(state);
    expect(restored).toEqual(state);
    expect(act(restored, story, 'couple', 'honorBride')).toEqual(act(state, story, 'couple', 'honorBride'));

    let seed = 30862;
    const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const result = simulateScenarioSelection(SCENARIOS, [], { selectionMonth: 6 }, 1000, random);
    expect(Object.values(result.scenarioCounts).reduce((total, count) => total + count, 0)).toBe(1000);
    expect(result.scenarioCounts['the-stage-rigging'] ?? 0).toBeLessThan(30);
    expect(result.seasonalCount).toBeLessThan(1000);
  });

  it('grants the wedding preference Knowledge only after asking the couple', () => {
    const story = SOCIAL_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-toast-nobody-ordered')!;
    const fact = 'At the wedding supper, the couple preferred a brief sincere toast over a formal speech.';

    let corrected = act(start(story), story, 'supper', 'correctName');
    corrected = act(corrected, story, 'aside', 'offerWords');
    expect(corrected.character?.knowledge).not.toContain(fact);

    const preferenceAsked = act(start(story), story, 'supper', 'askCouple');
    expect(preferenceAsked.run?.sceneId).toBe('couple');
    expect(preferenceAsked.character?.knowledge).toContain(fact);
  });

  it('preserves route evidence in the bell, whistle, and mule contest results', () => {
    const bell = COMPETITION_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-bell-ringer-trial')!;
    let groundBell = act(start(bell), bell, 'yard', 'inspectRope');
    groundBell = act(groundBell, bell, 'inspection', 'changeToLightPull');
    expect(groundBell.run?.sceneId).toBe('lightRound');
    expect(bell.scenes.lightRound.text).toMatch(/apprentice keeps an even beat.*experienced ringer loses count.*cleanest/i);
    groundBell = act(groundBell, bell, 'lightRound', 'judgeThePattern');
    expect(groundBell.run?.sceneId).toBe('apprenticeWins');
    expect(bell.scenes.apprenticeWins.text).toMatch(/apprentice wins.*steady pattern/i);

    let groundApprentice = act(start(bell), bell, 'yard', 'hearFirstRound');
    groundApprentice = act(groundApprentice, bell, 'roundOne', 'allowApprentice');
    expect(bell.scenes.apprentice.text).toMatch(/rhythm is clean/i);
    groundApprentice = act(groundApprentice, bell, 'apprentice', 'awardTiming');
    expect(groundApprentice.run?.sceneId).toBe('apprenticeWins');

    const whistle = COMPETITION_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-whistle-and-the-wind')!;
    let called = act(start(whistle), whistle, 'contest', 'imitateKettle');
    expect(called.run?.flags).toContain('whistle_player_called');
    expect(sceneText(whistle.scenes.round, called)).toMatch(/your call makes the children laugh/i);
    expect(whistle.scenes.round.choices.filter(({ requirements }) => meets(requirements, called)).map(({ id }) => id)).toContain('countExchange');
    called = act(called, whistle, 'round', 'countExchange');
    expect(called.run?.sceneId).toBe('crowdChoice');

    let answered = act(start(whistle), whistle, 'contest', 'listenToBird');
    const birdKnowledge = 'At the roadside whistle contest, a real bird answered twice from the hedgerow after calls; the judges could not tell whether a contestant caused it or only whistled nearby.';
    expect(answered.character?.knowledge).toContain(birdKnowledge);
    answered = act(answered, whistle, 'listening', 'tellJudgesUncertain');
    expect(answered.character?.knowledge).toContain(birdKnowledge);
    let repeated = act(start(whistle), whistle, 'contest', 'listenToBird');
    repeated = act(repeated, whistle, 'listening', 'repeatCall');
    expect(repeated.run?.flags).toContain('whistle_player_called');
    expect(repeated.character?.knowledge).toContain(birdKnowledge);
    expect(sceneText(whistle.scenes.round, repeated)).toMatch(/your call makes the children laugh/i);
    const kettleOnly = act(start(whistle), whistle, 'contest', 'imitateKettle');
    expect(kettleOnly.character?.knowledge).not.toContain(birdKnowledge);

    let judgeOnly = act(start(whistle), whistle, 'contest', 'watchJudges');
    judgeOnly = act(judgeOnly, whistle, 'rules', 'moveJudges');
    expect(judgeOnly.run?.flags).not.toContain('whistle_player_called');
    expect(sceneText(whistle.scenes.round, judgeOnly)).not.toMatch(/your call makes the children laugh/i);
    expect(whistle.scenes.round.choices.filter(({ requirements }) => meets(requirements, judgeOnly)).map(({ id }) => id)).not.toContain('countExchange');
    judgeOnly = act(judgeOnly, whistle, 'round', 'scoreImitation');
    expect(whistle.scenes.fairScore.text).not.toMatch(/you do not win/i);

    const mule = COMPETITION_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-painted-mule')!;
    let storyOnly = act(start(mule), mule, 'courtyard', 'askInnkeeper');
    storyOnly = act(storyOnly, mule, 'innkeeper', 'offerNewAttraction');
    expect(storyOnly.run?.sceneId).toBe('story');
    expect(mule.scenes.story.text).toMatch(/boast about the mule turned into a dispute/i);
    expect(mule.scenes.story.text).not.toMatch(/boast was corrected/i);

    let corrected = act(start(mule), mule, 'courtyard', 'askOwner');
    corrected = act(corrected, mule, 'owner', 'suggestRemovePromise');
    corrected = act(corrected, mule, 'revision', 'paintTruth');
    expect(corrected.run?.sceneId).toBe('truth');
    expect(mule.scenes.truth.text).toMatch(/sign now describes the mule/i);
  });

  it('keeps the cobbler partner agreement separate from the worker patch route', () => {
    const scenario = EVERYDAY_SURPRISE_ADVENTURES.find(({ id }) => id === 'the-cobblers-last-pair')!;
    let partnerRoute = start(scenario);
    partnerRoute = act(partnerRoute, scenario, 'shop', 'hearDancer');
    partnerRoute = act(partnerRoute, scenario, 'dancer', 'askPartner');
    expect(partnerRoute.run?.sceneId).toBe('partner');
    expect(scenario.scenes.partner.text).toMatch(/partner agrees to change the first figure/i);
    expect(scenario.scenes.partner.text).toMatch(/worker’s boot still needs repair/i);
    expect(scenario.scenes.partner.text).not.toMatch(/worker accepts a canvas patch|promise to return/i);

    let patchRoute = start(scenario);
    patchRoute = act(patchRoute, scenario, 'shop', 'hearDancer');
    patchRoute = act(patchRoute, scenario, 'dancer', 'askForPatch');
    patchRoute = act(patchRoute, scenario, 'craft', 'canvasPatch');
    expect(patchRoute.run?.sceneId).toBe('patched');
    expect(scenario.scenes.patched.text).toMatch(/worker leaves with a temporary patch/i);

    let proposedSplit = start(scenario);
    proposedSplit = act(proposedSplit, scenario, 'shop', 'hearWorker');
    proposedSplit = act(proposedSplit, scenario, 'worker', 'offerSplitPair');
    expect(proposedSplit.run?.sceneId).toBe('split');
    expect(scenario.scenes.split.text).toMatch(/remains a proposal rather than a shared choice/i);
    expect(scenario.scenes.split.text).not.toMatch(/customers agree|both leave with a compromise/i);
  });

  it('keeps the collection inside the selector’s low-risk share and without new combat or fantasy', () => {
    expect(ANTHOLOGY.filter((scenario) => scenarioRiskTier(scenario) === 'LOW').length).toBe(36);
    expect(ANTHOLOGY.filter((scenario) => scenarioRiskTier(scenario) === 'MODERATE').length).toBe(1);
    expect(ANTHOLOGY.filter((scenario) => scenarioRiskTier(scenario) === 'HIGH').length).toBe(1);
    expect(ANTHOLOGY.every(({ diversity }) => diversity?.fantasyDensity === 'NONE')).toBe(true);
    expect(ANTHOLOGY.every(({ diversity }) => diversity?.combat === 'NONE')).toBe(true);
    const quality = auditContentQuality(ANTHOLOGY);
    expect(quality.warnings.filter(({ severity }) => severity === 'HIGH')).toEqual([]);
  });
});
