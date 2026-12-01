import type { Scenario, Scene } from '../types';

const allYear = { season: 'ALL_YEAR' as const, weightBoost: 1 };
const scene = (id: string, title: string, text: string, choices: Scene['choices'], tone: Scene['tone'] = 'safe'): Scene => ({ id, title, text, choices, tone });
const ending = (id: string, title: string, text: string): Scene => ({ id, title, text, ending: 'success', choices: [] });

export const WEEKLY_NOV22_ADVENTURES: Scenario[] = [
  {
    id: 'the-wet-seam-below-the-race',
    title: 'The Wet Seam below the Race',
    subtitle: 'A damp seam appears on the outside millrace wall while a flour order is in progress.',
    startScene: 'bank',
    diversity: {
      playerRoles: ['worker', 'witness'], activities: ['labor/repair', 'investigation/mystery', 'communication/witness'], structures: ['branching narrative', 'multi-stage sequence'], tones: ['peaceful', 'tense/dangerous'], settings: ['workshop/mill/quarry/warehouse', 'river/ferry/lake'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['hired/posted work'], outcomeShapes: ['scenario-defined resolution', 'walk-away/refusal'], rewardShapes: ['money/item/knowledge/history possible'], consequenceShapes: ['time/opportunity', 'gear/property/objective'],
      distinctiveHook: 'A damp seam appears on the dry-side wall of an operating millrace after rain; the Traveler must decide whether to stop production or monitor a small, uncertain change without claiming the wall is sound.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      bank: scene('bank', 'A Mark below the Millrace', 'At the dry service path, a dark damp seam runs down the outside of the millrace wall. Rain fell before dawn; the water inside sits below the stone cap, and no water is reaching the empty road below. Tavia has a five-household flour order under way and asks what you can establish before noon.', [
        { id: 'inspectWall', label: 'Follow the damp seam from the dry path', next: 'wall' },
        { id: 'askMiller', label: 'Ask Len whether the wheel pressure changed', next: 'miller' },
        { id: 'checkRainMark', label: 'Compare the seam with the rain mark', next: 'gauge' },
        { id: 'decide', label: 'Tell Tavia whether to stop or monitor the flow', next: 'decision' },
      ]),
      wall: scene('wall', 'The Dry-side Stone', 'The damp line ends below a shallow lip where runoff from the overnight rain could collect. You see no trickle, bulge, or loose stone from the path. The wall’s source is still uncertain; climbing onto the race would put you above moving water.', [
        { id: 'checkRainMark', label: 'Compare the seam with the rain mark', next: 'gauge' },
        { id: 'askMiller', label: 'Ask whether the wheel has slowed', next: 'miller' },
        { id: 'decide', label: 'Take the evidence to Tavia', next: 'decision' },
      ]),
      miller: scene('miller', 'The Wheel Keeps Its Pace', 'Len says the wheel has turned at its usual pace since dawn. That does not prove the wall is sound; he has not examined the outside stones. If the gate is closed, the five-household order will be delayed. Tavia can call the millwright when he arrives at noon.', [
        { id: 'decide', label: 'Give Tavia your recommendation', next: 'decision' },
      ]),
      gauge: scene('gauge', 'Rain Is Not a Diagnosis', 'The rain mark is higher than the damp line, but surface runoff can follow a crack that does not reach the channel. No change in the water level or wheel speed proves where the moisture came from.', [
        { id: 'askMiller', label: 'Ask Len about the wheel’s pace', next: 'miller' },
        { id: 'decide', label: 'Leave the cause uncertain and advise Tavia', next: 'decision' },
      ]),
      decision: scene('decision', 'Stop or Watch', 'The seam has not been shown to leak, and no one is downstream. Tavia can stop the mill until the millwright inspects the wall, reduce the gate and monitor the mark until noon, or keep her own decision while you step away.', [
        { id: 'closeNow', label: 'Close the gate and hold the order for inspection', next: 'closed', effects: { historyFlags: ['stopped_millrace_flow_after_observing_wet_seam'] } },
        { id: 'reduceFlow', label: 'Reduce the flow and mark the seam for a short watch', next: 'monitoring', effects: { historyFlags: ['reduced_millrace_flow_and_marked_wet_seam'] } },
        { id: 'leaveToTavia', label: 'Leave the decision with Tavia', next: 'deferred' },
      ]),
      closed: scene('closed', 'The Wheel Runs Down', 'Tavia closes the gate from the dry-side lever. The wheel slows, and Len covers the unfinished flour order. The seam has not been proved to be a leak or repaired. Tavia asks how to let the five households know the order is held for inspection.', [
        { id: 'postNotice', label: 'Post a delay notice at the mill gate', next: 'noticePosted', effects: { historyFlags: ['posted_mill_order_delay_for_wall_inspection'] } },
        { id: 'sendRunner', label: 'Ask the clerk to carry the notice to the households', next: 'runnerSent', effects: { historyFlags: ['sent_runner_with_mill_order_delay_notice'] } },
      ]),
      monitoring: scene('monitoring', 'A Short Watch', 'You and Tavia mark the damp edge from the service path. After five minutes at reduced flow, the line has not spread. That observation covers only this short interval; it does not establish the wall’s condition. Tavia asks whether to shut down now or keep the reduced flow until the millwright arrives at noon.', [
        { id: 'closeAfterWatch', label: 'Stop the wheel and wait for inspection', next: 'closedAfterWatch', effects: { historyFlags: ['stopped_reduced_millrace_flow_before_inspection'] } },
        { id: 'holdLowUntilNoon', label: 'Keep the reduced flow and record the unchanged mark', next: 'heldLowUntilNoon', effects: { historyFlags: ['kept_reduced_millrace_flow_until_noon_inspection'] } },
      ]),
      noticePosted: ending('noticePosted', 'The Order Put on Hold', 'The gate remains closed and a delay notice is posted at the mill. Len covers the unfinished flour. The millwright will inspect the seam at noon; no repair or safe reopening is claimed.'),
      runnerSent: ending('runnerSent', 'A Notice on the Road', 'Tavia closes the gate, and the clerk carries a delay notice toward the five households. The order is unfinished until inspection. The seam’s source remains unknown, and no one says the wall has been repaired.'),
      closedAfterWatch: ending('closedAfterWatch', 'The Watch Ends at the Gate', 'The wheel stops after the short watch. The damp edge did not move during those five minutes, but Tavia holds the order for the millwright’s inspection before reopening. No one treats the brief observation as proof the wall is sound.'),
      heldLowUntilNoon: ending('heldLowUntilNoon', 'Reduced Flow until Noon', 'Tavia keeps the gate at its reduced setting and records that the damp edge did not change during the watch. The millwright will inspect at noon before the gate is raised. The order may progress slowly; the wall has not been certified or repaired.'),
      deferred: ending('deferred', 'Tavia Keeps the Decision', 'You leave the decision with Tavia. She keeps the gate at reduced flow and calls the millwright for noon. The short watch has not proved the wall sound, and the flour order may be delayed if the gate closes.'),
    },
  },
];
