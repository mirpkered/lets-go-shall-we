import { writeFileSync } from 'node:fs';
import { SCENARIOS } from '../src/scenarios';
import { ITEMS, inventoryClass } from '../src/items';
import { EMPTY_SAVE } from '../src/storage';
import { newCharacter,startAdventure,choose,meets,openRewardResolution,placeReward,finishRewardResolution,getCarriedGearItems,carryCapacity,withdrawBanked } from '../src/engine';
import { selectScenario } from '../src/scenarioSelection';
const milestones=[1,5,10,20,50,100,200], sample=40, month=12;
function rng(seed:number){let v=seed>>>0;return()=>{v+=0x6D2B79F5;let n=v;n=Math.imul(n^(n>>>15),n|1);n^=n+Math.imul(n^(n>>>7),n|61);return((n^(n>>>14))>>>0)/4294967296;};}
const pct=(a:number[],p:number)=>a.length?[...a].sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor((a.length-1)*p))]:null;
export function simulateAudit(){
 const rows:any[]=[];
 for(const size of [861,901,907])for(const policy of ['balanced','cautious','curious']){
  const library=SCENARIOS.slice(0,size);const samples:any[]=[];
  for(let traveler=0;traveler<sample;traveler++){
   const seed=1200001+traveler*7919+['balanced','cautious','curious'].indexOf(policy)*104729;
   const random=rng(seed);let state={...structuredClone(EMPTY_SAVE),character:newCharacter()} as any;
   let attempts=0,success=0,death=false,firstGear:number|null=null,firstCoin:number|null=null,firstMerchant:number|null=null,gearUses=0,knowledgeUses=0,spent=0,injuries=0,currentDrought=0,worstDrought=0;const everGear=new Set<string>(),checkpoints:any[]=[];
   while(state.character&&state.character.adventuresCompleted<200&&attempts<400){
    if(!getCarriedGearItems(state.character).length){const first=state.bank.find((id:string)=>inventoryClass(id)==='GEAR');if(first)state=withdrawBanked(state,first);}
    const scenario=selectScenario(library,state.recentScenarioIds,random,{adventuresCompleted:state.character.adventuresCompleted,recentRiskHistory:state.recentRiskHistory,categoryHistory:state.character.scenarioCategoryHistory,scenarioPlayCounts:state.character.scenarioPlayCounts,character:state.character,selectionMonth:month});if(!scenario)break;
    attempts++;if(scenario.id.includes('merchant')||['the-siding-tool-board','the-ferrymans-locker','the-doctors-road-cart','the-roadside-tinker','the-farm-gate-auction','the-hill-outfitter','the-winter-inn-clearance','the-quarry-survey-table','the-retired-lampwright','the-chapel-restoration-shelf'].includes(scenario.id))firstMerchant??=attempts;
    const beforeMoney=state.character.money,beforeGear=everGear.size,beforeKnowledge=state.character.knowledge.length;
    state=startAdventure(state,scenario,random);let steps=0;
    while(state.run?.status==='active'&&steps++<100){
     const node=scenario.scenes[state.run.sceneId];if(!node||node.ending)break;
     const options=node.choices.filter(c=>meets(c.requirements,state));if(!options.length)break;
     const weights=options.map(c=>{const text=c.label+' '+(c.hint??'');if(policy==='balanced')return 1;if(policy==='cautious')return /ask|wait|leave|retreat|observe|careful|check|listen|safe|decline/i.test(text)?3:1;return /inspect|search|learn|examine|investigate|follow|read|try|compare/i.test(text)?3:1;});
     let point=random()*weights.reduce((a,b)=>a+b,0);const choice=options.find((_c,i)=>(point-=weights[i])<0)??options[options.length-1];
     if([...(choice.requirements?.usableGear??[]),...(choice.requirements?.items??[]),...(choice.requirements?.usableItems??[])].some(id=>getCarriedGearItems(state.character).includes(id)))gearUses++;
     if(choice.requirements?.knowledgeKeys?.length||choice.requirements?.knowledge?.length)knowledgeUses++;
     const money=state.character.money;state=choose(state,scenario,choice,random);spent+=Math.max(0,money-state.character.money);
    }
    if(state.run?.health<10)injuries++;
    if(state.run?.status==='death'){death=true;break;}
    if(state.run?.status!=='success')break;
    state=openRewardResolution(state);
    for(const id of [...(state.run.rewardPendingItems??[])]){
     const gear=inventoryClass(id)==='GEAR';
     const destination=!gear||getCarriedGearItems(state.character).length<carryCapacity(state.character.adventuresCompleted)?'carry':state.bank.length<5?'bank':'decline';
     state=placeReward(state,id,destination);
     if(destination!=='decline'&&gear){everGear.add(id);firstGear??=attempts;}
    }
    if(state.character.money>beforeMoney)firstCoin??=attempts;
    const material=everGear.size>beforeGear||state.character.money>beforeMoney||state.character.knowledge.length>beforeKnowledge;
    currentDrought=material?0:currentDrought+1;worstDrought=Math.max(worstDrought,currentDrought);
    state=finishRewardResolution(state);success++;
    for(const milestone of milestones)if(state.character.adventuresCompleted>=milestone&&!checkpoints.some((r:any)=>r.milestone===milestone))checkpoints.push({milestone,attempts,gear:getCarriedGearItems(state.character).length,everGear:everGear.size,bank:state.bank.length,knowledge:state.character.knowledge.length,money:state.character.money,spent,gearUses,knowledgeUses,worstDrought});
   }
   samples.push({seed,attempts,success,qualified:state.character?.adventuresCompleted??0,death,firstGear,firstCoin,firstMerchant,everGear:everGear.size,worstDrought,checkpoints});
  }
  rows.push({size,policy,sample,deaths:samples.filter(s=>s.death).length,firstGear:{acquired:samples.filter(s=>s.firstGear!==null).length,p10:pct(samples.flatMap(s=>s.firstGear===null?[]:[s.firstGear]),.1),median:pct(samples.flatMap(s=>s.firstGear===null?[]:[s.firstGear]),.5),p90:pct(samples.flatMap(s=>s.firstGear===null?[]:[s.firstGear]),.9)},milestones:milestones.map(milestone=>{const reached=samples.flatMap(s=>s.checkpoints.filter((c:any)=>c.milestone===milestone));return{milestone,reached:reached.length,neverGear:reached.filter(r=>!r.everGear).length,medianGear:pct(reached.map(r=>r.gear),.5),medianMoney:pct(reached.map(r=>r.money),.5),medianKnowledge:pct(reached.map(r=>r.knowledge),.5),medianSpent:pct(reached.map(r=>r.spent),.5),medianGearUses:pct(reached.map(r=>r.gearUses),.5),medianKnowledgeUses:pct(reached.map(r=>r.knowledgeUses),.5),droughtP90:pct(reached.map(r=>r.worstDrought),.9)};}),samples});
  console.log('SIMULATION_COHORT',size,policy,'complete');
 }
 writeFileSync('docs/audits/deep-dive-2026-12-02/simulation.json',JSON.stringify({method:'Current production engine, current registry subsets 861/901/907, not historical-build reconstructions. Paired seeds across registry sizes. December. Stop at death, 200 qualifying completions, 400 attempts, or stalled route. Policies read visible labels/hints only; no hidden effects or outcome optimization. Auto-carry first rewards, bank overflow, withdraw first banked Gear when empty; no optimal swaps. Drought means no newly retained Gear, positive net coins, or Knowledge, not absence of all story value. Small exploratory sample; reached-milestone metrics condition on survival.',seedFormula:'1200001 + travelerIndex * 7919 + policyIndex * 104729',samplePerCell:sample,rows})+'\n');
}
