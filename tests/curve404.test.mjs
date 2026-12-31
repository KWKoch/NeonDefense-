/* Build 404 (Keith, Dec 31 2026: "Ensure that no level ever spikes like that ... We want a progressive difficulty curve that is winnable"): every level 6-80
   is played by the average player (tests/sim/players.json, gear from tests/sim/lib.mjs econ; mortar, laser, cryo and rail paths, 10 runs each; levels 15-20
   with the mixed build, as in rules.test.mjs) and must win inside its band on the approved curve:
     chapters 1-3: normal 60-100% (aim 75%), breathers 11 and 21 80-100%, soft walls 15 and 25 and boss levels 10, 20, 30 30-80%;
     chapters 4-8: normal 30-80% (aim 55%), breathers 60-100%, soft walls 20-60%, boss walls 10-50%. Level 18 is Keith's mortar wall (Dec 28 2026; a
     turret-only build must lose there, rules.test.mjs) and plays in the wall band 30-80%.
   A level whose health or head count jumps against its neighbours falls out of its band and fails here. Levels 24, 26 and 28 had 2 to 4 times the toughness
   of their neighbours from build 340 to 403 and nothing checked them. The runs are seeded, so a failure repeats locally.
   Run: node tests/curve404.test.mjs [shard 0-3 | a list like 7,11,18]   (none = all levels). Needs jsdom. */
import fs from 'fs'; import assert from 'assert';
import { REPO, boot, play, econ } from './sim/lib.mjs';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average; const E=econ(R);
export const BAND=n=>n===18?['mortar wall',0.3,0.8]:n%10===1?(n<=30?['breather',0.8,1]:['breather',0.6,1]):n%10===0?(n<=30?['boss level',0.3,0.8]:['boss wall',0.1,0.5]):n%10===5?(n<=30?['soft wall',0.3,0.8]:['soft wall',0.2,0.6]):n<=30?['normal',0.6,1]:['normal',0.3,0.8];
const MIX=n=>n>=15&&n<=20;
const shard=process.argv[2]; const levels=[]; for(let n=6;n<=R.LEVELS;n++) if(shard===undefined||(shard.includes(',')?shard.split(',').map(Number).includes(n):n%4===+shard)) levels.push(n);
const bad=[];
for(const n of levels){ const seen=new Set(), gs=[]; for(const p of ['mortar','laser','cryo','rail']){ const g=E.loadoutFor(n,A.income,p,MIX(n)?null:A.bias); const k=JSON.stringify(g.lv)+g.own; if(!seen.has(k)){ seen.add(k); gs.push(g); } }
  let W=0,T=0; const per=[]; for(const g of gs){ let ww=0; for(let s=1;s<=10;s++){ T++; if(play(w,R,n,g.lv,g.own,s,A,false).won){ W++; ww++; } } per.push(g.own.join('+')+' '+ww+'/10'); }
  const [kind,lo,hi]=BAND(n), wr=W/T, ok=wr>=lo-1e-9&&wr<=hi+1e-9;
  console.log(`${ok?'PASS':'FAIL'} level ${n} (${kind}) ${W}/${T} = ${Math.round(wr*100)}%, band ${Math.round(lo*100)}-${Math.round(hi*100)}% | ${per.join(', ')}`);
  if(!ok) bad.push(`level ${n} (${kind}) ${Math.round(wr*100)}%, band ${Math.round(lo*100)}-${Math.round(hi*100)}%`); }
assert.deepEqual(bad,[],'Off the difficulty curve (retune the LVBAL band, never a lone spike): '+bad.join('; '));
console.log(`curve404: ${levels.length} levels on the curve`); process.exit(0);
