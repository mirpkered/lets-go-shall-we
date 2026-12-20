import type { Scenario } from '../types';

export const LAST_PUBLIC_BERTH: Scenario = {
  id: 'the-last-public-berth',
  title: 'The Last Public Berth',
  subtitle: 'Your name heads the overnight list when a ferry asks to come in ahead of you.',
  startScene: 'float',
  diversity: {
    playerRoles: ['negotiator'], activities: ['moral prioritization', 'social interaction'], structures: ['branching narrative'],
    tones: ['peaceful'], settings: ['shore/dock'], riskTier: 'LOW', fantasyDensity: 'NONE',
    supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ENCOUNTER',
    entryShapes: ['accidental encounter'], outcomeShapes: ['negotiated compromise', 'peaceful resolution'],
    rewardShapes: ['narrative-only payoff'], consequenceShapes: ['time/opportunity'],
    distinctiveHook: 'Decide how much of your own dock time to give a ferry without promising away another crew’s turn.',
    availability: { season: 'ALL_YEAR', weightBoost: 1 },
    historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
  },
  scenes: {
    float: {
      id: 'float', title: 'Two Lines on the Board', tone: 'safe',
      text: 'From your borrowed skiff at the waiting float, you read the board on the public pier. One berth left. Nell’s bread boat unloads first, then it’s yours for the night. At last, a sleep out of the swell.\n\nA ferry draws alongside the float. “Could we have that berth for my passenger?” the skipper calls. Kit, the pier keeper, holds up a hand for him to wait.',
      choices: [
        { id: 'askPassenger', label: 'Ask the passenger where she wants to go', next: 'passenger' },
        { id: 'askNell', label: 'Ask Nell what a change would cost her crew', next: 'bread' },
      ],
    },
    passenger: {
      id: 'passenger', title: 'The Blue Door', tone: 'safe',
      text: 'The passenger rubs her heels through her stockings. Her boots sit beside her on the bench. “I’ve walked since dawn. I want to put my feet up at my sister’s. See the blue door just above the pier?”\n\n“Once she’s ashore I’d like to tie up till morning,” adds the skipper. “Give the crew a quiet night for once.”',
      choices: [
        { id: 'checkTurns', label: 'Ask Kit which parts of the evening you can offer', next: 'terms' },
      ],
    },
    bread: {
      id: 'bread', title: 'An Earlier Favor', tone: 'safe',
      text: '“We let a milk boat through already,” Nell says. “My lads have to carry every basket up the hill before they can go home.”\n\nAcross the gap a woman on the ferry slips off her boots and rubs her heels. “I’ve walked since dawn. My sister’s right there behind the blue door. I just want to sit down at her table.”',
      choices: [
        { id: 'askDuration', label: 'Ask the skipper how long he means to stay', next: 'stay' },
      ],
    },
    stay: {
      id: 'stay', title: 'Until Morning', tone: 'safe',
      text: '“All night, if you’ll spare it,” says the skipper. “My crew could use a night off the outer moorings.” The passenger shakes her head. “I only need the steps.”',
      choices: [
        { id: 'checkBoard', label: 'Have Kit confirm the posted turns', next: 'terms' },
      ],
    },
    terms: {
      id: 'terms', title: 'After the Bread Boat', tone: 'safe',
      text: 'Kit taps the board. “Nell unloads first. After that you can lend the steps or give the ferry your whole night. I’ll need you and the skipper to agree before I wave either boat in.”\n\nThe outer moorings are free, but every passing boat sets a skiff knocking there. If you take your turn as posted, the ferry will try the south stairs, a long walk back uphill to the blue door.',
      choices: [
        { id: 'offerSteps', label: 'Offer just the time it takes to land her after Nell', next: 'agreement' },
        { id: 'offerNight', label: 'Offer your overnight place and take the outer moorings', next: 'outside' },
        { id: 'keepTurn', label: 'Keep your full turn and leave the ferry to try the south stairs', next: 'south' },
      ],
    },
    agreement: {
      id: 'agreement', title: 'Room to Turn', tone: 'safe',
      text: 'The skipper agrees to pull straight out once his passenger steps ashore. Kit points to the narrow water between the float and the pier. “I’ll keep you here while he backs clear. You’ll have to tie up by lantern light.” Nell’s last basket goes up the steps. Kit waits for your word.',
      choices: [
        { id: 'confirm', label: 'Agree to wait at the float and let Kit signal the ferry', next: 'landed' },
        { id: 'decline', label: 'Withdraw the offer before Kit signals and take your turn', next: 'south' },
      ],
    },
    landed: {
      id: 'landed', title: 'A Knock at the Blue Door', tone: 'safe', ending: 'success',
      text: 'Kit waves the ferry in. The passenger climbs the steps with her boots in one hand. By the time the ferry backs clear, two women are sitting together on the blue doorstep.\n\nKit holds a lantern low while you find the ring with your line. You’ve lost the last of the daylight, but the water under the skiff is still.',
      choices: [],
    },
    outside: {
      id: 'outside', title: 'A Night on the Swell', tone: 'safe', ending: 'success',
      text: '“Gladly,” says the skipper. Kit replaces only your name on the overnight line. Once Nell’s crew carries the last basket ashore, Kit brings the ferry in. The woman reaches the blue door and the crew settles in for the night.\n\nOut on the moorings you learn the sound of every late boat twice. First the churn of paddles, then the knock of the skiff against the buoy.',
      choices: [],
    },
    south: {
      id: 'south', title: 'The Long Way Up', tone: 'safe', ending: 'success',
      text: 'Kit leaves both names on the board. With the bread boat clear of the pier, you bring the skiff snug against the steps. The ferry turns south. On the bench the woman is lacing her boots again.\n\nYou have the quiet water you waited for. From here you can see the long hill she’ll have to climb if they find room at the south stairs.',
      choices: [],
    },
  },
};
