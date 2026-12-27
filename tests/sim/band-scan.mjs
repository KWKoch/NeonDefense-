/* Temporary: the rules check's level bands in jsdom, at several head counts. */
import fs from 'fs';
import { REPO, boot, play, econ } from './lib.mjs';
const {w,R}=await boot(); const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average; const E=econ(R);
const base=Object.assign({},R.LVCNT);
const M={15:[1.08,1.12],25:[1.5,1.55,1.6,1.65],35:[1.03,1.06,1.1],45:[1.2,1.25,1.3],65:[1.17,1.2,1.25]};
for(const lvl of Object.keys(M).map(Number)){
  const seen=new Set(), gears=[]; for(const w2 of ['laser','cryo','rail']){ const g=E.loadoutFor(lvl,A.income,w2,A.bias); const k=JSON.stringify(g.lv)+g.own; if(!seen.has(k)){ seen.add(k); gears.push(g); } }
  for(const m of M[lvl]){ R.LVCNT[lvl]=base[lvl]*m; let wins=0,tot=0; for(const g of gears) for(let s=1;s<=10;s++){ tot++; if(play(w,R,lvl,g.lv,g.own,s,A,false).won) wins++; }
    console.log(`SCAN ${lvl} x${m} ${wins}/${tot} cnt ${(base[lvl]*m).toFixed(4)}`); }
}
process.exit(0);
