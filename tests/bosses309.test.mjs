/* Build 309 bosses (Keith, Dec 26 2026): a different boss for each boss level, much longer fights with phases, the boss's tactic rotates mid-fight (never
   the loadout), elite bosses add one ability each, armor breaks animate and leave visual-only debris. World 1: 10 Formation Commander, 20 Hive Carrier,
   25 Core Dreadnought; then (Keith: "We agreed on all build items") all five world 1 ideas: 5 Rock Hauler and 15 Prism Warden join them.
   World 2: 10 Ring Leviathan, 20 Hive Mother, 25 Ring Sovereign. Build 313 (one world of 80 levels): 5 Hauler, 10 Commander, 20 Warden, 30 Carrier,
   40 Dreadnought, 50 Leviathan, 60 Hive Mother, 70 Infested Dreadnought, 80 Sovereign. Needs jsdom. Run: node tests/bosses309.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const bossFight=(lv,world,elite)=>{ R.P.world=world; R.P.prog=Object.assign({belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}},{[world]:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}); R.P.own={belt:true,[world]:true};
  R.startLevel(lv,world,!!elite); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const LB=()=>{ const o={}; for(const k in R.BOSS_OF.belt) o[R.BOSS_OF.belt[k]]=+k; return o; };   /* build 342: bosses moved (Hauler 20, Hive Mother 30, Prism Warden 50, Ring Leviathan 60); tests find a boss by kind */
