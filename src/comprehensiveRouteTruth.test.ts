import { describe, expect, it } from 'vitest';
import { SCENARIOS } from './scenarios';
import { choose, meets, newCharacter, sceneText, startAdventure } from './engine';
import { EMPTY_SAVE } from './storage';
function route(id:string, path:string[]) {
 const scenario=SCENARIOS.find(s=>s.id===id)!;
 let state=startAdventure({...structuredClone(EMPTY_SAVE),character:newCharacter()},scenario,()=>0);
 for(const choiceId of path) {
  const node=scenario.scenes[state.run!.sceneId];
  const choice=node.choices.find(c=>c.id===choiceId)!;
  expect(choice, id+'.'+node.id+'.'+choiceId).toBeTruthy();
  expect(meets(choice.requirements,state)).toBe(true);
  state=choose(state,scenario,choice,()=>0);
 }
 return {state,text:sceneText(scenario.scenes[state.run!.sceneId],state),scenario};
}
describe('December comprehensive audit route truth',()=>{
 it('does not invent a gross weighing after checking only the carrier fee',()=>{
  expect(route('the-tally-with-three-columns',['askCarrier','separateColumns']).text).not.toContain('records the gross measurement');
 });
 it('opens the vent explicitly before reporting the moth leaving through it',()=>{
  const r=route('the-moth-at-the-glasshouse',['askVessaHistory']);
  expect(r.scenario.scenes.history.choices.find(c=>c.id==='keepVisitorRouteOpen')!.label).toContain('Open the upper vent');
 });
 it('establishes the written orchard allocation on the direct split route',()=>{
  expect(route('the-east-orchard-water-turn',['askUpper','offerSplit']).text).toContain('book’s full turn for the upper row');
 });
 it('does not add unexamined scraps to the rainfall result',()=>{
  expect(route('the-weather-books-blank-week',['readSurvivingEntries','publishPartialTotal']).text).not.toContain('labels the scraps');
 });
 it('establishes candle removal when the curtain-only route restarts',()=>{
  const r=route('the-candle-behind-the-curtain',['warnStagehand','tieCloth']);
  expect(r.text).toContain('moves the candle');
 });
 it('does not invent a seated guest on the unanswered shelter route',()=>{
  expect(route('the-lamp-in-the-quiet-room',['askKeeperToStayAtDoor','leaveDoorClear']).text).not.toContain('seated traveler');
 });
 it('preserves restored spring flow when departing after clearing',()=>{
  const restored=route('the-spring-below-the-ridge',['traceFeeder','clearPlug','leaveWithBarrel']);
  expect(restored.text).toContain('trough is filling');
  expect(route('the-spring-below-the-ridge',['checkSpring','leaveBoxClosed']).text).not.toContain('trough is filling');
 });
 it('does not reopen the stopped mill in a handoff ending',()=>{
  const stopped=route('the-wheel-that-ticks-at-willow-bend',['askAboutBatch','stopBeforeNextSack','leaveToSorn']);
  expect(stopped.text).toContain('wheel stays stopped');
  expect(stopped.text).not.toContain('decides whether to stop');
 });
 it('preserves the already completed fish-cart crossing when stopping for repair',()=>{
  const crossed=route('the-fish-cart-before-the-toll',['offerBrace','fitBoard','repairFirst']);
  expect(crossed.text).toContain('far shoulder');
  expect(crossed.text).not.toContain('cart does not cross');
  expect(route('the-fish-cart-before-the-toll',['checkLoad','unstack','waitHelper']).text).toContain('does not cross');
 });
 it('declining to certify does not erase a counted association vote',()=>{
  const r=route('applause-is-not-a-vote',['askClerk','chooseRecord','countVote','declineRecord']);
  expect(r.text).toContain('six-to-five');
  expect(r.text).not.toContain('proposal remains open');
  expect(r.state.character!.historyFlags).not.toContain('recorded_counted_noticeboard_site_vote');
 });
 it('distinguishes waiting at the siding from continuing on the ridge',()=>{
  const wait=route('the-night-mile-past-the-siding',['askSignalman','waitWithSignalman']);
  expect(wait.text).toContain('wait at the siding');
  expect(wait.text).not.toContain('before you arrive');
  const ridge=route('the-night-mile-past-the-siding',['checkMileboard','tryRidgeCut','continueRidge']);
  expect(ridge.text).toContain('ridge');
  expect(ridge.text).not.toContain('choose to wait or');
 });
 it('does not invent a short watch after immediate millrace deferral',()=>{
  expect(route('the-wet-seam-below-the-race',['decide','leaveToTavia']).text).not.toContain('short watch');
 });
 it('does not claim an unpaid dye inspection fee on the shared sale ending',()=>{
  const r=route('the-cloth-that-would-not-dry',['testHiddenFold','offerDryLength']);
  expect(r.state.character!.money).toBe(0);
  expect(r.text).not.toContain('pays the agreed inspection fee');
 });
 it('establishes the night-school route conditions before publishing them',()=>{
  const r=route('the-map-in-the-night-school',['walkToTheWall','recordVisibleLandmark']);
  expect(r.text).toContain('Sella reads the students');
  expect(r.text).toContain('dusk');
 });
 it('does not claim dampened brush after watch-only charcoal help',()=>{
  expect(route('the-charcoal-watch-under-wind',['callCrew','splitWatch','stayUntilSettled']).text).not.toContain('brush edge remains damp');
 });
 it('does not forget a verified fir retention mark on the pause route',()=>{
  const r=route('the-split-fir-mark',['compareMarks','verifyWhiteMark','delayWork']);
  expect(r.text).not.toContain('work waits for Vale’s current register');
 });
 it('makes the portrait print fee visible before accepting it',()=>{
  const r=route('the-portrait-from-the-side-window',['findOccupant','honorBoundary']);
  expect(r.text).toContain('two coins');
 });
});
