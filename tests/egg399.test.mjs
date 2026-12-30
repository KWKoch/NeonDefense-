/* Build 399 (Keith, Dec 30 2026: "check the egg sac hatch timing or the health. Last partial run none lived to hatch"; "Build it and sweep"). Mobs that
   stop in the upper field stop at a height measured from the top of the screen the player sees (-TOPX), so a tall phone doesn't make them fall hundreds of
   pixels under fire first: the egg sac (EGG_STOP), the Carrier drop ship (DROP_STOP) and the classic Mothership. The egg sac hatches its first pair
   EGG_FIRST after it stops, and the hatchlings start at the sac. Needs jsdom. Run: node tests/egg399.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
const field=(lv)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.P.own={belt:true}; R.startLevel(lv,'belt',false); const G=R.G; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); }
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; return G; };
const step=()=>{ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); };
const shield=(G,e)=>{ e.hp=e.maxhp=1e9; return e; };
await t('the egg sac stops EGG_STOP below the top of the screen on any height, hatches its first pair EGG_FIRST later, at the sac', async()=>{
  assert(R.EGG_FIRST<=0.5,'first hatch soon after stopping');
  for(const TOP of [0,420]){ R.TOPX=TOP; const G=field(21); R.MAN.ai=false; const e=shield(G,R.spawn('egg',300,-30,{}));
    let s=0, stopT=null, hatchT=null, hatchY=null; const seen=new Set();
    while(s<30*30&&hatchT===null){ step(); s++; if(e.dead) break; if(stopT===null&&e.y>=R.EGG_STOP-TOP) stopT=s/30;
      for(const o of G.enemies) if(o.type==='hatch'&&!seen.has(o)){ seen.add(o); if(hatchT===null){ hatchT=s/30; hatchY=o.y; } } }
    assert(stopT!==null,'it stops ('+TOP+')'); assert(Math.abs(e.y-(R.EGG_STOP-TOP))<30,'stopped near the screen top: y '+e.y.toFixed(0)+' screen top '+(-TOP));
    assert(hatchT!==null&&hatchT-stopT<=R.EGG_FIRST+0.1,'first pair '+(hatchT-stopT).toFixed(2)+' s after stopping');
    assert(Math.abs(hatchY-(e.y+e.r))<20,'hatchlings start at the sac, y '+hatchY.toFixed(0)+' vs sac '+e.y.toFixed(0)); }
  R.TOPX=0; });
await t('the Carrier drop ship settles DROP_STOP below the top of the screen on any height', async()=>{
  for(const TOP of [0,420]){ R.TOPX=TOP; const G=field(21); const e=shield(G,R.spawn('drop',300,-30,{})); let s=0; while(s<30*25&&e.y<R.DROP_STOP-TOP-1){ step(); s++; }
    for(let i=0;i<30;i++) step(); assert(e.y<R.DROP_STOP-TOP+15,'drop ship in high orbit ('+TOP+'): y '+e.y.toFixed(0)); }
  R.TOPX=0; });
console.log('egg399: '+n+' passed'); process.exit(0);
