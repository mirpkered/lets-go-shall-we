import { describe, expect, it } from 'vitest';
import { choose, meets, newCharacter, sceneText, startRun } from '../engine';
import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import { validateScenarioRegistry } from '../scenarioRegistryValidation';
import { EMPTY_SAVE, loadSave, saveGame } from '../storage';
import type { SaveData } from '../types';
import { COURIER_CONSEQUENCE_MATRIX, COURIER_BATCH_PRIMARY_LANES, COURIER_MAIL_TELEGRAPH_GENRE_BATCH } from './courierMailTelegraphGenreBatch';
import { SCENARIOS } from './index';

const fresh = (scenario: (typeof COURIER_MAIL_TELEGRAPH_GENRE_BATCH)[number], item?: string): SaveData => {
  const character = newCharacter('Courier Tester');
  if (item) { character.carriedItem = item; character.carriedItems = [item]; }
  return { ...structuredClone(EMPTY_SAVE), character, run: startRun(character, scenario, () => 0) };
};
const act = (state: SaveData, scenario: (typeof COURIER_MAIL_TELEGRAPH_GENRE_BATCH)[number], choiceId: string): SaveData => {
  const scene = scenario.scenes[state.run!.sceneId];
  const choice = scene.choices.find(({ id }) => id === choiceId);
  expect(choice, `${scenario.id}.${scene.id}.${choiceId}`).toBeTruthy();
  expect(meets(choice!.requirements, state), `${scenario.id}.${scene.id}.${choiceId}`).toBe(true);
  return choose(state, scenario, choice!);
};

