import { describe,expect,it } from 'vitest';
import { SCENARIOS } from './scenarios';
import { KNOWLEDGE_FACTS } from './knowledgeFacts';
import { EMPTY_SAVE,loadSave,saveGame } from './storage';
import { choose,meets,newCharacter,startAdventure,finishRewardResolution,openRewardResolution,setCarriedItems,sceneText } from './engine';
import type { SaveData,Scenario } from './types';
const fact=KNOWLEDGE_FACTS.ironCompassBearing.id;
const survey=SCENARIOS.find(s=>s.id==='the-compass-among-iron-pegs')!;
const night=SCENARIOS.find(s=>s.id==='the-night-mile-past-the-siding')!;
function act(state:SaveData,s:Scenario,id:string){const c=s.scenes[state.run!.sceneId].choices.find(c=>c.id===id)!;expect(c).toBeTruthy();expect(meets(c.requirements,state)).toBe(true);return choose(state,s,c,()=>0);}
function fresh(){return {...structuredClone(EMPTY_SAVE),character:newCharacter()};}
function reload(state:SaveData){const data=new Map<string,string>();const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};saveGame(state,storage);return loadSave(storage);}
describe('compass experience to later recognition',()=>{
 it.each(['NORMAL','DAMAGED','BROKEN'] as const)('checks optional Trail Compass usability at %s',condition=>{
  const state=fresh();setCarriedItems(state.character!,['trailCompass']);state.itemStates={trailCompass:{condition,upgrades:[],provenance:['audit fixture']}};
  const run=startAdventure(state,survey,()=>0);const c=survey.scenes.field.choices.find(c=>c.id==='useTrailCompass')!;
  expect(meets(c.requirements,run)).toBe(condition!=='BROKEN');
  expect(survey.scenes.field.choices.filter(c=>meets(c.requirements,run)).length).toBeGreaterThan(0);
 });
 it('does not learn before the actual second bearing, including a saved early exit',()=>{
  let s=startAdventure(fresh(),survey,()=>0);s=act(s,survey,'readPlan');s=act(s,survey,'checkClearGround');
  expect(s.character!.knowledgeKeys).not.toContain(fact);s=reload(s);s=act(s,survey,'deferSurvey');
  expect(s.character!.knowledgeKeys).not.toContain(fact);
 });
 it('retains earned Knowledge across completion, reload and an unrelated Adventure',()=>{
  let s=startAdventure(fresh(),survey,()=>0);for(const id of ['checkBearing','checkClearGround','recordComparison','markProvisional'])s=act(s,survey,id);
  expect(s.character!.knowledgeKeys).toContain(fact);expect(s.character!.knowledge).toContain(KNOWLEDGE_FACTS.ironCompassBearing.text);
  s=reload(finishRewardResolution(openRewardResolution(s)));
  const bell=SCENARIOS.find(s=>s.id==='the-bell-before-the-flag')!;
  s=startAdventure(s,bell,()=>0);for(const id of ['askRunners','goToDecision','restart'])s=act(s,bell,id);
  s=reload(finishRewardResolution(openRewardResolution(s)));s=startAdventure(s,night,()=>0);
  expect(sceneText(night.scenes.siding,s)).toContain('iron can deflect');
  s=act(s,night,'useKnownBearing');expect(s.run!.sceneId).toBe('clearGround');
  s=act(s,night,'tryRidgeCut');s=act(s,night,'continueRidge');
  expect(sceneText(night.scenes.late,s)).toContain('courtyard is closed');
  expect(s.character!.knowledgeKeys).toContain(fact);
 });
 it('keeps a viable unlearned route and hides the recall option',()=>{
  let s=startAdventure(fresh(),night,()=>0);const c=night.scenes.siding.choices.find(c=>c.id==='useKnownBearing')!;
  expect(meets(c.requirements,s)).toBe(false);s=act(s,night,'askSignalman');s=act(s,night,'takeSignedLane');expect(s.run!.status).toBe('success');
 });
});
