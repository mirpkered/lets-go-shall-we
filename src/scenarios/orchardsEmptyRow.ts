import type { Scenario } from '../types';

export const ORCHARDS_EMPTY_ROW: Scenario = {
  id: 'the-orchards-empty-row',
  title: 'The Orchard’s Empty Row',
  subtitle: 'Six planting holes, a kitchen short of cooking apples and a bundle of wood from the last Lacecap tree.',
  startScene: 'exchange',
  diversity: {
    playerRoles: ['participant'], activities: ['social interaction', 'moral prioritization'],
    structures: ['branching narrative'], tones: ['peaceful'], settings: ['farm/homestead'],
    riskTier: 'LOW', fantasyDensity: 'NONE', supernaturalThreats: ['none specified'], combat: 'NONE',
    length: 'STANDARD', depthClass: 'ENCOUNTER', entryShapes: ['voluntary curiosity'],
    outcomeShapes: ['negotiated compromise', 'peaceful resolution'], rewardShapes: ['narrative-only payoff'],
    consequenceShapes: ['time/opportunity'], availability: { season: 'SPRING', weightBoost: 1 },
    distinctiveHook: 'Find homes for a scarce apple among willing growers or give the demonstration row to the kitchen.',
    historicalPresence: 'NONE', historicalReferences: [], historicalPortrayal: 'NOT_APPLICABLE',
  },
  scenes: {
    exchange: {
      id: 'exchange', title: 'Six Holes in a Line', tone: 'safe',
      text: 'You volunteer to plan the spring graft exchange’s demonstration row. Jo, the steward, sets out six young rootstocks, tools and labels. She’ll teach you to plant while her crew grafts the chosen apple wood onto the stocks.\n\nThe community kitchen ran out of cooking apples in January. Beside its bundle of dependable Reds, Kit lays wood from the last Lacecap in the valley.',
      choices: [
        { id: 'askCook', label: 'Ask the cook how many Reds she can tend', next: 'kitchen' },
        { id: 'askKit', label: 'Ask Kit what it would take to keep Lacecap going', next: 'lacecap' },
      ],
    },
    kitchen: {
      id: 'kitchen', title: 'The Bottom of the Bin', tone: 'safe',
      text: '“We scraped the last pan clean with bread,” the cook says. “We’ll tend every Red you plant here. Six would give us the best chance of filling that bin someday.”\n\nShe offers to leave one space for Lacecap. Kit turns a single label over in his hands. “If that graft fails, we’re back to one old tree.”',
      choices: [
        { id: 'checkStock', label: 'Have Jo check the row for several Lacecap sites', next: 'row' },
        { id: 'findHosts', label: 'Ask Kit to visit the growers’ plots with you', next: 'plots' },
        { id: 'chooseReds', label: 'Commit the whole row to the kitchen’s Reds', next: 'reds' },
      ],
    },
    lacecap: {
      id: 'lacecap', title: 'One Tree Left', tone: 'safe',
      text: 'Kit remembers packing the little striped apples in his school bag. “I’d like my grandchildren to know that taste. One new graft could fail. I’m after several, with somebody to look in on each.”\n\nThe cook can promise care for all six Reds. Every place given to Lacecap here costs her a cooking tree.',
      choices: [
        { id: 'checkRow', label: 'Ask Jo which stocks in the row can take Lacecap', next: 'row' },
        { id: 'askGrowers', label: 'Take Kit around the growers’ plots beside the row', next: 'plots' },
      ],
    },
    row: {
      id: 'row', title: 'Three Double Marks', tone: 'safe',
      text: 'Jo checks the stock list. All six can take Reds. Only the three with double marks also suit Lacecap. Kit offers to tend all three on his walk from the cottage. The cook agrees to tend the other three.\n\nKit waits with the labels. “Shall I put my name on these?”',
      choices: [
        { id: 'reserveThree', label: 'Give Kit the three marked places and plant three Reds', next: 'shared' },
        { id: 'keepSix', label: 'Keep all six places for the kitchen', next: 'reds' },
        { id: 'lookBeyond', label: 'Visit the growers’ plots before committing the row', next: 'plots' },
      ],
    },
    plots: {
      id: 'plots', title: 'A Hand Goes Down', tone: 'safe',
      text: 'At the growers’ own plots beside the row, Jo finds a match on Fen’s list. Fen folds it shut. “I need that tree for my family. I can’t spare it.” Kit puts his pencil away.\n\nBea offers a spare stock, but Jo checks its mark and shakes her head. It won’t take Lacecap. Two more growers, Sol and Em, are still unpacking.',
      choices: [
        { id: 'askPair', label: 'Ask Sol and Em what they can spare and tend', next: 'offers' },
        { id: 'finishRow', label: 'Leave their plots alone and plant six kitchen Reds', next: 'reds' },
      ],
    },
    offers: {
      id: 'offers', title: 'Two Names in Pencil', tone: 'safe',
      text: 'Sol and Em each show Jo a compatible stock in a separate plot. Both offer to tend a Lacecap. Sol will give up a second dessert apple. Em will have to leave her pie apple off this year’s list.\n\n“I can bake with pears,” Em says, crossing out the pie apple herself. “Do you want the two of us?”',
      choices: [
        { id: 'acceptBoth', label: 'Accept both offers and keep six Reds in the row', next: 'distributed' },
        { id: 'releaseBoth', label: 'Thank them and leave both to their original plans', next: 'reconsider' },
      ],
    },
    reconsider: {
      id: 'reconsider', title: 'Back at the Row', tone: 'safe',
      text: 'Em writes her pie apple back in. At the row Jo points out three double marks. Those stocks can take either variety. The others suit only Reds. Kit offers to tend all three Lacecaps here together. The kitchen will tend however many Reds you plant.',
      choices: [
        { id: 'takeLocalOffer', label: 'Accept Kit’s offer and reserve three places', next: 'shared' },
        { id: 'plantKitchen', label: 'Use all six stocks for Reds', next: 'reds' },
      ],
    },
    reds: {
      id: 'reds', title: 'The Cook’s Six', tone: 'safe', ending: 'success',
      text: 'Jo shows you how to settle the first grafted stock into its hole. By the sixth Red the cook is calling out the names of the kitchen hands who’ll tend the row.\n\nKit wraps the Lacecap wood back in its cloth. His old tree still stands alone. The kitchen has six chances at a future crop and the same empty bin to reckon with this spring.',
      choices: [],
    },
    shared: {
      id: 'shared', title: 'A Name on Every Stake', tone: 'safe', ending: 'success',
      text: 'Jo’s crew grafts Lacecap onto the three double-marked stocks and Reds onto the rest. Under her eye you plant all six. Kit signs three labels and the cook signs three.\n\nThe cook runs a finger along her shorter line. “We’ll still need the market.” Kit kneels to read his labels from the path. It’s too early to tell which grafts will take.',
      choices: [],
    },
    distributed: {
      id: 'distributed', title: 'Across Two Fences', tone: 'safe', ending: 'success',
      text: 'Jo teaches you to plant the six grafted Reds for the kitchen. Across the fence Sol plants one Lacecap. Beyond him Em plants another. Each takes charge of their own graft.\n\nKit walks from plot to plot, calling out the names on the stakes. Two growers have given up apples they wanted. Whether either Lacecap takes is still an open question.',
      choices: [],
    },
  },
};
