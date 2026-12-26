/* Build 309 bosses (Keith, Dec 26 2026): a different boss for each boss level, much longer fights with phases, the boss's tactic rotates mid-fight (never
   the loadout), elite bosses add one ability each, armor breaks animate and leave visual-only debris. World 1: 10 Formation Commander, 20 Hive Carrier,
   25 Core Dreadnought. World 2: 10 Ring Leviathan, 20 Hive Mother, 25 Prism Warden. Needs jsdom. Run: node tests/bosses309.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const bossFight=(lv,world,elite)=>{ R.P.world=world; R.P.prog=Object.assign({belt:{best:25,sel:lv,perf:{},eclr:{},stars:{}}},{[world]:{best:25,sel:lv,perf:{},eclr:{},stars:{}}}); R.P.own={belt:true,[world]:true};
  R.startLevel(lv,world,!!elite); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
await t('one boss per boss level in each world', async()=>{
  assert.deepEqual([10,20,25].map(l=>R.bossKind('belt',l)),['cmd','car','dread']); assert.deepEqual([10,20,25].map(l=>R.bossKind('rime',l)),['lev','hive','prism']);
  assert.equal(R.bossKind('belt',15),null); assert.equal(R.bossKind('nebula',10),null);
});
await t('the Formation Commander arrives with its own health, rotates tactics on a timer and at each quarter, and its escorts shield it', async()=>{
  const G=bossFight(10,'belt'); const b=G.boss; assert(b&&b.bk==='cmd','boss '+(b&&b.bk));
  tick(4); assert.equal(b.st,0); const s0=b.stName; tick(R.BOSS_ROT); assert.equal(b.st,1,'rotated on the timer'); assert.notEqual(b.stName,s0);
  b.hp=b.maxhp*0.7; tick(0.2); assert.equal(b.ph,1); assert.equal(b.st,2,'rotated at a quarter lost');
  for(let i=0;i<4;i++){ const e=R.spawn('invader',100+i*40,200,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:4,rush:1,bt:0},col:i,row:0}); e.esc=b; }
  assert.equal(R.bossDR(b),0.35,'four escorts shield it');
});
await t('the Hive Carrier brings two bays that halve the damage it takes until they fall', async()=>{
  const G=bossFight(20,'belt'); const b=G.boss; tick(3); assert.equal(R.bossParts(b,'bay').length,2); assert.equal(R.bossDR(b),0.5);
  for(const p of R.bossParts(b,'bay')) R.killEnemy(p,true); assert.equal(R.bossDR(b),1);
});
await t('the Core Dreadnought loses an armor plate at each quarter, with an animated crack and debris that blocks nothing', async()=>{
  const G=bossFight(25,'belt'); const b=G.boss; tick(6); assert(b.armed); assert.equal(b.plates,3); const k0=b.res.k; const e0=G.enemies.length;
  b.hp=b.maxhp*0.7; tick(0.1); assert.equal(b.plates,2); assert(b.res.k>k0,'armor weaker'); assert(G.debris.length>0,'debris'); assert(G.debris.length<=R.DEBRIS_MAX);
  for(let i=0;i<30;i++) R.armorBreak(b,5); assert(G.debris.length<=R.DEBRIS_MAX,'capped');
  R.render(1/30); R.render(1/30);
});
await t('elite bosses add an ability: the Commander\'s escort shield repairs its hull', async()=>{
  const G=bossFight(10,'belt',true); const b=G.boss; tick(3); for(let i=0;i<5;i++){ const e=R.spawn('invader',100+i*40,200,{form:{ox:0,oy:0,dir:1,vx:1,slow:1,n0:5,rush:1,bt:0},col:i,row:0}); e.esc=b; } b.hp=b.maxhp*0.8; b.wind=0; const h0=b.hp; R.bossAI(b,1); assert(b.hp>h0,'repairs');
});
await t('the Prism Warden resists one damage kind at a time and turns with its tactic', async()=>{
  const G=bossFight(25,'rime'); const b=G.boss; tick(3); assert.equal(b.bk,'prism'); assert(b.res.k<0.5&&b.res.b>1&&b.res.e>1,'kinetic first');
  tick(R.BOSS_ROT+3); assert(b.st>0,'turned'); const kk=R.PRISM_K[R.BOSS_ST.prism[b.st]]; for(const q of ['k','b','e']) assert(q===kk?b.res[q]<0.5:b.res[q]>1,'resists '+kk+' now: '+JSON.stringify(b.res));
});
await t('every boss draws and runs a minute without errors', async()=>{
  for(const [lv,wd] of [[10,'belt'],[20,'belt'],[25,'belt'],[10,'rime'],[20,'rime'],[25,'rime']]){ bossFight(lv,wd); for(let i=0;i<60*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); if(i%10===0) R.render(1/30); } }
  assert.deepEqual(errs,[]);
});
console.log('All '+n+' passed'); process.exit(0);