const carFight=(el)=>{ const o=R.BOSS_OF.belt[30]; R.BOSS_OF.belt[30]='car'; const G=bossFight(30,'belt',el); R.BOSS_OF.belt[30]=o; return G; };   /* the Hive Carrier is set aside but kept in code */
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
await t('one boss per boss level in the one world (build 313: 80 levels)', async()=>{
  assert.deepEqual([10,20,30,40,50,60,70,80].map(l=>R.bossKind('belt',l)),['cmd','haul','hive','dread','prism','lev','idr','sov'],'eight chapter bosses (build 342 order)'); assert.equal(R.bossKind('nebula',10),null);
  assert(!R.isBoss(5,'belt')&&R.isBoss(20,'belt')&&!R.isBoss(15,'belt')&&!R.isBoss(6,'belt')&&R.isBoss(80,'belt'));
});
await t('the Formation Commander arrives with its own health, changes tactic at each third of its health (build 321), and its escorts shield it', async()=>{
  const G=bossFight(10,'belt'); const b=G.boss; assert(b&&b.bk==='cmd','boss '+(b&&b.bk));
  tick(4); assert.equal(b.st,0); const s0=b.stName; tick(40); assert.equal(b.st,0,'no timer: the stance waits for the phase');
  b.hp=b.maxhp*0.6; tick(0.2); assert.equal(b.ph,1); assert.equal(b.st,1,'phase 2 at two thirds'); assert.notEqual(b.stName,s0);
  for(let i=0;i<4;i++){ const e=R.spawn('invader',100+i*40,200,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:4,rush:1,bt:0},col:i,row:0}); e.esc=b; }
  assert.equal(R.bossDR(b),0.35,'four escorts shield it');
});
await t('the Hive Carrier brings two bays that halve the damage it takes until they fall', async()=>{
  const G=carFight(); const b=G.boss; tick(3); assert.equal(R.bossParts(b,'bay').length,2); assert.equal(R.bossDR(b),0.5);
  for(const p of R.bossParts(b,'bay')) R.killEnemy(p,true); assert.equal(R.bossDR(b),1);
});
await t('the Core Dreadnought loses an armor plate at each tenth of its health in phase 1 (build 321), with an animated crack and debris that blocks nothing', async()=>{
  const G=bossFight(40,'belt'); const b=G.boss; tick(6); assert(b.armed); assert.equal(b.plates,3); const k0=b.res.k; const e0=G.enemies.length;
  b.hp=b.maxhp*0.85; tick(0.1); assert.equal(b.plates,2); assert(b.res.k>k0,'armor weaker'); assert(G.debris.length>0,'debris'); assert(G.debris.length<=R.DEBRIS_MAX);
  for(let i=0;i<30;i++) R.armorBreak(b,5); assert(G.debris.length<=R.DEBRIS_MAX,'capped');
  R.render(1/30); R.render(1/30);
});
await t('elite bosses add an ability: the Commander\'s escort shield repairs its hull', async()=>{
  const G=bossFight(10,'belt',true); const b=G.boss; tick(3); for(let i=0;i<5;i++){ const e=R.spawn('invader',100+i*40,200,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:5,rush:1,bt:0},col:i,row:0}); e.esc=b; } b.hp=b.maxhp*0.8; b.wind=0; const h0=b.hp; R.bossAI(b,1); assert(b.hp>h0,'repairs');
});
await t('the Prism Warden resists one damage kind at a time and turns it on a timer all fight', async()=>{
  const G=bossFight(LB().prism,'belt'); const b=G.boss; tick(3); assert.equal(b.bk,'prism'); assert(b.res.k<0.5&&b.res.b>1&&b.res.e>1,'kinetic first');
  tick(R.PRISM_ROT[0]+3); assert(b.pc>0,'turned'); const kk=R.PRISM_K[['pk','pb','pe'][b.pc]]; for(const q of ['k','b','e']) assert(q===kk?b.res[q]<0.5:b.res[q]>1,'resists '+kk+' now: '+JSON.stringify(b.res));
});
await t('build 344: the Rock Hauler tows in three massive rocks from near the top, each 5x the Splitter, slower by its size, then is exposed', async()=>{
  const G=bossFight(LB().haul,'belt'); const b=G.boss; tick(1.5); assert.equal(b.bk,'haul'); assert.equal(b.rk,3); assert.equal(R.BOSS_ST.haul.length,R.HAUL_ROCKS+1); assert.equal(R.HAUL_ROCKS,2,'build 397: two massive rocks');
  for(let q=1;q<=R.HAUL_ROCKS;q++){
    let s=0; while(b.hph!=='wait'&&s<30){ tick(0.5); s+=0.5; } assert.equal(b.hph,'wait','rock '+q+' dropped'); assert.equal(b.hq,q); assert(b.y<=R.HAUL_TOP+4,'it sits near the top');
    const gi=G.enemies.find(e=>!e.dead&&e.type==='chunk'&&e.gr===3&&e.hr===q); assert(gi,'massive rock falls'); assert.equal(gi.r,5*R.MOB.chunk.r,'five times the Splitter');
    assert(Math.abs(gi.vy-R.HAUL_VK/gi.r*G.spS)<1e-6,'speed by size'); assert(Math.abs(gi.maxhp-Math.round(b.maxhp*R.HAUL_MASS_HP))<=1,'its health comes from the Hauler');
    const h0=b.hp; R.hurt(b,b.maxhp,'k',false,false,'turret'); assert.equal(b.hp,h0,'shielded while its rock is out'); assert(!b.dead);
    R.killEnemy(gi,true); const big=G.enemies.filter(e=>!e.dead&&e.type==='chunk'&&e.gr===2&&e.hr===q); assert.equal(big.length,3,'3 big rocks'); assert(big[0].vy>gi.vy*1.5,'halves fall faster');
    R.killEnemy(big[0],true); const mid=G.enemies.filter(e=>!e.dead&&e.type==='chunk'&&e.gr===1&&e.hr===q); assert.equal(mid.length,2,'2 medium'); assert(mid[0].vy>big[1].vy,'smaller still faster');
    const n0=G.enemies.filter(e=>!e.dead&&e.type==='small'&&e.hr===q).length; R.killEnemy(mid[0],true); assert.equal(G.enemies.filter(e=>!e.dead&&e.type==='small'&&e.hr===q).length,n0+2,'2 small fragments');
    tick(1); if(q<R.HAUL_ROCKS){ assert.equal(b.hph,'wait','next rock waits while a big piece is still up'); for(const e of G.enemies.filter(e=>!e.dead&&e.hr===q&&(e.gr|0)>=2)) e.dead=true; tick(0.1); assert.notEqual(b.hph,'wait','build 397: the next rock is hooked once the big pieces are gone, fragments still falling'); }
    else { assert.equal(b.hph,'wait','the ship stays shielded until every piece is gone'); }
    for(const e of G.enemies.filter(e=>e.hr===q)) e.dead=true; tick(0.2); }
  let s=0; while(b.hph!=='ship'&&s<10){ tick(0.5); s+=0.5; } assert.equal(b.hph,'ship','exposed after the last rock'); assert.equal(b.st,R.HAUL_ROCKS);
  const h0=b.hp; R.hurt(b,50,'k',false,false,'turret'); assert(b.hp<h0,'the exposed ship takes damage');
});
await t('rail hits crack the Leviathan\'s armored head and the Dreadnought\'s plates', async()=>{
  let G=bossFight(LB().lev,'belt'); let b=G.boss; tick(6); assert(b.helm&&b.res.k<0.5,'head armored'); R.hurt(b,b.maxhp*0.2,'k',false,1,'rail'); assert(!b.helm&&b.res.k===1,'head cracked');
  G=bossFight(40,'belt'); b=G.boss; tick(6); assert.equal(b.plates,3); R.hurt(b,b.maxhp*0.2,'k',false,1,'rail'); assert(b.plates<3,'a plate cracked by the rail');
});
await t('the Hive Mother changes tactic with her health (build 321); since build 335 she has no side sacs and her lantern jellies heal her', async()=>{
  const G=bossFight(LB().hive,'belt'); const b=G.boss; tick(6); const s0=b.st; assert.equal(R.bossParts(b,'bay').length,0,'no side sacs'); assert.equal(R.bossDR(b),1);
  b.hp=b.maxhp*0.62; tick(0.1); b.wind=0; R.MAN.ai=false; tick(R.HIVE_PACE.nurse.first+0.2);   /* build 411: phase 2 opens with a jelly, one mob at a time, HIVE_PACE.nurse.first s in */ const nur=G.enemies.filter(e=>!e.dead&&e.nurse===b); assert(nur.length>=1&&nur.every(e=>e.brood==='jelly'),'her jellies come out');
  const h0=b.hp; tick(2); assert(b.hp>h0,'they heal her'); for(const e of nur) R.killEnemy(e,true); const h1=b.hp; tick(2); assert(b.hp<=h1+1e-6,'no healing once they are gone'); R.MAN.ai=true;
  b.hp=b.maxhp*0.9; tick(0.1);
  b.hp=b.maxhp*0.6; tick(0.1); assert.equal(R.BOSS_ST.hive[b.st],'nurse'); b.hp=b.maxhp*0.3; tick(0.1); assert.equal(R.BOSS_ST.hive[b.st],'flood');
});
await t('the Ring Sovereign brings one Brood mechanic per season, never molting with ring shadows, and drops it when it dies', async()=>{
  const G=bossFight(80,'belt'); const b=G.boss; tick(6); assert.equal(b.bk,'sov'); const seen=new Set();
  const look=()=>{ const on=['molt','food','harvest','shadow'].filter(k=>R.w2Has(k)); assert.equal(on.length,1,'one at a time: '+on); seen.add(on[0]); assert(!(R.w2Has('molt')&&R.w2Has('shadow'))); };
  look(); b.hp=b.maxhp*0.6; tick(0.1); look(); b.altT=0; tick(0.1); look(); b.hp=b.maxhp*0.3; tick(0.1); look();   /* build 321: molt, then food and harvest by turns, then the eclipse */
  assert.deepEqual([...seen].sort(),['food','harvest','molt','shadow']); R.killEnemy(b,true); assert(!R.G.sovM,'season ends with the boss');
});
await t('every boss draws and runs a minute without errors', async()=>{
  for(const [lv,wd] of [[10,'belt'],[20,'belt'],[30,'belt'],[40,'belt'],[50,'belt'],[60,'belt'],[70,'belt'],[80,'belt']]){ bossFight(lv,wd); for(let i=0;i<60*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); if(i%10===0) R.render(1/30); } }
  assert.deepEqual(errs,[]);
});
console.log('All '+n+' passed'); process.exit(0);
