/* Build 400 (Keith, Dec 30 2026: "Move them up"): named bosses hold 40% down the screen the player sees on any phone height (from -TOPX to the bottom of
   the field), not 40% of the base field. On a standard screen nothing moves. Needs jsdom. Run: node tests/bosshome400.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
const bossFight=(lv)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.P.own={belt:true};
  R.startLevel(lv,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
await t('a standard screen keeps the old spot', async()=>{ R.TOPX=0; assert.equal(R.bossHomeY(),R.BOSS_HOME); });
await t('on a tall phone the anchored bosses hold 40% down the visible screen', async()=>{
  for(const TOP of [200,420]){ R.TOPX=TOP; const want=-TOP+(800+TOP)*0.4; assert(Math.abs(R.bossHomeY()-want)<1);
    for(const lv of [30,40,70]){ const G=bossFight(lv), b=G.boss; tick(18); b.hp=b.maxhp; assert(Math.abs(b.y-R.bossHomeY())<30,b.bk+' at '+Math.round(b.y)+', want '+R.bossHomeY()+' ('+TOP+')'); assert(b.y+b.r<R.OZ_Y,'above the line'); } }
  R.TOPX=0; });
console.log('bosshome400: '+n+' passed'); process.exit(0);