describe('Courier / Mail / Telegraph / Message Work batch', () => {
  it('registers 24 unique reachable all-year Adventures with an exact 8/8/8 continuity balance', () => {
    expect(COURIER_MAIL_TELEGRAPH_GENRE_BATCH).toHaveLength(24);
    expect(new Set(COURIER_MAIL_TELEGRAPH_GENRE_BATCH.map(({ id }) => id)).size).toBe(24);
    expect(COURIER_BATCH_PRIMARY_LANES).toEqual({ GEAR: 8, KNOWLEDGE: 8, LORE: 8 });
    expect(Object.keys(KNOWLEDGE_FACTS)).toHaveLength(33);
    const authoredLore = new Set(SCENARIOS.flatMap(({ scenes }) => Object.values(scenes).flatMap(({ choices }) => choices.flatMap(({ effects }) => effects?.lore ?? []))));
    expect(authoredLore).toHaveLength(52);
    expect(validateScenarioRegistry(COURIER_MAIL_TELEGRAPH_GENRE_BATCH)).toMatchObject({ errors: [], warnings: [] });
    expect(COURIER_CONSEQUENCE_MATRIX).toHaveLength(24);
    for (const scenario of COURIER_MAIL_TELEGRAPH_GENRE_BATCH) {
      expect(scenario.diversity?.availability?.season).toBe('ALL_YEAR');
      expect(Object.values(scenario.scenes).some(({choices})=>choices.some(({effects})=>effects?.knowledgeEntries?.length)) || scenario.scenes.settle.choices.some(({ effects }) => effects?.lore?.length || effects?.gainItems?.length) || scenario.id==='station-mark-in-margin').toBe(true);
    }
  });

  it('gives every newly grantable Knowledge fact and Lore entry an authored recognition callback', () => {
    const facts = new Set(COURIER_MAIL_TELEGRAPH_GENRE_BATCH.flatMap(({ scenes }) => Object.values(scenes).flatMap(({ choices }) => choices.flatMap(({ effects }) => effects?.knowledgeEntries?.map(({ id }) => id) ?? []))));
    const lore = new Set(COURIER_MAIL_TELEGRAPH_GENRE_BATCH.flatMap(({ scenes }) => Object.values(scenes).flatMap(({ choices }) => choices.flatMap(({ effects }) => effects?.lore ?? []))));
    const variants = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.flatMap(({ scenes }) => Object.values(scenes).flatMap(({ textVariants }) => textVariants ?? []));
    for (const id of facts) expect(variants.some(({ requirements }) => requirements?.knowledgeKeys?.includes(id)), `Knowledge callback for ${id}`).toBe(true);
    for (const entry of lore) expect(variants.some(({ requirements }) => requirements?.lore?.includes(entry)), `Lore callback for ${entry}`).toBe(true);
  });

  it('recalls prior message lessons in narration without changing the available choices',()=>{
    for(const scenario of COURIER_MAIL_TELEGRAPH_GENRE_BATCH){
      const knowledgeVariants=(scenario.scenes.start.textVariants??[]).filter(({requirements})=>requirements?.knowledgeKeys?.length);
      if(!knowledgeVariants.length) continue;
      const freshState=fresh(scenario);
      const freshChoices=scenario.scenes.start.choices.map(({id})=>id);
      for(const variant of knowledgeVariants){
        const known=fresh(scenario);
        const factId=variant.requirements!.knowledgeKeys![0];
        known.character!.knowledgeKeys=[factId];
        known.character!.knowledgeSources={[factId]:['a-prior-message-adventure']};
        expect(sceneText(scenario.scenes.start,known),`${scenario.id} recall`).toBe(variant.text);
        expect(scenario.scenes.start.choices.map(({id})=>id),`${scenario.id} remembered choices`).toEqual(freshChoices);
        expect(variant.text).not.toMatch(/recognize a useful convention|your knowledge tells|KNOWLEDGE_FACTS/i);
        expect(variant.text).not.toContain(Object.values(KNOWLEDGE_FACTS).find(({id})=>id===factId)!.text);
      }
      expect(sceneText(scenario.scenes.start,freshState)).toBe(scenario.scenes.start.text);
    }
  });

  it('preserves each dispatch assignment before all 24 callback variants without leaking message contents',()=>{
    for(const scenario of COURIER_MAIL_TELEGRAPH_GENRE_BATCH){
      const startScene=scenario.scenes.start;
      for(const variant of startScene.textVariants??[]){
        const recalled=fresh(scenario);
        recalled.character!.historyFlags=[...(variant.requirements?.historyFlags??[])];
        recalled.character!.knowledgeKeys=[...(variant.requirements?.knowledgeKeys??[])];
        recalled.character!.knowledgeSources=variant.requirements?.knowledgeSources??{};
        recalled.character!.lore=[...(variant.requirements?.lore??[])];
        expect(meets(variant.requirements,recalled),`${scenario.id} callback requirements`).toBe(true);
        expect(variant.text.startsWith(`${startScene.text}\n\n`),`${scenario.id} delivery context`).toBe(true);
        expect(variant.text.split(startScene.text)).toHaveLength(2);
        expect(sceneText(startScene,recalled)).toBe(variant.text);
        expect(startScene.choices.map(({id})=>id)).toEqual(['acceptDelivery','declineDelivery']);
        const callback=variant.text.slice(startScene.text.length);
        expect(callback).not.toMatch(/clerk remembers|duplicate behind the counter|operator checks the street/i);
      }
    }
  });

  it('grants the seven message conventions demonstrated in handling before any compensation choice',()=>{
    const primaryKnowledgeIds=new Set(['station-mark-in-margin','seal-that-cooled-wrong','copy-that-came-back','flooded-relay-book','initials-on-the-wire','town-name-that-moved','bell-before-the-wire','horse-change-ledger']);
    const knowledgeStories=COURIER_MAIL_TELEGRAPH_GENRE_BATCH.filter(({id})=>primaryKnowledgeIds.has(id)&&id!=='station-mark-in-margin');
    expect(knowledgeStories).toHaveLength(7);
    for(const scenario of knowledgeStories){
      const handlingFact=scenario.scenes.handling.choices.flatMap(({effects})=>effects?.knowledgeEntries??[]);
      expect(handlingFact.length).toBeGreaterThan(0);
      expect(scenario.scenes.settle.choices.some(({id})=>id==='keepKnowledge')).toBe(false);
      let state=fresh(scenario);
      state=act(state,scenario,'acceptDelivery');
      state=act(state,scenario,scenario.scenes.handling.choices[0].id);
      expect(state.character?.knowledgeKeys?.length).toBeGreaterThan(0);
      expect(state.character?.knowledgeSources?.[state.character!.knowledgeKeys![0]]).toEqual([scenario.id]);
    }
  });

  it('does not grant the unverified margin-mark convention on either handling route',()=>{
    const scenario=COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({id})=>id==='station-mark-in-margin')!;
    const fact=KNOWLEDGE_FACTS.telegraphRepeatConvention;
    expect(scenario.scenes.handling.choices.flatMap(({effects})=>effects?.knowledgeEntries??[])).not.toContainEqual(fact);
    for(const choiceId of ['verifyOutside','carryNow']){
      let state=fresh(scenario);
      state=act(state,scenario,'acceptDelivery');
      state=act(state,scenario,choiceId);
      expect(state.character?.knowledgeKeys).not.toContain(fact.id);
      expect(state.character?.knowledge).not.toContain(fact.text);
      expect(state.character?.knowledgeSources?.[fact.id]).toBeUndefined();
    }
  });

  it('records the Bell before the Wire convention once without repeating the lesson in the ending',()=>{
    const scenario=COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({id})=>id==='bell-before-the-wire')!;
    const fact=KNOWLEDGE_FACTS.telegraphOfficeBellConvention;
    let state=fresh(scenario);
    state=act(state,scenario,'acceptDelivery');
    state=act(state,scenario,'carryNow');
    expect(state.character?.knowledgeKeys?.filter((id)=>id===fact.id)).toHaveLength(1);
    expect(state.character?.knowledge?.filter((entry)=>entry===fact.text)).toHaveLength(1);
    expect(state.character?.knowledgeSources?.[fact.id]).toEqual([scenario.id]);
    state=act(state,scenario,'deliverAsKnown');
    state=act(state,scenario,'settleDelivered');
    expect(scenario.scenes.settle.choices.some(({next})=>next==='knowledgeEnding')).toBe(false);
    state=act(state,scenario,'takeFee');
    expect(state.run?.sceneId).toBe('paid');
    expect(sceneText(scenario.scenes.paid,state)).not.toContain(fact.text);
    expect(sceneText(scenario.scenes.knowledgeEnding,state)).not.toContain(fact.text);
    expect(state.character?.knowledgeKeys?.filter((id)=>id===fact.id)).toHaveLength(1);
  });

  it('does not award caller-specific conventions that these five dispatches never establish', () => {
    const unsupportedFacts = [
      ['rain-on-the-relay', KNOWLEDGE_FACTS.relayDelayMarks],
      ['station-without-a-clock', KNOWLEDGE_FACTS.telegraphOfficeBellConvention],
      ['the-last-mile-pouch', KNOWLEDGE_FACTS.courierHorseChangeNotation],
      ['postal-road-after-the-flood', KNOWLEDGE_FACTS.relayDelayMarks],
      ['blue-chalk-milepost', KNOWLEDGE_FACTS.undeliverableForwardingMarks],
    ] as const;

    for (const [id, fact] of unsupportedFacts) {
      const scenario = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find((candidate) => candidate.id === id)!;
      expect(scenario.scenes.settle.choices.some(({ id: choiceId }) => choiceId === 'recordProcedure'), id).toBe(false);
      let state = fresh(scenario);
      state = act(state, scenario, 'acceptDelivery');
      state = act(state, scenario, 'carryNow');
      state = act(state, scenario, 'deliverAsKnown');
      state = act(state, scenario, 'settleDelivered');
      expect(state.character?.knowledgeKeys ?? [], id).not.toContain(fact.id);
      expect(state.character?.knowledge ?? [], id).not.toContain(fact.text);
    }

    const supportedCaller = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'the-wire-that-sang-twice')!;
    const supportedStudy = supportedCaller.scenes.settle.choices.find(({ id }) => id === 'recordProcedure');
    expect(supportedStudy?.effects?.knowledgeEntries).toContainEqual(KNOWLEDGE_FACTS.telegraphRepeatConvention);
  });

  it('preserves explicit delivery, delay, refusal, and uncertainty choices as persistent History', () => {
    for (const scenario of COURIER_MAIL_TELEGRAPH_GENRE_BATCH) {
      let state = fresh(scenario);
      state = act(state, scenario, 'acceptDelivery');
      state = act(state, scenario, 'carryNow');
      state = act(state, scenario, 'deliverAsKnown');
      expect(state.run?.sceneId).toBe('delivered');
      state = act(state, scenario, 'settleDelivered');
      expect(state.run?.sceneId).toBe('settle');
      expect(state.character?.historyFlags).toContain(COURIER_CONSEQUENCE_MATRIX.find(({ id }) => id === scenario.id)!.positive);

      let delayed = fresh(scenario);
      delayed = act(delayed, scenario, 'acceptDelivery');
      delayed = act(delayed, scenario, 'verifyOutside');
      delayed = act(delayed, scenario, 'holdOrReturn');
      expect(delayed.character?.historyFlags).toContain('courier_delayed_or_returned_message');
      expect(delayed.character?.historyFlags).not.toContain(COURIER_CONSEQUENCE_MATRIX.find(({ id }) => id === scenario.id)!.negative);
      expect(delayed.character?.money).toBeGreaterThanOrEqual(0);

      let refused=fresh(scenario);
      refused=act(refused,scenario,'declineDelivery');
      refused=act(refused,scenario,'settleDeclined');
      expect(refused.character?.historyFlags).toContain('courier_declined_delivery');
      expect(refused.character?.historyFlags).not.toContain(COURIER_CONSEQUENCE_MATRIX.find(({ id }) => id === scenario.id)!.negative);
      const gear=scenario.scenes.settle.choices.find(({id})=>id==='takeGear');
      if(gear) expect(meets(gear.requirements,refused)).toBe(false);
    }
  });

  it('offers Courier settlement rewards only after a completed handoff', () => {
    const rewardIds = ['takeGear', 'recordProcedure', 'recordLore', 'recordRelatedLore', 'takeFee', 'declineFee'];
    for (const scenario of COURIER_MAIL_TELEGRAPH_GENRE_BATCH) {
      let refused = act(fresh(scenario), scenario, 'declineDelivery');
      refused = act(refused, scenario, 'settleDeclined');
      const refusalChoices = scenario.scenes.settle.choices.filter(({ requirements }) => meets(requirements, refused));
      expect(refusalChoices.map(({ id }) => id)).toEqual(['closeWithoutHandoff']);
      expect(refusalChoices[0].next).toBe('unpaid');
      expect(refusalChoices[0].effects?.money ?? 0).toBe(0);

      let delayed = act(fresh(scenario), scenario, 'acceptDelivery');
      delayed = act(delayed, scenario, 'verifyOutside');
      delayed = act(delayed, scenario, 'holdOrReturn');
      delayed = act(delayed, scenario, 'settleDelayed');
      expect(scenario.scenes.settle.choices.filter(({ requirements }) => meets(requirements, delayed)).map(({ id }) => id))
        .toEqual(['closeWithoutHandoff']);

      let delivered = act(fresh(scenario), scenario, 'acceptDelivery');
      delivered = act(delivered, scenario, 'carryNow');
      delivered = act(delivered, scenario, 'deliverAsKnown');
      delivered = act(delivered, scenario, 'settleDelivered');
      const earned = scenario.scenes.settle.choices.filter(({ requirements }) => meets(requirements, delivered));
      expect(earned.map(({ id }) => id)).toContain('takeFee');
      expect(earned.filter(({ id }) => rewardIds.includes(id)).every(({ requirements }) => requirements?.flags?.includes('courier_completed_handoff'))).toBe(true);
      const fee = earned.find(({ id }) => id === 'takeFee')!;
      const balanceBeforeFee = delivered.character!.money;
      delivered = act(delivered, scenario, 'takeFee');
      expect(delivered.character?.money).toBe(balanceBeforeFee + fee.effects!.money!);
      expect(delivered.run?.sceneId).toBe('paid');
    }
  });

  it('keeps a legacy save at settlement actionable without assuming delivery', () => {
    const scenario = COURIER_MAIL_TELEGRAPH_GENRE_BATCH[0];
    let state = act(fresh(scenario), scenario, 'declineDelivery');
    state = act(state, scenario, 'settleDeclined');
    state.run!.sceneId = 'settle';
    state.run!.flags = state.run!.flags.filter((flag) => flag !== 'courier_completed_handoff');
    const available = scenario.scenes.settle.choices.filter(({ requirements }) => meets(requirements, state));
    expect(available.map(({ id }) => id)).toEqual(['closeWithoutHandoff']);
    state = act(state, scenario, 'closeWithoutHandoff');
    expect(state.run?.sceneId).toBe('unpaid');
    expect(state.character?.money).toBe(0);
    const possibleGear = scenario.scenes.settle.choices.find(({ id }) => id === 'takeGear')?.effects?.gainItems ?? [];
    expect(possibleGear.some((item) => state.run?.acquiredThisRun?.includes(item))).toBe(false);
  });

  it('keeps sealed correspondence closed unless the explicit open choice is made, and records the breach', () => {
    const sealed = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.filter(({ scenes }) => scenes.handling.choices.some(({ id }) => id === 'openSealedMessage'));
    expect(sealed.length).toBeGreaterThanOrEqual(5);
    for (const scenario of sealed) {
      let state = fresh(scenario);
      state = act(state, scenario, 'acceptDelivery');
      expect(state.run?.flags).not.toContain('courier_opened_message');
      state = act(state, scenario, 'keepSealedMessage');
      expect(state.character?.historyFlags).toContain('courier_kept_message_sealed');
      state = act(state, scenario, 'deliverAsKnown');
      const deliveryText = scenario.scenes.delivered.textVariants?.find(({ requirements }) => meets(requirements, state))?.text ?? scenario.scenes.delivered.text;
      expect(deliveryText).toContain('deliver the correspondence sealed');

      let opened = fresh(scenario);
      opened = act(opened, scenario, 'acceptDelivery');
      opened = act(opened, scenario, 'openSealedMessage');
      expect(opened.run?.flags).toContain('courier_opened_message');
      expect(opened.character?.historyFlags).toContain('opened_private_courier_letter');
      expect(scenario.scenes.opened.text).toContain('You open the correspondence.');
      expect(scenario.scenes.opened.text).toContain('do not establish the sender’s motive');
      opened = act(opened, scenario, 'concealOpening');
      expect(opened.character?.historyFlags).toContain('courier_concealed_confidentiality_breach');
    }
  });

  it('keeps concealed opening distinct from each story’s unrelated delay result, including after reload', () => {
    const affected = new Set([
      'mailbag-at-milepost-nine', 'the-last-mile-pouch', 'seal-that-cooled-wrong', 'town-name-that-moved',
      'first-words-over-the-wire', 'letter-from-ash-lot', 'no-forwarding-address-for-the-founder', 'envelope-returned-five-times',
    ]);
    const sealedStories = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.filter(({ id }) => affected.has(id));
    expect(sealedStories).toHaveLength(8);

    for (const scenario of sealedStories) {
      let concealed = act(fresh(scenario), scenario, 'acceptDelivery');
      concealed = act(concealed, scenario, 'openSealedMessage');
      concealed = act(concealed, scenario, 'concealOpening');
      expect(concealed.run?.sceneId).toBe('delayed');
      expect(concealed.run?.flags).toContain('courier_concealed_opening');

      const storage = { value: null as string | null, setItem(_key: string, value: string) { this.value = value; }, getItem(_key: string) { return this.value; } };
      saveGame(concealed, storage as never);
      const resumed = loadSave(storage as never);
      const ending = sceneText(scenario.scenes.delayed, resumed);
      expect(ending, scenario.id).toMatch(/opened correspondence back under its altered seal/i);
      expect(ending, scenario.id).toMatch(/neither delivery nor formal return/i);
      expect(ending, scenario.id).not.toBe(scenario.scenes.delayed.text);

      let ordinaryDelay = act(fresh(scenario), scenario, 'acceptDelivery');
      ordinaryDelay = act(ordinaryDelay, scenario, 'verifyOutside');
      ordinaryDelay = act(ordinaryDelay, scenario, 'holdOrReturn');
      const ordinaryText = sceneText(scenario.scenes.delayed, ordinaryDelay);
      expect(ordinaryDelay.run?.flags).toContain('courier_standard_delay');
      expect(ordinaryText, scenario.id).not.toBe(scenario.scenes.delayed.text);
      expect(ordinaryText, scenario.id).not.toMatch(/altered seal|concealed.*breach/i);

      const legacy = fresh(scenario);
      legacy.run!.sceneId = 'delayed';
      const fallback = sceneText(scenario.scenes.delayed, legacy);
      expect(fallback, scenario.id).toMatch(/next disposition is not established/i);
      expect(fallback, scenario.id).not.toMatch(/altered seal|formal return.*accounted for/i);
    }
  });

  it('makes the signposted physical and informational hazards produce proportionate consequences', () => {
    const exposed = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'mailbag-at-milepost-nine')!;
    let state = fresh(exposed);
    state = act(state, exposed, 'acceptDelivery');
    state = act(state, exposed, 'carryNow');
    state = act(state, exposed, 'takeHazard');
    expect(state.run?.health).toBe(9);
    expect(state.character?.historyFlags).toContain('courier_took_signposted_hazard');

    let watcher = fresh(exposed);
    watcher = act(watcher, exposed, 'acceptDelivery');
    watcher = act(watcher, exposed, 'verifyOutside');
    watcher = act(watcher, exposed, 'confrontWatcher');
    expect(watcher.character?.historyFlags).toContain('courier_seen_by_message_interceptor');
  });

  it('charges only for an explicitly chosen duplicate dispatch and never permits a negative balance', () => {
    const scenario = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'the-wire-that-sang-twice')!;
    const poor = fresh(scenario);
    let blocked = act(poor, scenario, 'acceptDelivery');
    blocked = act(blocked, scenario, 'carryNow');
    expect(scenario.scenes.decision.choices.find(({ id }) => id === 'payForDuplicate')?.requirements?.minMoney).toBe(1);
    expect(meets(scenario.scenes.decision.choices.find(({ id }) => id === 'payForDuplicate')?.requirements, blocked)).toBe(false);
    let funded = fresh(scenario);
    funded.character!.money = 1;
    funded = act(funded, scenario, 'acceptDelivery');
    funded = act(funded, scenario, 'carryNow');
    funded = act(funded, scenario, 'payForDuplicate');
    expect(funded.character?.money).toBe(0);
    expect(funded.character?.historyFlags).toContain('courier_paid_to_duplicate_message');
  });

  it('damages the document tube only on the warned submerged shortcut and does not silently remove Gear', () => {
    const flood = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'paper-boat-at-high-water')!;
    let state = fresh(flood, 'waterproofLedgerTube');
    state = act(state, flood, 'acceptDelivery');
    state = act(state, flood, 'floodedShortcut');
    expect(state.character?.carriedItems).toContain('waterproofLedgerTube');
    expect(state.itemStates?.waterproofLedgerTube?.condition).toBe('DAMAGED');
    expect(state.character?.historyFlags).toContain('courier_packet_delayed_by_flood');
  });

  it('describes Paper Boat tube ownership only when the Traveler actually has the tube', () => {
    const flood = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'paper-boat-at-high-water')!;
    const freshTraveler = fresh(flood);
    expect(sceneText(flood.scenes.handling, freshTraveler)).not.toContain('your Waterproof Ledger Tube');
    expect(sceneText(flood.scenes.handling, freshTraveler)).toContain('papers carried through it would be soaked');
    let state = act(freshTraveler, flood, 'acceptDelivery');
    const floodedShortcut = flood.scenes.handling.choices.find(({ id }) => id === 'floodedShortcut')!;
    expect(floodedShortcut.label).not.toContain('your Waterproof Ledger Tube');
    expect(meets(floodedShortcut.requirements, state)).toBe(false);
    expect(sceneText(flood.scenes.decision, state)).not.toContain('your Waterproof Ledger Tube');

    const owned = fresh(flood, 'waterproofLedgerTube');
    expect(sceneText(flood.scenes.handling, owned)).toContain('Your Waterproof Ledger Tube protects papers from rain and spray');
    expect(meets(floodedShortcut.requirements, owned)).toBe(true);
    state = act(owned, flood, 'acceptDelivery');
    expect(sceneText(flood.scenes.decision, state)).not.toContain('your Waterproof Ledger Tube');
    expect(sceneText(flood.scenes.decision, state)).toContain('The office can record whether it arrived intact');
  });

  it('describes a broken Paper Boat tube as owned but unusable, including after save and reload', () => {
    const flood = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'paper-boat-at-high-water')!;
    let state = fresh(flood, 'waterproofLedgerTube');
    state.itemStates = { waterproofLedgerTube: { condition: 'BROKEN', upgrades: [], provenance: [] } };
    state = act(state, flood, 'acceptDelivery');
    const floodedShortcut = flood.scenes.handling.choices.find(({ id }) => id === 'floodedShortcut')!;
    expect(sceneText(flood.scenes.handling, state)).toContain('Your Waterproof Ledger Tube is broken');
    expect(meets(floodedShortcut.requirements, state)).toBe(false);
    state = act(state, flood, 'carryNow');
    expect(sceneText(flood.scenes.decision, state)).not.toContain('your Waterproof Ledger Tube');

    const storage = { value: null as string | null, setItem(_key: string, value: string) { this.value = value; }, getItem(_key: string) { return this.value; } };
    saveGame(state, storage as never);
    const resumed = loadSave(storage as never);
    expect(resumed.character?.carriedItems).toContain('waterproofLedgerTube');
    expect(resumed.itemStates?.waterproofLedgerTube?.condition).toBe('BROKEN');
    expect(sceneText(flood.scenes.handling, resumed)).toContain('Your Waterproof Ledger Tube is broken');
    expect(meets(floodedShortcut.requirements, resumed)).toBe(false);
  });

  it('persists Knowledge, Lore, and History across save/resume without duplicate Knowledge', () => {
    const scenario = COURIER_MAIL_TELEGRAPH_GENRE_BATCH.find(({ id }) => id === 'the-wire-that-sang-twice')!;
    let state = fresh(scenario);
    state = act(state, scenario, 'acceptDelivery');
    state = act(state, scenario, 'carryNow');
    state = act(state, scenario, 'warnAndQualify');
    state = act(state, scenario, 'settleWarned');
    state = act(state, scenario, 'recordProcedure');
    const factId = KNOWLEDGE_FACTS.telegraphRepeatConvention.id;
    expect(state.character?.knowledgeKeys).toContain(factId);
    const storage = { value: null as string | null, setItem(_key: string, value: string) { this.value = value; }, getItem(_key: string) { return this.value; } };
    saveGame(state, storage as never);
    const resumed = loadSave(storage as never);
    expect(resumed.character?.knowledgeKeys).toContain(factId);
    expect(resumed.character?.historyFlags).toContain('courier_stated_uncertainty_before_action');
  });

  it('lets the earlier Last Train Message remember a confidentiality breach', async () => {
    const { COMMUNICATION_ADVENTURES } = await import('./communicationBatch');
    const earlier = COMMUNICATION_ADVENTURES.find(({ id }) => id === 'the-last-train-message')!;
    const state = fresh(COURIER_MAIL_TELEGRAPH_GENRE_BATCH[0]);
    state.character!.historyFlags.push('opened_private_courier_letter');
    expect(sceneText(earlier.scenes.passengerDecision, state)).toContain('once opened private correspondence');
  });
});
