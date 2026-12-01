import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import type { Scenario, Scene } from '../types';

const allYear = { season: 'ALL_YEAR' as const, weightBoost: 1 };
const scene = (id: string, title: string, text: string, choices: Scene['choices'], tone: Scene['tone'] = 'safe'): Scene => ({ id, title, text, choices, tone });
const ending = (id: string, title: string, text: string): Scene => ({ id, title, text, ending: 'success', choices: [] });

export const WEEKLY_NOV15_ADVENTURES: Scenario[] = [
  {
    id: 'the-compass-among-iron-pegs',
    title: 'The Compass among Iron Pegs',
    subtitle: 'A fence survey gives two different bearings beside an old gate.',
    startScene: 'field',
    diversity: {
      playerRoles: ['worker', 'investigator/explorer'], activities: ['labor/repair', 'puzzle/problem-solving'], structures: ['branching narrative', 'multi-stage sequence'], tones: ['peaceful', 'tense/dangerous'], settings: ['farm/homestead'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['hired/posted work'], outcomeShapes: ['scenario-defined resolution', 'walk-away/refusal'], rewardShapes: ['money/item/knowledge/history possible'], consequenceShapes: ['time/opportunity', 'relationship'],
      distinctiveHook: 'A hired chain carrier compares a compass bearing beside an iron-strapped gate with a second reading on clear ground, then must keep an uncertain property line provisional.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      field: scene('field', 'The Line by the Gate', 'Surveyor Ada Bell has hired you to help mark a fence line between two farms. The compass points east beside an old gate held by iron straps; the landowner says the boundary stake stood there before the gate was built. A second owner remembers the stake farther north. No fence has been moved yet.', [
        { id: 'readPlan', label: 'Compare the field sketch with the visible fence', next: 'evidence' },
        { id: 'askOwners', label: 'Hear both owners describe the old stake', next: 'accounts' },
        { id: 'checkBearing', label: 'Ask Ada how she took the compass reading', next: 'bearing' },
        { id: 'useTrailCompass', label: 'Compare the reading with your Trail Compass', next: 'ownCompass', requirements: { items: ['trailCompass'], usableItems: ['trailCompass'] } },
      ]),
      evidence: scene('evidence', 'A Sketch without a Scale', 'The sketch shows the gate and a boundary mark, but its scale is missing. It records where the gate was, not whether the old stake was set beside it or beyond the tree line.', [
        { id: 'checkClearGround', label: 'Take another bearing away from the gate', next: 'clearGround' },
        { id: 'compareAccounts', label: 'Ask Ada to compare the owners’ accounts', next: 'accounts' },
      ]),
      accounts: scene('accounts', 'Two Memories of One Stake', 'One owner remembers a short post at the tree line; the other recalls replacing a rotted post beside the gate. Neither saw the first stake placed, and Ada will not turn either memory into a measured boundary.', [
        { id: 'checkClearGround', label: 'Take another bearing away from the gate', next: 'clearGround' },
        { id: 'leaveLineOpen', label: 'Leave the boundary unsettled for now', next: 'deferred' },
      ]),
      bearing: scene('bearing', 'The Needle Turns', 'Ada repeats the reading beside the gate. The needle turns toward its iron strap. The line of sight to the ridge is unchanged, but the compass alone cannot tell you where either owner’s boundary lies.', [
        { id: 'checkClearGround', label: 'Take another bearing away from the gate', next: 'clearGround' },
        { id: 'leaveLineOpen', label: 'Leave the boundary unsettled for now', next: 'deferred' },
      ]),
      ownCompass: scene('ownCompass', 'Two Needles Turn', 'You set your Trail Compass beside Ada’s. Both needles turn toward the gate’s iron strap. The agreement shows a local disturbance, not the property boundary; Ada suggests a second reading farther away.', [
        { id: 'checkClearGround', label: 'Take another bearing away from the gate', next: 'clearGround' },
        { id: 'leaveLineOpen', label: 'Leave the boundary unsettled for now', next: 'deferred' },
      ]),
      clearGround: scene('clearGround', 'Thirty Paces from Iron', 'You and Ada carry the compass thirty paces into open ground, away from the gate and its iron straps. The ridge is visible, and the owners still remember different locations for the old stake. Ada asks whether to take a second bearing here or stop until the county surveyor arrives.', [
        { id: 'recordComparison', label: 'Take and record the second bearing away from the gate', next: 'decision', effects: { knowledgeEntries: [KNOWLEDGE_FACTS.ironCompassBearing] } },
        { id: 'deferSurvey', label: 'Ask the county surveyor to settle the line', next: 'deferred' },
      ]),
      decision: scene('decision', 'A Bearing Is Not a Boundary', 'The second bearing confirms that the gate affected the nearby compass. It does not prove where the property line belongs. Ada asks whether to leave a temporary marker, wait for the county record, or move the fence from the first reading.', [
        { id: 'markProvisional', label: 'Place a temporary marker pending the county record', next: 'provisional', effects: { historyFlags: ['recorded_provisional_fence_line_after_compass_recheck'] } },
        { id: 'waitForRecord', label: 'Keep the existing fence until the record arrives', next: 'deferred' },
        { id: 'moveByFirstReading', label: 'Move the marker using the first reading anyway', next: 'moved' },
      ]),
      provisional: ending('provisional', 'A Line Left Open', 'Ada records both readings and marks the line as provisional. Neither owner is told that the boundary has been settled; the county surveyor can compare the measurements with the missing-scale sketch.'),
      deferred: ending('deferred', 'No Stake Moved', 'The owners leave the fence where it stands until the county surveyor can check the record. The work takes another day, but no one is asked to treat a memory or one compass reading as a legal boundary.'),
      moved: ending('moved', 'A Marker Moved on One Reading', 'The marker is moved east as you chose, though the second bearing and the missing sketch scale remain unresolved. Ada records who ordered the change; the owners will have to decide whether to keep it after the county record is checked.'),
    },
  },
];
