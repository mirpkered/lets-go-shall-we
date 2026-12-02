import { mkdirSync, writeFileSync } from 'node:fs';
import { SCENARIOS } from '../src/scenarios';
import { ITEMS, inventoryClass } from '../src/items';
import { KNOWLEDGE_FACTS } from '../src/knowledgeFacts';
import { analyzeScenarioLibrary } from '../src/scenarioDiversity';
import { auditContentQuality } from '../src/contentQuality';
import { validateScenarioRegistry } from '../src/scenarioRegistryValidation';
import { WEEKLY_GREEN_PATH_ADVENTURES as oct } from '../src/scenarios/weeklyGreenPathBatch';
import { WEEKLY_NOVEMBER_ADVENTURES as nov } from '../src/scenarios/weeklyNovemberBatch';
import { WEEKLY_NOV08_ADVENTURES as d8 } from '../src/scenarios/weeklyNov08Batch';
import { WEEKLY_NOV15_ADVENTURES as d15 } from '../src/scenarios/weeklyNov15Batch';
import { WEEKLY_NOV22_ADVENTURES as d22 } from '../src/scenarios/weeklyNov22Batch';
import { WEEKLY_NOV29_ADVENTURES as d29 } from '../src/scenarios/weeklyNov29Batch';
const dir='docs/audits/deep-dive-2026-12-02';
mkdirSync(dir,{recursive:true});
const write=(name:string,data:unknown)=>writeFileSync(dir+'/'+name,JSON.stringify(data)+'\n');
export function collect() {
const recent=[...oct,...nov,...d8,...d15,...d22,...d29];
const cohort=(id:string)=>oct.some(s=>s.id===id)?'2026-10-21':nov.some(s=>s.id===id)?'2026-11-02':recent.some(s=>s.id===id)?'2026-12-01':'historical861';
const report=analyzeScenarioLibrary(SCENARIOS);
const effects:any[]=[], requirements:any[]=[];
function scan(value:any,path:string,scenario:any) {
 if(!value||typeof value!=='object')return;
 for(const [k,v] of Object.entries(value)) {
  if(v && (k==='effects'||k==='successEffects'||k==='failureEffects'))effects.push({id:scenario.id,path:path+'.'+k,value:v});
  if(v && (k==='requirements'||k==='selectionRequirements'))requirements.push({id:scenario.id,path:path+'.'+k,value:v});
  scan(v,path+'.'+k,scenario);
 }
}
SCENARIOS.forEach(s=>scan(s,'',s));
const effectRefs=(pred:(v:any)=>boolean)=>effects.filter(r=>pred(r.value)).map(({id,path,value})=>({id,path,value}));
const requirementRefs=(pred:(v:any)=>boolean)=>requirements.filter(r=>pred(r.value)).map(({id,path,value})=>({id,path,value}));
const rows=report.rows.map(row=>{
 const s=SCENARIOS.find(s=>s.id===row.id)!;
 const scenes=Object.values(s.scenes), choices=scenes.flatMap(n=>n.choices);
 const es=effects.filter(r=>r.id===s.id);
 return {...row,cohort:cohort(s.id),choices:choices.length,endings:scenes.filter(n=>n.ending).map(n=>({id:n.id,ending:n.ending,qualification:n.completionQualification??'default'})),variants:scenes.reduce((a,n)=>a+(n.textVariants?.length??0),0),randomSelections:s.runRandomSelections??[],writes:Object.fromEntries(['money','gainItems','gainSupplies','knowledge','knowledgeEntries','lore','historyFlags','gainContacts','gainFavors','gainOwnedAssets','repairItems','damageItems','breakItems'].map(k=>[k,es.filter(r=>r.value[k]!==undefined).length]))};
});
write('registry.json',{method:'Static declarations, overlapping metadata; references do not prove reachable acquisition or meaningful utility.',rows:rows.map(({metadata,...r})=>({...r,depth:metadata.depthClass,risk:metadata.riskTier,settings:metadata.settings,roles:metadata.playerRoles,activities:metadata.activities,fantasy:metadata.fantasyDensity,combat:metadata.combat,season:metadata.availability.season})),distributions:report.distributions,validation:validateScenarioRegistry(SCENARIOS)});
const compact=(r:any)=>r.map(({id,path}:any)=>({id,path}));
write('gear-matrix.json',Object.values(ITEMS).filter(i=>inventoryClass(i.id)==='GEAR').map(item=>({...item,acquisition:compact(effectRefs(e=>e.gainItems?.includes(item.id)||e.replaceItems?.some((x:any)=>x.newItemId===item.id))),use:compact(requirementRefs(r=>['items','usableItems','anyUsableItems','gear','usableGear','anyItems','temporaryEquipment'].some(k=>r[k]?.includes(item.id)))),condition:compact(effectRefs(e=>['damageItems','breakItems','repairItems'].some(k=>e[k]?.includes(item.id)))),upgrades:compact(effectRefs(e=>e.addItemUpgrades?.some((x:any)=>x.itemId===item.id)))})));
write('knowledge-matrix.json',Object.values(KNOWLEDGE_FACTS).map(f=>({...f,acquisition:compact(effectRefs(e=>e.knowledgeEntries?.some((x:any)=>x.id===f.id)||e.knowledge?.includes(f.text))),application:compact(requirementRefs(r=>r.knowledgeKeys?.includes(f.id)||r.knowledge?.includes(f.text)||r.knowledgeSources?.[f.id]))})));
write('continuity-references.json',{historyAcquisition:compact(effectRefs(e=>e.historyFlags?.length)),historyUse:compact(requirementRefs(r=>r.historyFlags?.length)),loreAcquisition:compact(effectRefs(e=>e.lore?.length)),loreUse:compact(requirementRefs(r=>r.lore?.length)),contacts:compact(effectRefs(e=>e.gainContacts?.length)),contactUse:compact(requirementRefs(r=>r.contacts?.length)),favors:compact(effectRefs(e=>e.gainFavors?.length)),favorUse:compact(requirementRefs(r=>r.favors?.length)),favorConsumption:compact(effectRefs(e=>e.consumeFavors?.length))});
write('warnings.json',{method:'Analyzer advisories; unreviewed full-library pairs remain E, not confirmed defects.',fullCounts:{similarity:report.similarityWarnings.length,structural:report.structuralWarnings.length},similarity:report.similarityWarnings.filter(w=>recent.some(s=>s.id===w.firstId||s.id===w.secondId)),structural:report.structuralWarnings.filter(w=>recent.some(s=>s.id===w.firstId||s.id===w.secondId)),cohorts:Object.fromEntries([['oct21',oct],['nov2',nov],['dec1',[...d8,...d15,...d22,...d29]],['new46',recent]].map(([name,list]:any)=>{const a=analyzeScenarioLibrary(list);return[name,{similarity:a.similarityWarnings,structural:a.structuralWarnings,content:auditContentQuality(list)}]}))});
// Source is reviewed in its canonical modules; do not store a redundant source dump.
write('summary.json',{registry:SCENARIOS.length,scenes:rows.reduce((a,r)=>a+r.sceneCount,0),choices:rows.reduce((a,r)=>a+r.choices,0),gear:Object.values(ITEMS).filter(i=>inventoryClass(i.id)==='GEAR').length,carryableGear:Object.values(ITEMS).filter(i=>inventoryClass(i.id)==='GEAR'&&i.carryable).length,knowledge:Object.keys(KNOWLEDGE_FACTS).length,similarityWarnings:report.similarityWarnings.length,structuralWarnings:report.structuralWarnings.length,cohortCounts:Object.fromEntries(['historical861','2026-10-21','2026-11-02','2026-12-01'].map(c=>[c,rows.filter(r=>r.cohort===c).length])),effectOpportunityScenarios:Object.fromEntries(['money','gainItems','gainSupplies','knowledgeEntries','lore','historyFlags','gainContacts','gainFavors','repairItems','damageItems','breakItems'].map(k=>[k,new Set(effects.filter(r=>r.value[k]!==undefined).map(r=>r.id)).size]))});
console.log('CENSUS_WRITTEN',dir);
}
