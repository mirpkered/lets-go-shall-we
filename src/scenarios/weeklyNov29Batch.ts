import { KNOWLEDGE_FACTS } from '../knowledgeFacts';
import type { Scenario, Scene } from '../types';

const allYear = { season: 'ALL_YEAR' as const, weightBoost: 1 };
const scene = (id: string, title: string, text: string, choices: Scene['choices'], tone: Scene['tone'] = 'safe'): Scene => ({ id, title, text, choices, tone });
const ending = (id: string, title: string, text: string): Scene => ({ id, title, text, ending: 'success', choices: [] });

export const WEEKLY_NOV29_ADVENTURES: Scenario[] = [
  {
    id: 'the-night-mile-past-the-siding',
    title: 'The Night Mile past the Siding',
    subtitle: 'A compass points along the rail while a footpath disappears into cloud.',
    startScene: 'siding',
    diversity: {
      playerRoles: ['traveler/passenger'], activities: ['travel/exploration', 'puzzle/problem-solving'], structures: ['branching narrative', 'multi-stage sequence'], tones: ['peaceful', 'tense/dangerous'], settings: ['railroad/train/station', 'road/bridge'],
      riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ADVENTURE',
      entryShapes: ['stranded during travel'], outcomeShapes: ['success/partial success', 'walk-away/refusal'], rewardShapes: ['narrative-only payoff', 'no tangible persistent reward detected'], consequenceShapes: ['time/opportunity', 'no serious physical loss detected'],
      distinctiveHook: 'A traveler chooses between a compass bearing distorted near a rail siding, a longer signed lane, and an unmarked ridge path before a nearby inn closes.', availability: allYear,
      historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
    },
    scenes: {
      siding: {
        ...scene('siding', 'The Compass at Greycliff', 'Your train has left you at Greycliff siding after its coach connection departed early. North Mill Inn is a mile away and closes its courtyard at midnight. The station compass points east, almost along the iron rails; a cloud bank hides the ridge.', [
          { id: 'askSignalman', label: 'Ask the night signalman which footpath reaches the inn', next: 'advice' },
          { id: 'followNeedle', label: 'Follow the station compass east along the rails', next: 'eastSpur' },
          { id: 'checkMileboard', label: 'Read the mileboard before choosing a path', next: 'northLane' },
          { id: 'useTravelerCompass', label: 'Move clear of the rails and compare your Trail Compass', hint: 'The second bearing can expose the station compass’s local interference; it cannot make the clouded ridge safe.', requirements: { items: ['trailCompass'], usableItems: ['trailCompass'] }, next: 'clearGround' },
          { id: 'useKnownBearing', label: 'Use the iron-compass fact and recheck beyond the rails', next: 'clearGround', requirements: { knowledgeKeys: [KNOWLEDGE_FACTS.ironCompassBearing.id] } },
        ]),
        textVariants: [{
          requirements: { knowledgeKeys: [KNOWLEDGE_FACTS.ironCompassBearing.id] },
          text: 'Your earlier field comparison comes back to you: iron can deflect a nearby compass. The station compass sits almost over the rails, so its eastward reading needs a second bearing from clear ground. North Mill Inn is a mile away and closes its courtyard at midnight; clouds hide the ridge.',
        }],
      },
      advice: scene('advice', 'The Signalman’s Directions', 'Signalman Ivo knows the signed north lane reaches the inn, though he has not walked the ridge cut this week. He can point out the lane’s mileboard or lend you a lantern while you decide whether to take the shorter path.', [
        { id: 'takeSignedLane', label: 'Take the marked north lane', next: 'arrived' },
        { id: 'tryRidgeCut', label: 'Try the shorter ridge path before the cloud thickens', next: 'ridgeCut' },
        { id: 'waitWithSignalman', label: 'Wait at the siding until daylight', next: 'late', effects: { setFlags: ['waitedAtSiding'] } },
      ]),
      clearGround: scene('clearGround', 'A Bearing Beyond the Iron', 'Away from the rails, the needle settles north of east. The mileboard points to the same signed lane, but the ridge path is shorter and its upper markers are lost in cloud.', [
        { id: 'takeSignedLane', label: 'Take the marked north lane', next: 'arrived' },
        { id: 'tryRidgeCut', label: 'Try the shorter ridge path before the cloud thickens', next: 'ridgeCut' },
        { id: 'waitWithSignalman', label: 'Return to the siding and wait for daylight', next: 'late', effects: { setFlags: ['waitedAtSiding'] } },
      ]),
      northLane: scene('northLane', 'Two Ways above the Mileboard', 'The mileboard confirms the signed north lane. A narrower ridge cut also points toward the inn, but its upper markers are hidden by cloud. The signalman says either path may reach the courtyard before midnight; he cannot promise the ridge cut is faster.', [
        { id: 'takeSignedLane', label: 'Take the marked north lane', next: 'arrived' },
        { id: 'tryRidgeCut', label: 'Try the shorter ridge path before the cloud thickens', next: 'ridgeCut' },
        { id: 'waitWithSignalman', label: 'Return to the siding and wait for daylight', next: 'late', effects: { setFlags: ['waitedAtSiding'] } },
      ]),
      eastSpur: scene('eastSpur', 'The Track Ends at a Gate', 'The eastward path follows the rails to a locked service gate. No train is due, and there is no footpath beyond it. The signalman calls from the siding; the station compass still points along the iron track.', [
        { id: 'turnBack', label: 'Turn back and ask for the signed lane', next: 'advice' },
        { id: 'waitAtSiding', label: 'Return to the siding and wait for daylight', next: 'late', effects: { setFlags: ['waitedAtSiding'] } },
      ]),
      ridgeCut: scene('ridgeCut', 'A Marker Lost in Cloud', 'The ridge cut is passable, but its next painted post is hidden by cloud. A lower lantern marks the signed lane below. You can continue with uncertain bearings or descend while the lane remains visible.', [
        { id: 'continueRidge', label: 'Continue to the next ridge marker', next: 'late', effects: { setFlags: ['continuedGreycliffRidge'] } },
        { id: 'descendToLane', label: 'Descend to the signed lane', next: 'arrived' },
      ], 'warning'),
      arrived: ending('arrived', 'The North Mill Gate', 'You reach North Mill Inn by the signed lane before the courtyard closes. The ridge cut may have been faster, but the cloud never cleared enough to confirm it.'),
      late: { ...ending('late', 'A Bench at the Siding', 'North Mill Inn closes for the night. Signalman Ivo keeps a bench and lantern available until the morning train; the old eastward compass reading has not established a route beyond the rail gate.'), textVariants: [
        { requirements: { flags: ['waitedAtSiding'] }, text: 'You wait at the siding until daylight instead of setting out for the inn. Ivo keeps a bench and lantern available through the night; the closed courtyard does not strand you without shelter.' },
        { requirements: { flags: ['continuedGreycliffRidge'] }, text: 'You continue toward the next ridge marker, but finding the clouded path takes too long. The inn courtyard is closed when you reach it. You return by the signed lane to Ivo’s bench at the siding until morning.' },
      ] },
    },
  },
];
