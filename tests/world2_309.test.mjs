/* Build 309 world 2 (Keith, Dec 26 2026): a frozen ring world with twin suns and a stem city, a biological mob set that is cold-adapted (the cryo gun only
   slows it), weak to heat, spreads burns through packs and regrows unless burning, and six world mechanics on the agreed rollout. Ships on testing.
   Needs jsdom. Run: node tests/world2_309.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const lvl=(k)=>{ R.P.world='rime'; R.P.own={belt:true,rime:true}; R.P.prog={belt:{best:25,sel:25,perf:{},eclr:{},stars:{}},rime:{best:25,sel:k,perf:{},eclr:{},stars:{}}};
  R.startLevel(k,'rime',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const run=s=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
await t('world 2 ships on testing as the second world', async()=>{ assert.equal(R.SHIP_WORLDS,2); assert.equal(R.WORLDS[1].id,'rime'); assert(R.WORLDS[1].bal); assert.equal(R.SKIN.rime.swarm.n,'Ring mite'); });
await t('the rollout: two always-on mechanics, at most two others, breathers plain, ring shadows never with molting', async()=>{
  const M=R.W2MECH; for(let k=1;k<=25;k++){ const m=M[k]||[]; assert(m.length<=2,'level '+k); assert(!(m.includes('shadow')&&m.includes('molt')),'level '+k); }
  assert.deepEqual([...M[11]],[]); assert.deepEqual([...M[21]],[]); for(let k=1;k<=4;k++) assert.deepEqual([...M[k]],[]);
  assert(M[5].includes('molt')&&M[8].includes('food')&&M[12].includes('harvest')&&M[16].includes('shadow')); for(let k=1;k<16;k++) assert(!M[k].includes('shadow'));
  for(let k=1;k<5;k++) assert(!M[k].includes('molt')); for(let k=1;k<8;k++) assert(!M[k].includes('food')); for(let k=1;k<12;k++) assert(!M[k].includes('harvest'));
});
await t('its mobs are living: they regrow unless burning, the cryo gun only slows them, heat hurts them more', async()=>{
  const G=lvl(3); const e=R.spawn('swarm',200,200); assert(e.w2); assert(e.regen>0);
  R.cryoChill(e,1); assert(!(e.frz>0.31),'no freeze'); assert(e.chl>0,'slowed');
  const a=R.spawn('invader',100,150,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:1,rush:1,bt:0},col:0,row:0}); a.hp=a.maxhp=1000; G.sunW=false; R.hurt(a,10,'e',false,0,'laser'); const heat=1000-a.hp; a.hp=1000; R.hurt(a,10,'e',false,0,'chain'); const plain=1000-a.hp; assert(heat>plain*1.05,'heat '+heat+' vs '+plain);
});
await t('twin suns: the cycle turns warm and cold every 30 seconds', async()=>{ const G=lvl(2); run(1); const s0=G.sunW; run(31); assert.notEqual(G.sunW,s0); });
await t('living city: a clean wave grows a pod that adds turret damage', async()=>{ const G=lvl(2); G.pods=0; G.w2hp=G.hp; R.w2Wave(2); assert.equal(G.pods,1); G.hp-=5; R.w2Wave(3); assert.equal(G.pods,1,'a hit wave grows nothing'); });
await t('molting only from level 5: a long-lived mob cocoons and comes out bigger', async()=>{
  let G=lvl(3); let e=R.spawn('swarm',200,100); e.vy=0; e.hp=e.maxhp=100; run(R.W2_MOLT_T+1); assert(!e.molted,'not before level 5');
  G=lvl(6); e=R.spawn('tender',200,100); e.vy=0; e.hp=e.maxhp=1000; e.regen=0; const m0=e.maxhp; run(R.W2_MOLT_T+2.5); assert(e.molted); assert(e.maxhp>m0);
});
await t('food chain from level 8: a beetle eats a mite next to it and grows', async()=>{
  const G=lvl(9); const p=R.spawn('brute',200,120); p.vy=0; const m0=p.maxhp; const q=R.spawn('swarm',205,125); q.vy=0; run(0.2); assert(q.dead); assert(p.maxhp>m0); assert.equal(p.meals,1);
});
await t('biomass from level 12: kills drop blobs, a turret round catches them, five release a heat bloom', async()=>{
  const G=lvl(13); G.bio=[]; G.bioN=0; for(let i=0;i<4;i++){ const e=R.spawn('swarm',200,200); R.killEnemy(e,true); } assert.equal(G.bio.length,1);
  G.bioN=4; const bb={x:G.bio[0].x,y:G.bio[0].y,vx:0,vy:0,dmg:1,hits:[]}; G.bullets.push(bb); const m=R.spawn('swarm',100,100); R.w2Tick(0.05); G.bullets.splice(G.bullets.indexOf(bb),1); assert.equal(G.bioN,0,'bloom'); assert(m.dead||m.ign,'the bloom burns');
});
await t('ring shadows only on their levels, and the world draws without errors', async()=>{
  let G=lvl(16); run(2); assert(G.shY!==undefined); R.render(1/30); G=lvl(6); run(2); assert.equal(G.shY,undefined);
  for(const k of [1,5,10,12,16,20,25]){ lvl(k); R.startWave(1); for(let i=0;i<20*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); if(i%6===0) R.render(1/30); } }
  assert.deepEqual(errs,[]);
});
await t('for testing, world 2 opens once world 1 level 20 is cleared (temporary, Keith Dec 26 2026)', async()=>{
  assert.equal(R.W2_TEST_OPEN,20); R.P.prog={belt:{best:19,sel:19,perf:{},eclr:{},stars:{}}}; assert(!R.worldOpen(1),'closed at 19');
  R.P.prog.belt.best=20; assert(R.worldOpen(1),'open at 20');
});
console.log('All '+n+' passed'); process.exit(0);
