/* Build 330 (Keith, Dec 27 2026: "There are too many instances where a level initiates, or a wave finishes and then there is an abnormally long waiting
   period for the next mob"). Plays real levels with the average player and measures the longest stretch with no mob on screen (the victory moment aside).
   Before 330 level 10 had stretches of 15 s and level 1's opening row sat 70 px above the screen for 9 s. Needs jsdom. Run: node tests/gaps330.test.mjs */
import fs from 'fs'; import assert from 'assert';
import { REPO, boot, econ } from './sim/lib.mjs';
const {w,R}=await boot(); const E=econ(R); const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
function run(lvl,seed){ const g=E.loadoutFor(lvl,A.income,'laser',A.bias); R.MAN.ai=true; let s=seed*9301+lvl*49297+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done'; P.prog={belt:{best:60,sel:lvl,perf:{},eclr:{},stars:{}}}; P.world='belt'; P.slot2=1;
  P.lv=Object.assign({},g.lv); P.wown={}; for(const x of g.own) P.wown[x]=1; for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of g.own) R.toggleEquip(x);
  R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let steps=0, gap=0, worst=0, at='', first=null;
  while(steps<30*60*25&&G.state!=='won'&&G.state!=='over'){
    if(G.state==='cards'){ R.pickCard(0); continue; } if(G.state!=='playing') G.state='playing';
    R.update(1/30); steps++; if(G.vic>0) continue;
    const seen=G.enemies.some(e=>!e.dead&&e.y+e.r>0&&e.y<R.GROUND); if(seen&&first===null) first=steps/30;
    if(seen){ gap=0; } else { gap+=1/30; if(gap>worst){ worst=gap; at='wave '+G.wave; } } }
  return {worst:+worst.toFixed(1),at,first,won:G.state==='won'}; }
for(const lvl of [1,10,22,44]) await t(`level ${lvl}: no stretch over 4 s with an empty screen, and the first mob shows within 2.5 s`, async()=>{
  const r=run(lvl,1); console.log(`  level ${lvl}: longest empty screen ${r.worst} s (${r.at}), first mob on screen at ${r.first} s`);
  assert(r.first!==null&&r.first<=2.5,`level ${lvl}: first mob on screen at ${r.first} s`); assert(r.worst<=4,`level ${lvl}: ${r.worst} s with nothing on screen at ${r.at}`); });
console.log('All '+n+' passed'); process.exit(0);
