/* Phase 2 of the Neon Defense balance plan (Keith, Dec 24 2026: "Start Phase 2"). The target power curve: the power rating an average player has
   when they first reach each level, and a careful player at 1.2 times that income, worked out from the economy model (tests/sim/lib.mjs: crystal drops,
   today's upgrade prices and line lengths, cheapest line first) for each second weapon beside the mortar. Every level is built to be beaten at the
   average player's power with about half the base left, and to be comfortable at the careful player's.
   Run: node tests/sim/power-curve.mjs          prints the curve
        node tests/sim/power-curve.mjs --write  rewrites tests/sim/power-curve.json (commit it with the price or economy change that moved it). Needs jsdom. */
import fs from 'fs';
import { REPO, boot, econ } from './lib.mjs';
export async function curve(){
  const B=await boot(); if(!B) return null; const {R}=B, E=econ(R);
  const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average, f=A.income||1.7, CAREFUL=1.2, bias=A.bias||null;   /* build 309: turret-first spending */
  const out={about:'Target power by level (game power rating). average: first clears at income x'+f+'; careful: x'+(f*CAREFUL).toFixed(2)+'. By the base defense chosen once the account level allows it (one slot until elite; the mortar before that); target = the mean of the three.',levels:{}};
  for(let n=1;n<=(R.LEVELS||25);n++){ const row={}; let sa=0, sc=0;
    for(const w2 of ['rail','laser','cryo']){ const a=E.loadoutFor(n,f,w2,bias), c=E.loadoutFor(n,f*CAREFUL,w2,bias); const pa=E.power(a.lv,a.own), pc=E.power(c.lv,c.own); row[w2]=[pa,pc]; sa+=pa; sc+=pc; }
    out.levels[n]={average:Math.round(sa/3),careful:Math.round(sc/3),byWeapon:row}; }
  return out;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const c=await curve(); if(!c){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
  if(process.argv.includes('--write')){ fs.writeFileSync(REPO+'/tests/sim/power-curve.json',JSON.stringify(c,null,1)+'\n'); console.log('wrote tests/sim/power-curve.json'); }
  for(const n in c.levels){ const r=c.levels[n]; console.log(`L${n} average ${r.average} careful ${r.careful} | rail ${r.byWeapon.rail.join('/')} laser ${r.byWeapon.laser.join('/')} cryo ${r.byWeapon.cryo.join('/')}`); }
  process.exit(0);
}
