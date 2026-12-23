/* Keith's balance rules (GAME-RULES.md), checked on the real game in jsdom. Runs on every push to testing (Rules check workflow).
   1. The static twist limits (tests/rules-static.mjs).
   2. On every normal level, the health a twist adds is no more than its softened effect (catches a new multiplier anywhere in the code path).
   3. Dec 20 2026, Keith: twists must not exceed the average player's power. Dec 23 2026: healing and self-repair may give back at most a fifth of the damage dealt. The average player (tests/sim/players.json, tuned from real runs)
      plays each level it has real gear for: it must win at least 8 of 10 runs.
   Needs jsdom (npm i jsdom). Run: node tests/rules.test.mjs */
import { execFileSync } from 'child_process'; import fs from 'fs'; import assert from 'assert';
import { REPO, boot, play } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
await t('static twist limits', async()=>{ execFileSync(process.execPath,[REPO+'/tests/rules-static.mjs',REPO],{stdio:'pipe'}); });
const B=await boot(); if(!B){ console.log('SKIP the rest: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
await t('no level gives its twist more health than the softened twist', async()=>{
  const bad=[];
  for(let lv=1;lv<=25;lv++){ R.startLevel(lv,'belt',false); const G=R.G, p=G.prof||{}; if(!p.mut) continue;
    const cap=(p.mut==='armored'?1.15:p.mut==='swift'?0.925:p.mut==='dense'?0.9:1)*(p.mut2==='swift'?0.925:1);
    if((G.mutHp||1)>cap+1e-9) bad.push(`level ${lv} (${p.mut}${p.mut2?'+'+p.mut2:''}) twist health x${(G.mutHp||1).toFixed(3)} > x${cap}`); }
  assert.deepEqual(bad,[],bad.join('; '));
});
const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
for(const lvl of Object.keys(A.gear||{})){ const g=A.gear[lvl];
  await t(`average player clears level ${lvl} at least 8 of 10 times`, async()=>{
    const out=[]; let hl=0, dealt=0; for(let s=1;s<=10;s++){ out.push(play(w,R,+lvl,g.lv,g.lo,s,A,false)); const rl=R.G.rl||{}; hl+=(rl.hl||0)+(rl.rg||0); for(const k in (rl.wd||{})) dealt+=rl.wd[k]; }
    const share=dealt>0?hl/dealt:0; console.log(`  level ${lvl}: healing and self-repair give back ${Math.round(share*100)}% of damage dealt`);
    assert(share<=0.2,`level ${lvl}: healing and self-repair give back ${Math.round(share*100)}% of the damage dealt (more than a fifth). Twist effect and squad design come first (GAME-RULES.md): fix the squads, not the band value.`);
    const wins=out.filter(o=>o.won).length; console.log(`  level ${lvl}: ${wins}/10 wins, waves ${out.map(o=>o.wave).join(',')}`);
    assert(wins>=8,`level ${lvl}: the average player won ${wins}/10 (needs 8). Lower its LVBAL band value or the twist, never add twist health.`);
  });
}
console.log('All '+n+' passed'); process.exit(0);
