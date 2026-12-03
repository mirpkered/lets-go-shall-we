import type { Scenario, Scene } from '../types';

const scene = (id: string, title: string, text: string, choices: Scene['choices'], tone: Scene['tone'] = 'safe'): Scene => ({ id, title, text, choices, tone });
const ending = (id: string, title: string, text: string): Scene => ({ id, title, text, ending: 'success', choices: [] });
const allYear = { season: 'ALL_YEAR' as const, weightBoost: 1 };

/** Three individually authored stories for the November 8 editorial window. */
export const WEEKLY_NOV08_ADVENTURES: Scenario[] = [
  {
    id: 'the-bell-before-the-flag',
    title: 'The Bell Before the Flag',
    subtitle: 'A double echo leaves a footrace judge unsure whether the runners received one start signal or two.',
    startScene: 'line',
    diversity: {
      playerRoles: ['judge', 'witness'], activities: ['competition/game', 'communication/witness'], structures: ['branching narrative', 'other structure'], tones: ['peaceful', 'warm/hopeful'], settings: ['other setting'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['invited/known contact'], outcomeShapes: ['scenario-defined resolution', 'walk-away/refusal'], rewardShapes: ['narrative-only payoff', 'no tangible persistent reward detected'], consequenceShapes: ['relationship', 'no serious physical loss detected'],
      distinctiveHook: 'The Traveler must judge a fair start when the official bell echoes from a grandstand and the two runners heard different signals.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      line: scene('line', 'Before the Starting Cloth Falls', 'At the county fair, a blue ribbon waits by the finish line. You keep the record for Mara and Len’s footrace. The starter rings the brass bell; its note returns from the timber grandstand. Mara moves at the first sound, watching the bell through the crowd. Len waits for the agreed raised cloth. Neither has run yet, and neither says the other cheated.', [
        { id: 'watchCloth', label: 'Ask the starter when the cloth was meant to fall', next: 'starter' },
        { id: 'inspectBell', label: 'Listen from beside the bell and the grandstand', next: 'echo' },
        { id: 'askRunners', label: 'Ask each runner what signal they were watching', next: 'accounts' },
      ]),
      starter: scene('starter', 'The Starter’s Rule', 'The starter says the cloth, not the bell, was meant to begin the race. He held it above his shoulder when the first note sounded, but the crowd was loud and he cannot say whether anyone saw his hand move.', [
        { id: 'checkPosition', label: 'Compare the cloth with the chalked start line', next: 'lineCheck' },
        { id: 'hearAccounts', label: 'Hear both runners before writing anything', next: 'accounts' },
      ]),
      echo: scene('echo', 'One Note Returned', 'The bell has a single clean strike. Its echo reaches the far side of the line almost a breath later, where the second runner was waiting. The timber stand explains the delay; it does not show what the starter’s cloth was doing.', [
        { id: 'checkPosition', label: 'Compare the cloth with the chalked start line', next: 'lineCheck' },
        { id: 'hearAccounts', label: 'Hear both runners before writing anything', next: 'accounts' },
      ]),
      accounts: scene('accounts', 'Two Different Signals', 'Mara watched the bell because the crowd hid the starter. Len watched the cloth and saw it still raised at the first note. Both accounts fit their places on the line; neither runner could see the signal the other followed.', [
        { id: 'checkPosition', label: 'Check the starter’s position against the line', next: 'lineCheck' },
        { id: 'goToDecision', label: 'Make a fair call with the evidence available', next: 'decision' },
      ]),
      lineCheck: scene('lineCheck', 'A Narrow View', 'From the chalk line, the starter’s hand is visible only to the near runner. The signal was poorly placed for a fair start, even if the cloth did not fall early.', [
        { id: 'goToDecision', label: 'Choose how to record this start', next: 'decision' },
      ]),
      decision: scene('decision', 'The Record Is Yours', 'The organizer asks for your judgment, not a claim that either runner lied. The blue ribbon goes to the winner. You can restart with a clear signal, count the first movement as the start, or record no official result while the signal remains disputed.', [
        { id: 'restart', label: 'Recommend a restart with the cloth held higher', next: 'restarted' },
        { id: 'acceptStart', label: 'Keep the first movement as the official start', next: 'keptStart' },
        { id: 'recordUncertain', label: 'Record the start as uncertain and leave the result open', next: 'uncertain' },
      ]),
      restarted: ending('restarted', 'A Clearer Start', 'The starter raises the cloth where both runners can see it and rings the bell only after it falls. Mara and Len race again from the same signal. Len reaches the tape a step ahead; Mara accepts the recorded finish, and Len receives the blue ribbon. Your note records a restart, not a false start.'),
      keptStart: ending('keptStart', 'The First Movement Stands', 'The organizer records Mara’s first movement as the start. The race runs from that moment, with Len a stride behind; Mara reaches the tape first and receives the ribbon. Len asks for the signal order to be printed before the next fair. The record names the result without calling either runner dishonest.'),
      uncertain: ending('uncertain', 'No False Certainty', 'You record no official result because the signal remains disputed. Neither runner agrees to race again today, so the blue ribbon stays with the organizer. The next fair notice will state which signal starts the race.'),
    },
  },
  {
    id: 'applause-is-not-a-vote',
    title: 'Applause Is Not a Vote',
    subtitle: 'A public gathering mistakes a warm response for formal consent to move the village noticeboard.',
    startScene: 'green',
    diversity: {
      playerRoles: ['witness', 'mediator'], activities: ['communication/witness', 'social interaction'], structures: ['branching narrative', 'multi-stage sequence'], tones: ['peaceful', 'warm/hopeful'], settings: ['town/market/inn'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['hired/posted work'], outcomeShapes: ['scenario-defined resolution', 'peaceful resolution', 'walk-away/refusal'], rewardShapes: ['narrative-only payoff', 'money/item/knowledge/history possible'], consequenceShapes: ['relationship', 'time/opportunity'],
      distinctiveHook: 'A note-taker must preserve the difference between applause, interest, and an actual public decision about where a shared noticeboard belongs.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      green: scene('green', 'A Proposal by the Green', 'You are taking minutes for a small village association meeting held in the open beside the common green. The proposal is to move the shared noticeboard from the inn wall to the lane entrance. The association’s rule requires a counted majority once the chair calls a vote. Several people applaud after the speaker finishes, and the clerk starts writing “approved.”', [
        { id: 'askClerk', label: 'Ask whether a motion and vote were called', next: 'procedure' },
        { id: 'askSpeaker', label: 'Ask the speaker what the applause answered', next: 'speaker' },
        { id: 'askListeners', label: 'Ask two listeners whether they meant to decide', next: 'listeners' },
      ]),
      procedure: scene('procedure', 'No Count Was Called', 'The clerk confirms that no formal motion or count was called. The chair asked for comments, then invited the speaker to finish. The applause may show interest, but it cannot establish how many people support either site.', [
        { id: 'chooseRecord', label: 'Return to the chair with the exact procedure', next: 'decision' },
      ]),
      speaker: scene('speaker', 'A Thank-You, Not a Question', 'The speaker says the applause thanked her for explaining the problem. She wanted the board moved, but did not ask the gathering to decide. She is willing to answer questions before anyone records a result.', [
        { id: 'chooseRecord', label: 'Tell the chair no location has been chosen', next: 'decision' },
      ]),
      listeners: scene('listeners', 'Different Meanings', 'One listener applauded the clear explanation; another supports the lane entrance but thought the association would vote later. Neither says that the gathering reached agreement.', [
        { id: 'chooseRecord', label: 'Tell the chair the response was not unanimous consent', next: 'decision' },
      ]),
      decision: scene('decision', 'What Belongs in the Minutes?', 'The chair accepts that applause alone settled nothing. The meeting can hold a counted vote now, record the proposal as open and invite written comments, or end without a recorded next step.', [
        { id: 'countVote', label: 'Ask the chair to call a counted vote on both sites', next: 'vote' },
        { id: 'keepOpen', label: 'Record the proposal as open and invite comments', next: 'open' },
        { id: 'leave', label: 'Leave without taking responsibility for the minutes', next: 'left' },
      ]),
      vote: scene('vote', 'A Question People Can Answer', 'The chair restates both locations and asks each of the eleven members present to raise a hand for one. Six choose the lane entrance and five prefer the inn wall. The clerk records both sides; the applause is no longer being used as a substitute for anyone’s choice.', [
        { id: 'recordVote', label: 'Record the counted result and the minority view', next: 'recordedVote', effects: { historyFlags: ['recorded_counted_noticeboard_site_vote'] } },
        { id: 'declineRecord', label: 'Decline to certify the count you did not make', next: 'uncertifiedVote' },
      ]),
      recordedVote: ending('recordedVote', 'A Decision with Its Limits', 'The minutes record the counted choice and note that several members preferred the other site. The association has a real decision to follow, while the minority’s view remains visible.'),
      uncertifiedVote: ending('uncertifiedVote', 'The Count Remains the Chair’s', 'You decline to certify a count made by the chair. The clerk keeps the six-to-five result already recorded and asks the chair to verify it; your refusal does not turn the counted vote back into an open proposal.'),
      open: ending('open', 'An Open Proposal', 'The clerk records that the proposal remains open and invites written comments before the next meeting. Nobody is described as having consented merely because they applauded.'),
      left: ending('left', 'The Meeting Continues', 'You leave before the chair calls a vote. The clerk has not recorded a decision, and the noticeboard stays where it is for now.'),
    },
  },
  {
    id: 'the-line-left-for-the-understudy',
    title: 'The Line Left for the Understudy',
    subtitle: 'A traveling troupe must decide how to perform when its lead actor loses his voice shortly before the open-air show.',
    startScene: 'stage',
    diversity: {
      playerRoles: ['performer', 'audience participant'], activities: ['social interaction', 'other activity'], structures: ['branching narrative', 'multi-stage sequence'], tones: ['peaceful', 'warm/hopeful'], settings: ['other setting'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['witnesses incident'], outcomeShapes: ['scenario-defined resolution', 'walk-away/refusal'], rewardShapes: ['narrative-only payoff', 'no tangible persistent reward detected'], consequenceShapes: ['relationship', 'time/opportunity', 'no serious physical loss detected'],
      distinctiveHook: 'A lead actor and an understudy negotiate an honest adaptation in the open air; the Traveler helps preserve consent and authorship instead of deciding who should perform.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      stage: scene('stage', 'The Show Is Nearly Called', 'A traveling troupe has arranged benches on the village green. The lead actor, Elias, has lost his voice after a cold night. Understudy Sella knows the opening but not the full role. The manager asks you to help prepare the audience notice before the show is due to begin.', [
        { id: 'askElias', label: 'Ask Elias what kind of performance he wants', next: 'lead' },
        { id: 'askSella', label: 'Ask Sella what she is willing to perform', next: 'understudy' },
        { id: 'askManager', label: 'Ask what the troupe promised the audience', next: 'promise' },
      ]),
      lead: scene('lead', 'The Lead Actor’s Boundary', 'Elias wants the audience told that the planned play cannot be performed as written. He is willing to direct from the bench, but does not want Sella to imitate his voice or claim his unfinished lines as her own.', [
        { id: 'discussPlan', label: 'Bring Elias’s terms to Sella and the manager', next: 'plan' },
      ]),
      understudy: scene('understudy', 'Sella’s Offer', 'Sella can read the opening scene in her own voice and would like to try it, if the audience is told this is an adaptation. She will not pretend to know Elias’s final speech or take his name from the playbill.', [
        { id: 'discussPlan', label: 'Bring Sella’s terms to Elias and the manager', next: 'plan' },
      ]),
      promise: scene('promise', 'What the Audience Was Promised', 'The handbill advertised the play, not a particular actor. The manager can offer a shortened reading, a silent sketch directed by Elias, or a refund. No one has promised that Sella will replace him.', [
        { id: 'discussPlan', label: 'Ask Elias and Sella what they can agree to', next: 'plan' },
      ]),
      plan: scene('plan', 'A Choice They Can Own', 'Elias agrees to direct quietly if Sella reads in her own voice. Sella agrees only if the notice calls it an adaptation. The manager can announce that choice, let Elias stage a silent sketch, or cancel and refund the audience.', [
        { id: 'announceReading', label: 'Announce Sella’s credited reading as an adaptation', next: 'reading' },
        { id: 'offerSilentSketch', label: 'Offer Elias’s silent sketch with no borrowed lines', next: 'sketch' },
        { id: 'cancel', label: 'Cancel honestly and return the admission money', next: 'cancelled' },
      ]),
      reading: scene('reading', 'A Missing Last Speech', 'Sella reads the opening in her own voice while Elias directs from the bench. At the final page, the script has no ending line. Sella asks whether she may close with her own words or leave the story unfinished.', [
        { id: 'creditNewEnding', label: 'Let Sella offer her own clearly credited ending', next: 'newEnding' },
        { id: 'leaveOpen', label: 'End at the last written line and explain why', next: 'openEnding' },
      ]),
      newEnding: ending('newEnding', 'A Story Shared on New Terms', 'Sella gives the characters a short ending in her own words, and the handbill is corrected to credit the adaptation. Elias applauds from the bench; the audience knows which lines were hers.'),
      openEnding: ending('openEnding', 'The Unfinished Page', 'Sella stops at the last written line and explains that Elias could not finish the role today. The audience hears a complete reading of the pages that exist, without an invented ending.'),
      sketch: ending('sketch', 'A Silent Sketch', 'Elias directs a short silent sketch with the troupe. No one speaks his lines for him, and the audience sees the change announced before the scene begins.'),
      cancelled: ending('cancelled', 'A Clear Cancellation', 'The manager announces that the advertised play cannot be performed today and returns the admission money. Elias and Sella decide together whether to try again another evening.'),
    },
  },
];
