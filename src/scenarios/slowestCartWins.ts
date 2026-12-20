import type { Scenario, Scene } from '../types';

const starts: Scene['choices'] = [
  { id: 'tiptoe', label: 'Enter and take the tiniest steps you can on the flat', next: 'rise' },
  { id: 'stride', label: 'Enter at a steady walk and save the shuffle for later', next: 'ahead' },
];

export const SLOWEST_CART_WINS: Scenario = {
  id: 'the-slowest-cart-wins',
  title: 'The Slowest Cart Wins',
  subtitle: 'A fairground race in which a brisk walk could ruin your chances.',
  startScene: 'lanes',
  diversity: {
    playerRoles: ['competitor'], activities: ['competition/game'], structures: ['branching narrative'],
    tones: ['humorous/absurd'], settings: ['town/market/inn'], riskTier: 'LOW', fantasyDensity: 'NONE',
    supernaturalThreats: ['none specified'], combat: 'NONE', length: 'STANDARD', depthClass: 'ENCOUNTER',
    entryShapes: ['voluntary curiosity'], outcomeShapes: ['scenario-defined resolution', 'walk-away/refusal'],
    rewardShapes: ['narrative-only payoff'], consequenceShapes: ['no serious physical loss detected'],
    distinctiveHook: 'Give up precious slowness on the uphill to keep a borrowed handcart rolling in a race for last place.',
    availability: { season: 'ALL_YEAR', weightBoost: 1 },
    historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
  },
  scenes: {
    lanes: {
      id: 'lanes', title: 'A Very Slow Heat', tone: 'safe',
      text: 'The fairground steward offers to lend you an empty handcart for a heat against Pip. Two chalk lanes run side by side across the flat, up a low rise and down a short slope to the finish.\n\n“Last across wins. Both wheels must keep rolling forward. Stop, roll backward or block the other cart and you’re out. No wager, no prize. We do this for the glory.”',
      choices: [
        { id: 'study', label: 'Walk the course before the heat', next: 'course' },
        { id: 'watch', label: 'Watch a cart in the previous heat', next: 'spectator' },
        { id: 'practice', label: 'Try the borrowed cart beside the start', next: 'practiceStrip' },
        { id: 'decline', label: 'Leave the cart for someone else and join the crowd', next: 'rail' },
      ],
    },
    course: {
      id: 'course', title: 'The Last Few Yards', tone: 'safe',
      text: 'The uphill ends in a rounded crown. On the far side a cart track runs straight down to the line. Once a wheel gets away from you there’s hardly room to slow it again. Back at the start, Pip is taking an extravagantly long time to roll up one sleeve.',
      choices: starts,
    },
    spectator: {
      id: 'spectator', title: 'The Man Who Came First', tone: 'safe',
      text: 'A man in a straw hat puts his back into the climb. He’s still pushing hard when the ground falls away. He sails across the line first, to a chorus of sympathetic groans. Pip leans over the rail. “That was my father. It runs in the family.”',
      choices: starts,
    },
    practiceStrip: {
      id: 'practiceStrip', title: 'One Red Spoke', tone: 'safe',
      text: 'On a level strip you ease the handles forward until the red spoke on the near wheel takes an age to come round. A dip in the turf nearly holds it there. A slightly longer step sees it through. Pip politely asks if you’d like a chair while you wait for the next revolution.',
      choices: starts,
    },
    rise: {
      id: 'rise', title: 'A Triumph on the Flat', tone: 'safe',
      text: 'Off you go in your own lane. A child walks beside you, setting one foot neatly in front of the other, and beats you to the hill. Pip is a cart length ahead.\n\nNow the ground rises. Your tiny steps barely move the handles. A red spoke on your near wheel creeps past the axle bracket and almost hangs there. A stop will put you out.',
      choices: [
        { id: 'lengthen', label: 'Lengthen each step just enough to keep rolling', next: 'crown' },
        { id: 'rush', label: 'Push briskly up the hill to be sure of clearing it', next: 'ahead' },
        { id: 'risk', label: 'Risk a stop by keeping the same tiny steps', next: 'still' },
      ],
    },
    crown: {
      id: 'crown', title: 'A Little Too Much Help', tone: 'safe',
      text: 'The red spoke swings through. You give up most of your lovely delay on the climb. At the crown Pip is only a hand’s breadth ahead, easing down the slope. Your cart starts to tug at your hands. It’s downhill all the way to the chalk.',
      choices: [
        { id: 'ease', label: 'Take the pull in your arms and let the wheels creep', next: 'last' },
        { id: 'coast', label: 'Let the cart roll freely down the slope', next: 'first' },
      ],
    },
    ahead: {
      id: 'ahead', title: 'The Perils of Progress', tone: 'safe',
      text: 'You clear the rise with both wheels turning beautifully. Unfortunately you’ve drawn level with Pip. As the lane tips downhill your wheels edge in front. Pip is already moving at a magnificent crawl. You have the length of the slope to fall behind again.',
      choices: [
        { id: 'shuffle', label: 'Shorten your steps and hold the cart to a creep', next: 'last' },
        { id: 'steady', label: 'Keep a comfortable rolling pace to the chalk', next: 'first' },
      ],
    },
    last: {
      id: 'last', title: 'Last at Last', tone: 'safe', ending: 'success',
      text: 'You coax the cart down the slope one slow turn at a time. Pip crosses while your wheels are still creeping toward the chalk. The steward bends down to watch them roll over it.\n\n“Last by a whisker. You win!” Pip comes back to shake your hand. By solemn agreement the handshake takes considerably longer than the descent.',
      choices: [],
    },
    first: {
      id: 'first', title: 'First by Half a Wheel', tone: 'safe', ending: 'success',
      text: 'Your wheels cross half a wheel ahead of Pip’s. Both carts rolled forward the whole way in their own lanes. Pip takes last place and the heat.\n\n“My first time coming last,” Pip says. “My last time coming first,” you promise. The steward has to sit down on the chalk box. Neither of you can keep a straight face long enough to help.',
      choices: [],
    },
    still: {
      id: 'still', title: 'A Perfect Standstill', tone: 'safe',
      text: 'The red spoke comes to rest. The steward calls you out of the running. Pip keeps going in the next lane and crosses alone to win.\n\n“You can still finish for the crowd,” the steward says. The child at the hill cups both hands around a wide-open mouth. An enormous cheer appears to be waiting for you.',
      choices: [
        { id: 'parade', label: 'Start again and give the crowd a grand slow finish', next: 'encore' },
        { id: 'bow', label: 'Bow out here and return the cart to the steward', next: 'bowed' },
      ],
    },
    encore: {
      id: 'encore', title: 'The Longest Cheer', tone: 'safe', ending: 'success',
      text: 'You push over the rise and creep down to the finish. The child starts a single long “Hurrah” at the top. Three adults have to take turns carrying the middle vowel before you reach the chalk. Pip supplies the final H.\n\nThe stop still counts against you. The steward calls for a round of applause for the lungs of the district.',
      choices: [],
    },
    bowed: {
      id: 'bowed', title: 'A Bow Halfway Up', tone: 'safe', ending: 'success',
      text: 'You hand the cart back on the hill and bow so slowly that the child has time to duck underneath and bow back. Pip keeps the win. Your wheels never reach the chalk.',
      choices: [],
    },
    rail: {
      id: 'rail', title: 'A Place at the Rail', tone: 'safe', ending: 'success', completionQualification: 'nonSubstantive',
      text: 'Someone else takes the handles. You find a place at the rail just in time to hear the steward call for a flying start. Nobody obliges.',
      choices: [],
    },
  },
};
