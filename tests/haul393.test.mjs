/* Build 393 (Keith, Dec 30 2026: "Lv 20 boss needs to drop rocks from top of screen if players are to have a chance to break them up. Also, breaking them up
   should count towards the boss encounter health"). The Rock Hauler tows and drops each massive rock from the top of the screen the player sees, on any
   screen height, gliding there with no jumps; its boss bar is the whole encounter, so damage to its rocks and their pieces drains it.
   Needs jsdom. Run: node tests/haul393.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
const bossFight=(lv,elite)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.P.own={belt:true};
  R.startLevel(lv,'belt',!!elite); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const LV=(()=>{ for(const k in R.BOSS_OF.belt) if(R.BOSS_OF.belt[k]==='haul') return +k; })();
const step=()=>{ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); };
const untilDrop=(b,q)=>{ let s=0; while((b.hq|0)<q&&s<40*30){ step(); s++; } assert((b.hq|0)>=q,'rock '+q+' dropped'); };
const rocks=(G,q)=>G.enemies.filter(e=>!e.dead&&e.hr===q);
await t('the Hauler is the level '+LV+' boss', async()=>{ assert.equal(LV,20); });
await t('on any screen height the Hauler tows and drops each massive rock from the top of the screen', async()=>{
  for(const TOP of [0,200,420]){ R.TOPX=TOP; const G=bossFight(LV), b=G.boss; untilDrop(b,1);
    const gi=G.enemies.find(e=>!e.dead&&e.gr===3&&e.hr===1); assert(gi,'massive rock');
    assert(Math.abs(b.y-R.haulTopY())<=6,'ship at the top of the screen ('+TOP+'): y '+b.y.toFixed(0));
    assert(gi.y-gi.r<-TOP+110,'rock top '+(gi.y-gi.r).toFixed(0)+' is near the screen top '+(-TOP));
    assert(gi.y+gi.r<R.OZ_Y-50,'rock starts well above the ozone'); }
  R.TOPX=0; });
await t('the Hauler glides: no jumps or sharp speed changes going to the top, down when exposed, and back up for an elite fourth rock', async()=>{
  R.TOPX=420; const G=bossFight(LV,true), b=G.boss; let py=b.y, pv=0, worst=0, worstA=0, rk=0;
  const watch=(frames)=>{ py=b.y; pv=null; for(let i=0;i<frames;i++){ step(); if(b.dead) break; if(b.dv>0||rk>0){ rk=b.dv>0?2:rk-1; py=b.y; pv=null; continue; }   /* a ram is a strike, not a glide */ const v=(b.y-py)*30; worst=Math.max(worst,Math.abs(b.y-py)); if(pv!==null) worstA=Math.max(worstA,Math.abs(v-pv)*30); pv=v; py=b.y; } };
  watch(30*8);
  for(let q=1;q<=R.HAUL_ROCKS;q++){ untilDrop(b,q); for(const e of rocks(G,q)) e.dead=true; } watch(30*10); assert.equal(b.hph,'ship');
  assert(b.y>R.haulTopY()+100,'exposed, it comes down toward the middle');
  b.t4=1e9; b.hp=b.maxhp*0.35; watch(30*12); assert(b.ab.hook,'elite hook'); assert(Math.abs(b.y-R.haulTopY())<=6||b.hq===R.HAUL_ROCKS+1,'it goes back to the top for the spare rock');
  assert(worst<=9,'moves at most 9 px a frame, saw '+worst.toFixed(1)); assert(worstA<=R.HAUL_GLIDE.a*1.05,'acceleration capped, saw '+worstA.toFixed(0));
  R.TOPX=0; });
await t('the elite spare rock also drops only from the top of the screen', async()=>{
  R.TOPX=300; const G=bossFight(LV,true), b=G.boss; for(let q=1;q<=R.HAUL_ROCKS;q++){ untilDrop(b,q); for(const e of rocks(G,q)) e.dead=true; }
  let s=0; while(b.hph!=='ship'&&s<300){ step(); s++; } b.t4=1e9; b.hp=b.maxhp*0.35; untilDrop(b,R.HAUL_ROCKS+1);
  const gi=G.enemies.find(e=>!e.dead&&e.gr===3&&e.hr===R.HAUL_ROCKS+1); assert(gi&&gi.y-gi.r<-300+110,'spare rock from the top'); R.TOPX=0; });
