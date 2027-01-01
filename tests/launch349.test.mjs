/* build 349 (Keith, Dec 28 2026): mobs a boss brings in launch out of its hull on an exit path, under a beam that protects them until they are in place;
   its shots leave from the boss with a muzzle flash. Needs jsdom. Run: node tests/launch349.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B0=await boot(); if(!B0){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B0;
const bossFight=(lv)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.P.own={belt:true}; R.startLevel(lv,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.state='playing'; return G; };
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
/* build 436 (Keith, Jan 1 2027: "No Invaders are a warp class period"): the Commander's escort rows no longer launch out of its hull; like every
   invader they warp in, at their slot under it, and take no hits until they have arrived. Its shots and other drops still launch. */
await t('the Commander\'s escort rows warp in at their slots under its hull, then join the fight', async()=>{
  const G=bossFight(10), b=G.boss; tick(6); for(const e of G.enemies) if(e!==b) e.dead=true; tick(0.1); G.warps.length=0;
  b.wind=0; b.t1=0; b.st=0; b.ph=0; const before=new Set(G.enemies); tick(1/30);
  const ws=G.warps.filter(q=>q.type==='invader'); assert(ws.length>=6,'escort row warping in: '+ws.length);
  assert(!G.enemies.some(e=>!before.has(e)&&e.type==='invader'),'no escort launched out of the hull');
  for(const q of ws) assert(q.y>b.y,'its slot is below the Commander');
  tick(1.5); const esc=G.enemies.filter(e=>!before.has(e)&&e.type==='invader'&&!e.dead); assert(esc.length>=6,'escort row arrived: '+esc.length);
  for(const e of esc){ assert(e.esc===b,'counts as its escort'); assert(!e.lch,'not launched'); }
  const h1=esc[0].hp; R.hurt(esc[0],1,'k',false,false,'turret'); assert(esc[0].hp<h1||esc[0].dead,'in play once it has arrived');
});
await t('boss shots leave from the boss with a flash, then fly on', async()=>{
  const G=bossFight(10), b=G.boss; tick(6); const before=new Set(G.enemies); G.lchB=b; R.bossShoot(b,'orb',3,46,{zz:1}); G.lchB=null;
  const sh=G.enemies.filter(e=>!before.has(e)); assert.equal(sh.length,3); for(const e of sh){ assert(e.lch&&e.lch.k==='shot'); assert(Math.abs(e.y-(b.y+b.r*0.25))<1,'from the hull'); }
  const r0=G.rings.length; tick(0.05); assert(G.rings.length>r0,'muzzle flash'); tick(0.3); for(const e of sh) assert(!e.lch,'flying on its own');
});
console.log('All '+n+' passed'); process.exit(0);
