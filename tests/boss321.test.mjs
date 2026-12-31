/* Build 321 bosses (Keith, Dec 26 2026: "Bosses need to get progressively harder during the encounter and there needs to be multiple phases of different
   strategy attack types. They also see to anchor around half screen height. Use the full screen (not all the time or every boss)"; he approved the plan:
   three phases at two thirds and one third of the health with a flash, pause and banner, each phase faster, a final push below 10%, bosses held about
   40% down, and whole-screen moves for the Commander, Warden, Leviathan and Sovereign). Needs jsdom. Run: node tests/boss321.test.mjs */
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
await t('every chapter boss has three phases, in order, at two thirds and one third of its health; the Hauler has four, one per rock and the ship (build 344)', async()=>{
  for(const lv of [10,20,30,40,50,60,70,80].filter(l=>R.BOSS_OF.belt[l]!=='haul')){ const G=bossFight(lv,'belt'); const b=G.boss; tick(6); assert(b.armed,'armed '+lv); assert.equal(R.BOSS_ST[b.bk].length,3,b.bk);
    assert.equal(b.st,0); b.hp=b.maxhp*0.65; tick(0.1); assert.equal(b.st,1,b.bk+' phase 2'); assert(b.wind>0,'it pauses as the phase starts');
    b.hp=b.maxhp*0.32; tick(0.1); assert.equal(b.st,2,b.bk+' phase 3'); }
  const G=bossFight(LB().haul,'belt'); const b=G.boss; tick(6); assert.equal(R.BOSS_ST.haul.length,R.HAUL_ROCKS+1); b.hp=b.maxhp*0.45; tick(0.1); assert.equal(b.st,0,'build 344: the Hauler\'s phases follow its rocks, not its health');
});
await t('each phase attacks faster, and the final push below 10% faster again', async()=>{
  const G=bossFight(10,'belt'); const b=G.boss; tick(6); b.wind=0; b.t1=100; R.bossAI(b,1); const r0=100-b.t1;
  b.hp=b.maxhp*0.32; tick(0.1); b.wind=0; b.t1=100; R.bossAI(b,1); const r2=100-b.t1; assert(r2>r0*1.4,'phase 3 '+r2+' vs '+r0);
  b.hp=b.maxhp*0.08; tick(0.1); assert(b.fp,'final push'); b.wind=0; b.t1=100; R.bossAI(b,1); const r3=100-b.t1; assert(r3>r2*1.4,'final push '+r3+' vs '+r2);
});
await t('bosses hold about 40% down the field, above the defense line (the Commander flies its own pattern since build 334, see boss334)', async()=>{
  for(const lv of [30,40,60,70]){ const G=bossFight(lv,'belt'); const b=G.boss; tick(15); assert(Math.abs(b.y-R.BOSS_HOME)<30,b.bk+' at '+Math.round(b.y)); assert(b.y+b.r<R.OZ_Y,'above the line'); }
});
await t('build 346: the Commander glides like a ship in every phase and never slides along the bottom (no dive sweep)', async()=>{
  const G=bossFight(10,'belt'); const b=G.boss; tick(6); assert.equal(R.BOSS_ST.cmd.indexOf('dive'),-1,'no dive sweep stance');
  for(const hp of [0.9,0.5,0.3]){ b.hp=b.maxhp*hp; tick(0.1); b.wind=0; let px=b.x, py=b.y, pv=0, maxStep=0, maxDv=0, lo=1e9, hi=-1e9, yMax=0, yMin=1e9;
    for(let i=0;i<12*30;i++){ tick(1/30); const st=Math.hypot(b.x-px,b.y-py); maxStep=Math.max(maxStep,st); if(i>0) maxDv=Math.max(maxDv,Math.abs(st-pv)); pv=st; px=b.x; py=b.y; lo=Math.min(lo,b.x); hi=Math.max(hi,b.x); yMax=Math.max(yMax,b.y); yMin=Math.min(yMin,b.y); }
    assert(yMin<R.OZ_Y*0.3,'build 347: it flies through the upper field too: '+Math.round(yMin));
    assert(!b.dvS,'never dives'); assert(maxStep<9,'no jumps: '+maxStep.toFixed(1)+' px in a frame'); assert(maxDv<2,'eases its speed: '+maxDv.toFixed(2));
    assert(yMax<R.OZ_Y-50,'stays off the bottom: '+Math.round(yMax)); assert(hi-lo>R.W*0.4,'still crosses the field '+Math.round(hi-lo)); }
});
await t('the Warden splits into three shards that break left to right, then sweeps a beam that glances rounds off', async()=>{
  const G=bossFight(LB().prism,'belt'); const b=G.boss; tick(6); b.hp=b.maxhp*0.6; tick(0.1); const sh=R.bossParts(b,'gen'); assert.equal(sh.length,3); assert.equal(R.bossDR(b),0.25);
  tick(0.1); const s=sh.sort((x,y)=>x.so-y.so); assert(s[0].lit&&!s[1].lit&&s[1].res.k<0.2,'only the left shard is open');
  R.killEnemy(s[0],true); tick(0.1); assert(s[1].lit&&s[1].res.k===1,'the middle opens next'); R.killEnemy(s[1],true); R.killEnemy(s[2],true); tick(0.1); assert.equal(R.bossDR(b),1);
  b.hp=b.maxhp*0.3; tick(0.1); b.wind=0; b.t4=0; tick(0.1); assert(G.pbeam,'beam'); const x=G.pbeam.x; G.bullets.push({x:x,y:b.y+150,vx:0,vy:-1,dmg:1,pierce:0,hits:[],sp:0}); tick(1/30); assert(!G.bullets.some(q=>q.y>b.y&&Math.abs(q.x-x)<5&&q.dmg===1),'glanced off'); tick(4); assert(!G.pbeam,'beam ends');
});
await t('the Dreadnought\'s flak slows the turret, its core opens in phase 3, and it fires a full-width broadside', async()=>{
  const G=bossFight(40,'belt'); const b=G.boss; tick(6); b.hp=b.maxhp*0.6; tick(0.1); b.wind=0; b.t4=0; tick(0.05); assert(R.flakK()<1,'flak'); 
  b.hp=b.maxhp*0.3; tick(0.1); assert.equal(b.plates,0,'core open'); b.wind=0; b.t4=0; const n0=G.enemies.filter(e=>e.type==='phantom').length; tick(0.05);   /* build 334: its broadside is a row of phantoms (its own wing), not swarms */
  const ds=G.enemies.filter(e=>e.type==='phantom'&&!e.dead); assert(ds.length>=n0+5,'broadside'); const LX=e=>e.lch?e.lch.tx:e.x;   /* build 349: they launch out of the hull toward these spots */
  assert(Math.max(...ds.map(LX))-Math.min(...ds.map(LX))>R.W*0.8,'across the width');
});
await t('the Leviathan loops over the whole field, and the Sovereign drifts in its eclipse', async()=>{
  let G=bossFight(LB().lev,'belt'); let b=G.boss; tick(6); let ylo=1e9,yhi=-1e9,xlo=1e9,xhi=-1e9; for(let i=0;i<20*30;i++){ tick(1/30); ylo=Math.min(ylo,b.y); yhi=Math.max(yhi,b.y); xlo=Math.min(xlo,b.x); xhi=Math.max(xhi,b.x); }
  assert(yhi-ylo>120&&xhi-xlo>R.W*0.6,'loops '+Math.round(xhi-xlo)+'x'+Math.round(yhi-ylo));
  G=bossFight(80,'belt'); b=G.boss; tick(6); b.hp=b.maxhp*0.3; tick(0.1); assert(R.w2Has('shadow'),'eclipse'); ylo=1e9; yhi=-1e9; for(let i=0;i<20*30;i++){ tick(1/30); ylo=Math.min(ylo,b.y); yhi=Math.max(yhi,b.y); } assert(yhi-ylo>100,'drifts '+Math.round(yhi-ylo)); assert(yhi+b.r<=R.OZ_Y+2);
});
await t('the Carrier regrows its bays and creeps toward the line; the Hive Mother builds an egg wall', async()=>{
  let G=carFight(); let b=G.boss; tick(6); for(const p of R.bossParts(b,'bay')) R.killEnemy(p,true); b.hp=b.maxhp*0.3; tick(0.1); assert.equal(R.bossParts(b,'bay').length,2,'regrown'); const y0=b.y; tick(60); assert(b.y>y0+20,'crept '+Math.round(b.y-y0)); assert(b.y+b.r<R.OZ_Y);
  G=bossFight(LB().hive,'belt'); b=G.boss; tick(6); b.hp=b.maxhp*0.3; tick(0.1); b.wind=0; const eggs=()=>G.enemies.filter(e=>e.type==='egg'), seen=new Set(eggs()), xs=[];   /* build 411 (Keith: "Still get waves of five at a time"): the wall is laid one sac at a time, left to right */
  for(let i=0;i<Math.round((R.HIVE_PACE.flood.first+R.HIVE_PACE.flood.gap*6+0.5)*30);i++){ tick(1/30); const nw=eggs().filter(e=>!seen.has(e)); assert(nw.length<=1,'one sac at a time'); for(const e of nw){ seen.add(e); xs.push(Math.round(e.lch?e.lch.tx:e.x)); }   /* build 349: boss spawns launch out of the hull toward their spot */ }
  assert(xs.length>=5,'egg wall: '+xs.length); const w=xs.slice(0,5); assert(w.every((x,i)=>!i||x>w[i-1]),'laid left to right: '+w);
});
await t('every boss runs its whole fight, through all phases and the final push, without errors', async()=>{
  for(const lv of Object.keys(R.BOSS_OF.belt).map(Number)){ const G=bossFight(lv,'belt'); const b=G.boss; for(const f of [1,0.6,0.3,0.08]){ b.hp=b.maxhp*f; for(let i=0;i<20*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); if(i%10===0) R.render(1/30); } } }
  assert.deepEqual(errs,[]);
});
await t('an elite Hauler, once exposed, hooks a fourth massive rock at 40% and shields itself until that rock is gone (build 344)', async()=>{
  const G=bossFight(LB().haul,'belt',true); const b=G.boss; tick(6); b.hph='ship'; b.hq=R.HAUL_ROCKS; b.rk=0; b.ph=R.HAUL_ROCKS; b.st=R.HAUL_ROCKS; b.hp=b.maxhp*0.35; tick(0.2); assert.equal(b.hph,'hook'); assert(b.ab.hook);
  let s=0; while(b.hph!=='wait'&&s<10){ tick(0.5); s+=0.5; } assert.equal(b.hq,R.HAUL_ROCKS+1); assert(G.enemies.some(e=>!e.dead&&e.type==='chunk'&&e.gr===3&&e.hr===R.HAUL_ROCKS+1),'spare rock drop');
  const h0=b.hp; R.hurt(b,100,'k',false,false,'turret'); assert.equal(b.hp,h0,'shielded again');
  for(const e of G.enemies.filter(e=>e.hr)) e.dead=true;   /* every piece, the first rock's too (it dropped before the test forced the ship phase) */ tick(0.5); assert.equal(b.hph,'ship','exposed again, and only one spare rock');
});
await t('build 323: bosses show no tips: no narration, no callouts, no stance name on the health bar, no new-enemy card', async()=>{
  for(const lv of ['haul','cmd','prism','dread','lev','sov'].map(k=>LB()[k])){ const G=bossFight(lv,'belt'); const b=G.boss; const ban=w.document.getElementById('banner'); if(ban) ban.innerHTML='';
    G.floats.length=0; tick(6); for(const f of [0.6,0.3,0.08]){ b.hp=b.maxhp*f; tick(2.5); } b.wind=0; b.t4=0; tick(1);
    const words=G.floats.map(x=>String(x.text)).filter(x=>/WEAPONS HOT|FINAL PUSH|PHASE|DIVE|PRISM|LUNGE|RAMMING|EGG|FLAK|SHIFTS|SHARD|ROCK|PLATE|CORE|SPLIT|BAYS|SACS|SKIN|EELS|MARCH|VOLLEY|SWARM|BROADSIDE|ECLIPSE|FEEDING|BIOMASS|MOLT|HAUL|FLING|BURST|SHIELD CORE/.test(x)); assert.deepEqual(words,[],b.bk+' callouts');
    assert(!ban||!new RegExp(R.BOSS_NAME?R.BOSS_NAME[b.bk]:'@@').test(ban.textContent),b.bk+' narration'); assert(!(G.teachQ||[]).some(q=>q.type==='boss'),'no boss card'); }
});
console.log('All '+n+' passed'); process.exit(0);