await t('the boss bar is the whole encounter: breaking rocks drains it, each rock ends on its mark, then the ship', async()=>{
  const G=bossFight(LV), b=G.boss; const T=R.haulTotal(b), Rk=R.haulRockTot(b); assert(Math.abs(R.bossBarF(b)-1)<1e-9,'full at the start');
  const m=Math.round(b.maxhp*R.HAUL_MASS_HP); assert.equal(Rk,m+R.haulKids(3,m)); assert(Rk>m*3,'a rock counts its pieces too');
  assert.deepEqual(R.bossBarMarks(b).map(x=>+x.toFixed(6)),Array.from({length:R.HAUL_ROCKS},(_,j)=>j+1).map(i=>+(i*Rk/T).toFixed(6)),'a mark where each rock ends');
  untilDrop(b,1); const gi=G.enemies.find(e=>!e.dead&&e.gr===3&&e.hr===1); const lost=(gi.maxhp-gi.hp); assert(Math.abs(R.bossBarF(b)-(T-lost)/T)<1e-9,'dropping a rock costs nothing (only shots that already hit it count)');
  const f0=R.bossBarF(b); R.hurt(gi,Math.round(gi.maxhp/2),'k',false,false,'turret'); const f1=R.bossBarF(b); assert(f1<f0,'damage to the massive rock drains the bar');
  assert(Math.abs((f0-f1)*T-(gi.maxhp-gi.hp))<1.5,'by exactly the damage');
  R.killEnemy(gi,true); assert(Math.abs(R.bossBarF(b)-(T-gi.maxhp)/T)<1e-6,'breaking it in three keeps the pieces in the bar');
  let guard=0; while(rocks(G,1).length&&guard<200){ for(const e of rocks(G,1)) R.killEnemy(e,true); guard++; }
  assert(Math.abs(R.bossBarF(b)-(T-Rk)/T)<1e-6,'every piece broken: the bar sits on the first mark');
  for(let q=2;q<=R.HAUL_ROCKS;q++){ untilDrop(b,q); let g2=0; while(rocks(G,q).length&&g2<200){ for(const e of rocks(G,q)) R.killEnemy(e,true); g2++; } }
  let s=0; while(b.hph!=='ship'&&s<300){ step(); s++; } assert.equal(b.hph,'ship');
  assert(Math.abs(R.bossBarF(b)-b.maxhp/T)<1e-6,'only the ship is left');
  R.hurt(b,b.maxhp*0.5,'k',false,false,'turret'); assert(R.bossBarF(b)<b.maxhp/T,'ship damage drains the rest');
});
await t('a piece that reaches the city leaves the bar (it is out of the fight)', async()=>{
  const G=bossFight(LV), b=G.boss; untilDrop(b,1); const gi=G.enemies.find(e=>!e.dead&&e.gr===3&&e.hr===1), T=R.haulTotal(b);
  R.killEnemy(gi,true); const p=rocks(G,1)[0], v=p.hp+R.haulKids(p.gr|0,p.maxhp), f0=R.bossBarF(b); p.dead=true; assert(Math.abs((f0-R.bossBarF(b))*T-v)<1e-6); });
await t('elite: four rocks in the bar, with marks for each and for the hook at 40%', async()=>{
  const G=bossFight(LV,true), b=G.boss; const T=R.haulTotal(b), Rk=R.haulRockTot(b); assert.equal(T,b.maxhp+(R.HAUL_ROCKS+1)*Rk); assert.equal(R.bossBarMarks(b).length,R.HAUL_ROCKS+2); });
await t('other bosses keep a bar of their own health with quarter marks', async()=>{
  const G=bossFight(10), b=G.boss; b.hp=b.maxhp*0.4; assert(Math.abs(R.bossBarF(b)-0.4)<1e-9); assert.deepEqual(R.bossBarMarks(b),[0.25,0.5,0.75]); });
await t('build 397: two massive rocks; more gravel in the rock phases; exposed, the ship hovers high on any screen and throws more debris', async()=>{
  assert.equal(R.HAUL_ROCKS,2); assert.deepEqual(R.BOSS_ST.haul,['rock1','rock2','ship']);
  for(const TOP of [0,420]){ R.TOPX=TOP; const G=bossFight(LV), b=G.boss; untilDrop(b,1);
    const seen=new Set(G.enemies); let grav=0; for(let i=0;i<30*30;i++){ step(); for(const e of G.enemies) if(!seen.has(e)){ seen.add(e); if(e.type==='small'&&!e.hr) grav++; } if(b.hph!=='wait') break; }
    for(let q=1;q<=R.HAUL_ROCKS;q++){ untilDrop(b,q); for(const e of rocks(G,q)) e.dead=true; }
    let s=0; while(b.hph!=='ship'&&s<600){ step(); s++; } assert.equal(b.hph,'ship');
    b.t4=1e9; for(let i=0;i<30*6;i++) step(); assert(Math.abs(b.y-(R.haulTopY()+R.HAUL_SHIP_Y))<12,'exposed ship hovers '+R.HAUL_SHIP_Y+' below the screen top ('+TOP+'): y '+b.y.toFixed(0));
    assert(b.y+b.r<R.OZ_Y-150,'well above the line');
    let sg=0, sr=0; const seen2=new Set(G.enemies); for(let i=0;i<30*30;i++){ step(); b.t4=1e9; if(b.dead) break; for(const e of G.enemies) if(!seen2.has(e)){ seen2.add(e); if(e.type==='small'&&!e.hr) sg++; if(e.type==='rock'&&!e.hr) sr++; } }
    const D=R.HAUL_DEB; assert(D.rock.n/D.rock.every>=2*2/6,'rock-phase gravel at least twice the old 2 every 6 s');
    assert(D.ship.n/D.ship.every+D.fling.n/D.fling.every>2/5+1/4.5,'more debris than the old exposed ship');
    assert(sg>=Math.floor(30/D.ship.every)*D.ship.n*0.8,'ship gravel '+sg); assert(sr>=Math.floor(30/D.fling.every)*D.fling.n*0.8,'flung rocks '+sr); }
  R.TOPX=0; });
console.log('haul393: '+n+' passed'); process.exit(0);
