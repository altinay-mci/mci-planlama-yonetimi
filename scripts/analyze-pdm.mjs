import {readFileSync,writeFileSync} from 'node:fs';
import {buildPdmPlan} from './pdm-model.mjs';
const plan=buildPdmPlan(JSON.parse(readFileSync('.local/pdm-extract.json','utf8')));
writeFileSync('.local/pdm-import-analysis.json',JSON.stringify(plan.summary,null,2));
console.log(JSON.stringify({...plan.summary,duplicateIdentities:plan.summary.duplicateIdentities.length},null,2));
