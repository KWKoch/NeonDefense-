/* Build 313 (Keith, Dec 26 2026: one world of 80 levels, "a better mix of all mobs we like so far"; "Elite opens one chapter at a time from 30, and endless
   opens at 25"). The Brood (built as world 2 in build 309) live in the Belt now: they scout from level 31, their creatures ride the engine mobs whose jobs
   they mirror, and their traits and mechanics follow the level plan. Needs jsdom. Run: node tests/brood313.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const lvl=(k,el)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:k,perf:{},eclr:{},stars:{}}};
  R.startLevel(k,'belt',!!el); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const run=s=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
await t('one world of 80 levels in eight chapters, a boss on every chapter end, breathers on x1', async()=>{
  assert.equal(R.LEVELS,80); assert.equal(R.WORLDS.length,1); for(let c=1;c<=8;c++) assert(R.isBoss(10*c),'boss on '+10*c);
  assert.deepEqual(Object.keys(R.BOSS_OF.belt).map(Number),[10,20,30,40,50,60,70,80]);   /* build 342: level 5 is no longer a boss */ assert.equal(R.BOSS_OF.belt[70],'idr');
  for(let k=1;k<=80;k++) if(k>10) assert(R.BELT_PLAN[k]&&R.BELT_PLAN[k].t,'plan for '+k);
});
await t('the scale is stretched: level 40 stands where old level 25 stood, level 80 at old step 90; structural formulas cap at 50', async()=>{
  assert.equal(R.DL(40),50); assert.equal(R.DL(80),90); assert.equal(R.DL(5),5); assert.equal(R.DX(80),50); assert.equal(R.CH(31),4); assert.equal(R.CH(80),8);
  assert(Math.abs(R.chapPay(11)-0.92)<1e-9); assert(Math.abs(R.chapPay(80)-Math.pow(0.92,7))<1e-9); assert.equal(R.chapPay(10),1);
});
await t('Brood creatures arrive on their planned levels only; they mirror their engine mobs and carry the traits', async()=>{
  for(let k=1;k<=31;k++){ const p=R.BELT_PLAN[k]||{}; assert(!p.b&&!p.i,'no Brood before 32 (level '+k+')'); }
  assert(R.BELT_PLAN[32].b.egg); assert(R.BELT_PLAN[34].b.dart); assert(R.BELT_PLAN[38].b.leech); assert(R.BELT_PLAN[42].b.invader); assert(R.BELT_PLAN[44].b.tender); assert(R.BELT_PLAN[46].b.rock); assert(R.BELT_PLAN[48].b.brute);
  const G=lvl(41); const e=R.spawn('swarm',200,200,{brood:true}); assert.equal(e.brood,'mite'); assert(e.w2); assert(e.regen>0);
  R.cryoChill(e,1); assert(!(e.frz>0.31),'cryo only slows them'); assert(e.chl>0);
  const a=R.spawn('invader',100,150,{brood:true,form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:1,rush:1,bt:0},col:0,row:0}); assert.equal(a.brood,'ray');
  const s=R.spawn('egg',200,100,{brood:true}); assert.equal(s.brood,'sac');
  const r=R.spawn('rock',220,100); assert(!r.brood&&!r.w2,'a plain Reaver meteor stays a Reaver');
});
await t('chapter 7 has no infested faction any more (build 337: one invading force, four mob types)', async()=>{
  const G=lvl(61); G.wave=1; G.prof=R.profileFor(R.WORLDS[0],61,false); const e=R.spawn('invader',100,150,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:1,rush:1,bt:0},col:0,row:0}); assert(!e.inf,'no infested faction (build 337)'); assert(!e.w2,'a mech invader has no living traits');
});
await t('mechanics follow the plan: molting from 42, food from 52, biomass from 55, shadows in chapter 8 never with molting; breathers plain', async()=>{
  const M=R.BMECH; for(let k=1;k<=80;k++){ const m=M[k]||[]; assert(m.length<=2,'level '+k); assert(!(m.includes('shadow')&&m.includes('molt')),'level '+k);
    if(k%10===1) assert.equal(m.length,0,'breather '+k); if(k<42) assert.equal(m.length,0,'level '+k); if(k<52) assert(!m.includes('food')); if(k<55) assert(!m.includes('harvest')); if(k<71) assert(!m.includes('shadow')); }
});
await t('molting: a long-lived Brood creature cocoons and comes out bigger (from 42)', async()=>{
  lvl(45); const e=R.spawn('brute',200,100,{brood:true});   /* build 337: a crust beetle; the lantern jelly is ethereal now and does not molt */ e.vy=0; e.hp=e.maxhp=1000; e.regen=0; const m0=e.maxhp; run(R.W2_MOLT_T+2.5); assert(e.molted); assert(e.maxhp>m0);
});
await t('food chain: in chapter 6 a beetle eats a Reaver swarm next to it and grows', async()=>{
  lvl(53); const p=R.spawn('brute',200,120,{brood:true}); p.vy=0; const m0=p.maxhp; const q=R.spawn('swarm',205,125,{brood:false}); q.vy=0; run(0.2); assert(q.dead); assert(p.maxhp>m0);
});
await t('the twin-sun cycle runs from 51, not before', async()=>{ let G=lvl(45); run(1); assert.equal(G.sunW,undefined); G=lvl(55); run(1); const s0=G.sunW; run(31); assert.notEqual(G.sunW,s0); });
await t('the Infested Dreadnought fights as the Dreadnought, and a lost plate regrows unless the hull burns', async()=>{
  const G=lvl(70); const b=R.spawn('boss',300,220,{bk:'idr'}); G.boss=b; b.y=220; b.armed=1; R.bossInit(b); assert.equal(b.plates,3); assert(b.brd); assert(b.inf);
  b.plates=2; b.wind=0; for(let i=0;i<22*30;i++){ R.bossAI(b,1/30); } assert.equal(b.plates,3,'regrown'); assert.equal(b.rgN,1);
});
await t('gates: endless at 25, the slot buy at 25, the slot earned at 40, talents at 31 and 61, weapons by account level 1/8/15/24', async()=>{
  assert.equal(R.ENDLESS_OPEN,25); assert.equal(R.SLOT2_BUY_LV,25); assert.deepEqual(Object.assign({},R.WACCT),{mortar:1,laser:1,cryo:15,rail:24}); assert.equal(R.TN2_LV,31); assert.equal(R.TN3_LV,61);
  R.P.prog={belt:{best:39,sel:1,perf:{},eclr:{},stars:{}}}; assert(!R.slot2Earned()); R.P.prog.belt.best=40; assert(R.slot2Earned());
});
await t('elite opens a chapter at a time from 30', async()=>{
  const pr={best:29,perf:{1:true,11:true,12:true},eclr:{}}; assert(!R.eliteOk(1,pr),'not before 30'); pr.best=30; assert(R.eliteOk(1,pr)); assert(!R.eliteOk(11,pr),'chapter 2 needs elite 10');
  pr.eclr[10]=true; assert(R.eliteOk(11,pr)); assert(!R.eliteOk(2,pr),'still needs its perfect clear'); pr.perf[31]=true; pr.best=35; pr.eclr[30]=true; assert(!R.eliteOk(31,pr),'chapter 4 needs level 40 beaten'); pr.best=40; assert(R.eliteOk(31,pr));
});
await t('the Brood draw and play without errors across the arc', async()=>{
  for(const k of [32,42,50,55,61,70,73,80]){ lvl(k); R.startWave(1); for(let i=0;i<15*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); if(i%6===0) R.render(1/30); } }
  assert.deepEqual(errs,[]);
});
console.log('All '+n+' passed'); process.exit(0);
