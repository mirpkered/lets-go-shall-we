import { writeFileSync } from 'node:fs';
import { SCENARIOS } from '../src/scenarios';
import { choose, meets, newCharacter, startAdventure, setCarriedItems } from '../src/engine';
import { EMPTY_SAVE } from '../src/storage';
import { KNOWLEDGE_FACTS } from '../src/knowledgeFacts';
import { inventoryClass } from '../src/items';
import type { SaveData } from '../src/types';
export function routes() {
 const ids=new Set(SCENARIOS.slice(-46).map(s=>s.id));
 const result=[];
 for(const scenario of SCENARIOS.filter(s=>ids.has(s.id))){
  const gear=[...new Set(Object.values(scenario.scenes).flatMap(n=>n.choices.flatMap(c=>[...(c.requirements?.usableGear??[]),...(c.requirements?.items??[]),...(c.requirements?.usableItems??[])])).filter(id=>inventoryClass(id)==='GEAR'))];
  const fixtures=[{name:'fresh',gear:null,condition:'NORMAL',informed:false},...gear.flatMap(id=>['NORMAL','DAMAGED','BROKEN'].map(condition=>({name:id+':'+condition,gear:id,condition,informed:false}))),{name:'all-stable-Knowledge',gear:null,condition:'NORMAL',informed:true}];
  const fixtureResults=[];
  for(const fixture of fixtures){
   const character=newCharacter();
   if(fixture.gear)setCarriedItems(character,[fixture.gear]);
   if(fixture.informed){character.knowledgeKeys=Object.values(KNOWLEDGE_FACTS).map(f=>f.id);character.knowledge=Object.values(KNOWLEDGE_FACTS).map(f=>f.text);}
   const initial=startAdventure({...structuredClone(EMPTY_SAVE),character,itemStates:fixture.gear?{[fixture.gear]:{condition:fixture.condition as any,upgrades:[],provenance:[]}}:{}},scenario,()=>0);
   const queue:{state:SaveData,path:string[]}[]=[{state:initial,path:[]}];const scenes=new Set<string>(),edges=new Set<string>();let terminals=0,states=0,stalls=0;const counts:Record<string,number>={};
   while(queue.length){
    const {state,path}=queue.pop()!; states++;if(states>10000)throw Error('route bound '+scenario.id);
    const node=scenario.scenes[state.run!.sceneId];scenes.add(node.id);
    if(node.ending||state.run!.status!=='active'){terminals++;counts[node.id]=(counts[node.id]??0)+1;continue;}
    const choices=node.choices.filter(c=>meets(c.requirements,state));
    if(!choices.length)stalls++;
    for(const c of choices){edges.add(node.id+'.'+c.id);const outcomes=c.chance||c.effects?.combat?[0,0.999999]:[0];for(const r of outcomes){const next=choose(state,scenario,c,()=>r);if(path.includes(node.id))throw Error('cycle '+scenario.id);queue.push({state:next,path:[...path,node.id]});}}
   }
   fixtureResults.push({fixture:fixture.name,states,terminalPaths:terminals,scenes:scenes.size,edges:edges.size,stalls,endingPathCounts:counts});
  }
  result.push({id:scenario.id,title:scenario.title,randomConfigurations:scenario.runRandomSelections??[],chanceChoices:Object.values(scenario.scenes).flatMap(s=>s.choices).filter(c=>c.chance||c.effects?.combat).length,fixtures:fixtureResults});
 }
 writeFileSync('docs/audits/deep-dive-2026-12-02/route-coverage.json',JSON.stringify({method:'Every deterministic path under each listed fixture. Each relevant carried Gear separately at NORMAL/DAMAGED/BROKEN, plus all stable Knowledge and fresh. Not every Cartesian persistent-state combination; no arbitrary seeded hidden state grants.',rows:result})+'\n');
 console.log('ROUTES',result.length,'states',result.flatMap(r=>r.fixtures).reduce((a,r)=>a+r.states,0),'terminal paths',result.flatMap(r=>r.fixtures).reduce((a,r)=>a+r.terminalPaths,0));
}
