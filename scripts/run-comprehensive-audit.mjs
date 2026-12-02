import { writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fixture=resolve(root,'src/.comprehensiveAuditTemp.test.ts');
const simulation=process.argv.includes('--simulate');
const source=simulation
 ? "import { it } from 'vitest';\nimport { simulateAudit } from '../scripts/comprehensive-simulation.audit';\nit('runs the documented exploratory audit simulation',()=>simulateAudit(),1800000);\n"
 : "import { it } from 'vitest';\nimport { collect } from '../scripts/comprehensive-deep-dive.audit';\nimport { routes } from '../scripts/comprehensive-route-coverage.audit';\nimport { benchmarkAudit } from '../scripts/comprehensive-performance.audit';\nit('regenerates audit census and route coverage',()=>{collect();routes();benchmarkAudit();},120000);\n";
writeFileSync(fixture,source,{flag:'wx'});
try {
 const result=spawnSync('npm test -- src/.comprehensiveAuditTemp.test.ts',{cwd:root,stdio:'inherit',shell:true});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
} finally { unlinkSync(fixture); }
