/* Keith's balance rules (GAME-RULES.md), checked on the real game in jsdom. Runs on every push to testing (Rules check workflow).
   1. The static twist limits (tests/rules-static.mjs).
   2. On every normal level, the health a twist adds is no more than its softened effect (catches a new multiplier anywhere in the code path).
   3. Dec 20 2026, Keith: twists must not exceed the average player's power. Dec 23 2026: healing and self-repair may give back at most a fifth of the damage dealt. The average player (tests/sim/players.json, tuned from real runs)
      plays each level it has real gear for: it must win at least 8 of 10 runs.
   4. Dec 26 2026, Keith ("Build all of tonight's updates", the turret-first retune; build 313, 80 levels): levels are tuned for the turret-first average player on the model's gear
      (tests/sim/lib.mjs econ, players.json bias). Checked levels and their bands, 10 runs per base defense choice: easy levels 3-5 win at least 9 in 10;
      normal levels win at least 6 in 10 (target about 3 in 4 with half the base or more left); breathers 11 and 21 at least 8 in 10; soft walls 10, 15, 20
      between 3 and 8 in 10 (target about half); the hard wall 25 between 1 and 5 in 10 (target about 1 in 4). The wide bands allow for 30-run noise.
   Needs jsdom (npm i jsdom). Run: node tests/rules.test.mjs */
import { execFileSync } from 'child_process'; import fs from 'fs'; import assert from 'assert';
import { REPO, boot, play, econ } from './sim/lib.mjs';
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
/* build 313 (Keith, Dec 26 2026: one world of 80 levels, "slower progression"; the plan's aims): chapters 1-3 as before (normal about 3 in 4, breathers 11 and 21
   about 9 in 10, soft walls 15 and 25 and the bosses 10, 20 and 30 about half); from chapter 4 about two tries a level (normal between 3 and 8 in 10,
   breathers at least 6 in 10, soft walls between 2 and 6 in 10), and the boss walls from 40 between 1 and 5 in 10 (about five tries). */
const E=econ(R), BAND=n=>n<=5?['easy',0.9,1]:n%10===1?(n<=30?['breather',0.8,1]:['breather',0.6,1]):n%10===0?(n<=30?['boss wall',0.3,0.8]:['hard wall',0.1,0.5]):n%10===5?(n<=30?['soft wall',0.3,0.8]:['soft wall',0.2,0.6]):n<=30?['normal',0.6,1]:['normal',0.3,0.8];
/* build 353 (Keith, Dec 28 2026: "Raise the turret upgrade costs and nerf it too so that mortar has to do more damage"; the mortar wall after rail opens):
   levels 15-20 are tuned for a mixed build (the average player buying the cheapest line, no turret bias), and a turret-only build (the turret-first
   player's gear with every weapon line at 0, as in Keith's runs) must lose there: at most 2 wins in 10. */
const MIX=n=>n>=15&&n<=20, TAB={}; for(const u of R.UPS) TAB[u.id]=u.tab;
for(const lvl of [15,18]){
  await t(`level ${lvl}: a turret-only build loses (at most 2 in 10)`, async()=>{
    const seen=new Set(), gears=[]; for(const w2 of ['mortar','laser','cryo','rail']){ const g0=E.loadoutFor(lvl,A.income,w2,A.bias), lv={}; for(const k in g0.lv) lv[k]=(TAB[k]==='turret'||TAB[k]==='base')?g0.lv[k]:0; const k=JSON.stringify(lv)+g0.own; if(!seen.has(k)){ seen.add(k); gears.push({lv,own:g0.own}); } }
    let wins=0, tot=0; for(const g of gears) for(let s=1;s<=10;s++){ const o=play(w,R,lvl,g.lv,g.own,s,A,false); tot++; if(o.won) wins++; }
    console.log(`  level ${lvl}: turret-only ${wins}/${tot} wins`);
    assert(wins/tot<=0.2+1e-9,`level ${lvl}: a turret-only build won ${wins}/${tot} (at most 2 in 10). The turret is carrying the mortar wall again: check the turret tune (TURRET_DMG_STEP, TURRET_PRICE) before the band.`);
  });
}
for(const lvl of [4,7,11,15,21,25,35,40,45,55,65]){ const [kind,lo,hi]=BAND(lvl);
  await t(`level ${lvl} (${kind}) plays in its band for the ${MIX(lvl)?'mixed-build':'turret-first'} average player`, async()=>{
    const seen=new Set(), gears=[]; for(const w2 of ['mortar','laser','cryo','rail']){ const g=E.loadoutFor(lvl,A.income,w2,MIX(lvl)?null:A.bias);   /* build 339: the mortar path too (a player who keeps the mortar) */ const k=JSON.stringify(g.lv)+g.own; if(!seen.has(k)){ seen.add(k); gears.push(g); } }
    let wins=0, tot=0; const per=[]; for(const g of gears){ let ww=0; for(let s=1;s<=10;s++){ const o=play(w,R,lvl,g.lv,g.own,s,A,false); tot++; if(o.won){ wins++; ww++; } } per.push(g.own.join('+')+' '+ww+'/10'); }
    const wr=wins/tot; console.log(`  level ${lvl}: ${wins}/${tot} wins (${per.join(', ')})`);
    assert(wr>=lo-1e-9&&wr<=hi+1e-9,`level ${lvl} (${kind}): the ${MIX(lvl)?'mixed-build':'turret-first'} average player won ${wins}/${tot}; its band is ${Math.round(lo*100)}% to ${Math.round(hi*100)}%. Retune its LVBAL band value (GAME-RULES.md, build 309 retune).`);
  });
}
console.log('All '+n+' passed'); process.exit(0);
