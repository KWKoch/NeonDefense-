/* Build 269 diagnosis (temporary): the average player on level 18 over many seeds, with each retro touch on or off.
   Run: node tests/sim/retro-diag.mjs [seeds] */
import fs from 'fs';
import { REPO, boot, play } from './lib.mjs';
const N=+(process.argv[2]||30);
const B=await boot(); if(!B){ console.log('SKIP: jsdom'); process.exit(0); }
const {w,R}=B; const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
const P0={rush:R.FORM.rush,p:R.BONUS.p};
const cfg={ off:{retro:false,rush:0,p:0}, on:{retro:true,rush:P0.rush,p:P0.p}, noRush:{retro:true,rush:0,p:P0.p}, noCourier:{retro:true,rush:P0.rush,p:0}, noRetro:{retro:false,rush:P0.rush,p:P0.p} };
const ONLY=process.argv[3];
for(const lvl of Object.keys(A.gear||{})){ if(ONLY&&lvl!==ONLY) continue; const g=A.gear[lvl];
  for(const [name,c] of Object.entries(cfg)){
    R.retroSet(c.retro,false); R.FORM.rush=c.rush; R.BONUS.p=c.p;
    let wins=0, hp=0, cour=0, chunks=0; for(let s=1;s<=N;s++){ const o=play(w,R,+lvl,g.lv,g.lo,s,A,false); if(o.won){ wins++; hp+=o.hp; } const rl=R.G.rl||{}; cour+=rl.bs||0; }
    /* runs that lost: seed list */
    console.log(`level ${lvl} ${name.padEnd(12)} wins ${wins}/${N} (${Math.round(100*wins/N)}%), avg base left on wins ${wins?Math.round(hp/wins):0}%, couriers hit ${cour}`);
  }
}
process.exit(0);
