import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { SCENARIOS } from '../src/scenarios';
import { selectScenario } from '../src/scenarioSelection';
import { newCharacter,startAdventure,choose,meets } from '../src/engine';
import { EMPTY_SAVE } from '../src/storage';
export function benchmarkAudit(){
 const character=newCharacter();const pressure={character,selectionMonth:12};
 selectScenario(SCENARIOS,[],()=>.5,pressure);
 const selectTimes:number[]=[];const serialization:number[]=[];
 const s=SCENARIOS.find(s=>s.id==='the-wet-seam-below-the-race')!;
 const state=startAdventure({...structuredClone(EMPTY_SAVE),character},s,()=>0);
 for(let i=0;i<500;i++){const start=performance.now();selectScenario(SCENARIOS,[],()=>((i+1)*.6180339887)%1,pressure);selectTimes.push(performance.now()-start);}
 for(let i=0;i<500;i++){const start=performance.now();JSON.stringify(state);serialization.push(performance.now()-start);}
 const transitions:number[]=[];const c=s.scenes[s.startScene].choices.find(c=>meets(c.requirements,state))!;
 for(let i=0;i<500;i++){const start=performance.now();choose(state,s,c,()=>0);transitions.push(performance.now()-start);}
 const summary=(a:number[])=>{a.sort((a,b)=>a-b);return{samples:a.length,p50ms:a[249],p95ms:a[474],p99ms:a[494],maxms:a[499]};};
 writeFileSync('docs/audits/deep-dive-2026-12-02/performance.json',JSON.stringify({environment:'Node on the audit Windows host, warm selector caches, no network or rendering; not a mobile startup benchmark.',selector:summary(selectTimes),simpleTransition:summary(transitions),freshSaveSerialization:summary(serialization),freshSaveBytes:Buffer.byteLength(JSON.stringify(state))})+'\n');
}
