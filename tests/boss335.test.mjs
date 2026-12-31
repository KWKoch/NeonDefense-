/* Build 335 (Keith, Dec 27 2026: "Need unique mechanics for each boss", "make it happen"): the parts build 334 left shared. The Hive Mother loses the
   Carrier's side pods and is healed by her lantern jellies instead, anchored in the middle; the Infested Dreadnought loses the Core Dreadnought's flak,
   shield core and opening core and bursts mites out all round; the Warden blinks, the Core Dreadnought patrols with hard turns, the Infested one lurches.
   Needs jsdom. Run: node tests/boss335.test.mjs */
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
const kindOf=e=>e.type+(e.brood?'/'+e.brood:'');
const path=(lv,s,hp)=>{ const G=bossFight(lv,'belt'), b=G.boss; R.MAN.ai=false; tick(6); if(hp) { b.hp=b.maxhp*hp; tick(0.1); } const xs=[],ys=[]; for(let i=0;i<s*30;i++){ tick(1/30); xs.push(b.x); ys.push(b.y); } R.MAN.ai=true; return {G,b,xs,ys}; };
await t('only the Carrier has side pods; the Hive Mother has none and takes full damage', async()=>{
  let G=carFight(); tick(0.2); assert.equal(R.bossParts(G.boss,'bay').length,2,'carrier bays');
  G=bossFight(LB().hive,'belt'); tick(0.2); assert.equal(R.bossParts(G.boss,'bay').length,0,'no hive sacs'); assert.equal(R.bossDR(G.boss),1);
});
await t('the Hive Mother glides slowly around the middle (build 410); the Warden blinks between three spots', async()=>{
  /* build 410 (Keith, Dec 31 2026: "It just sits there ... It should move around very slowly"): she moves, slowly and smoothly, and stays in her band */
  const h=path(LB().hive,20), rx=Math.max(...h.xs)-Math.min(...h.xs), ry=Math.max(...h.ys)-Math.min(...h.ys);
  const vmax=Math.max(...h.xs.slice(1).map((x,i)=>Math.abs(x-h.xs[i])*30));   /* sideways speed; her drop in from the top is unchanged */
  assert(rx>60,'she moves around: '+Math.round(rx)+' px in 20 s'); assert(vmax<45,'very slowly, never a jump: '+vmax.toFixed(1)+' px/s');
  const n=path(LB().hive,8,0.5), nx=n.xs.slice(-90); assert(Math.max(...nx)-Math.min(...nx)<30,'phase 2 glides back and stays anchored'); assert(Math.max(...n.xs.slice(1).map((x,i)=>Math.abs(x-n.xs[i])*30))<300,'the way back is a glide, not a jump'); 
  assert.equal(R.HIVE_PACE.brood.gap,28,'phase 1: a sac every 28 s (Keith, build 421: "Double the spawn rate time")'); assert.equal(R.HIVE_PACE.nurse.per,2,'jelly phase: two at a time'); assert.equal(R.HIVE_PACE.flood.gap,3.68,'egg wall: a sac every 3.68 s');
  const p=path(LB().prism,20); const jumps=p.xs.slice(1).filter((x,i)=>Math.abs(x-p.xs[i])>80).length; assert(jumps>=2,'blinks: '+jumps);
  const spots=new Set(p.xs.map(x=>Math.round(x/R.W*10))); assert(spots.size<=4,'only a few spots: '+[...spots]);
});
await t('the Core Dreadnought patrols at an even speed; the Infested Dreadnought lurches in uneven jumps', async()=>{
  const d=path(40,24); const v=d.xs.slice(1).map((x,i)=>Math.abs(x-d.xs[i])).filter(s=>s>0.05); v.sort((a,b)=>a-b);
  assert(v[Math.floor(v.length*0.8)]/v[Math.floor(v.length*0.2)]<1.6,'even patrol speed');
  const f=path(70,24); const u=f.xs.slice(1).map((x,i)=>Math.abs(x-f.xs[i])); u.sort((a,b)=>a-b);
  assert(u[Math.floor(u.length*0.9)]>4*Math.max(0.05,u[Math.floor(u.length*0.3)]),'lurches: fast jumps and still spells');
});
await t('the Infested Dreadnought has no flak, no shield core and never opens its core; it bursts mites out all round', async()=>{
  const G=bossFight(70,'belt'), b=G.boss; R.MAN.ai=false; tick(6); b.wind=0; b.t4=0; const n0=G.enemies.length; tick(0.05);
  const ring=G.enemies.slice(n0).filter(e=>e.type==='swarm'&&e.brood==='mite'); assert(ring.length>=8,'mite burst '+ring.length);
  const LX=e=>e.lch?e.lch.tx:e.x, LY=e=>e.lch?e.lch.ty:e.y;   /* build 349: they launch out of the hull toward these spots */
  const xs=ring.map(LX); assert(Math.max(...xs)-Math.min(...xs)>b.r*1.5&&ring.some(e=>LY(e)<b.y-20)&&ring.some(e=>LY(e)>b.y+20),'a ring all round it');   /* x can be clipped at a wall */
  for(const hp of [0.62,0.3]){ b.hp=b.maxhp*hp; tick(0.1); for(let i=0;i<30*20;i++){ tick(1/30); assert(!(R.flakK()<1),'no flak'); } assert.equal(R.bossParts(b,'gen').length,0,'no shield core'); }
  assert(b.plates>0||b.res.k!==R.DREAD_CORE_K,'core stays shut'); R.MAN.ai=true;
  const D=bossFight(40,'belt'), c=D.boss; tick(6); c.hp=c.maxhp*0.3; tick(0.1); assert.equal(c.plates,0,'the Core Dreadnought still opens its core');
  assert.deepStrictEqual(errs,[]);
});
await t('build 411: every stance of the Hive Mother sends one mob at a time at a steady pace, never a group', async()=>{
  /* Keith, Dec 31 2026: "Phase two did not change. Still get waves of five at a time. Phase one still has significant dead time between spawns." */
  for(const [hp,k] of [[1,'brood'],[0.5,'nurse'],[0.2,'flood']]){
    const G=bossFight(LB().hive,'belt'), b=G.boss; R.MAN.ai=false; tick(6); b.hp=b.maxhp*hp; tick(0.1); assert.equal(R.BOSS_ST.hive[b.st],k); b.wind=0;
    const mine=()=>G.enemies.filter(e=>!e.dead&&(e.type==='egg'||e.nurse===b)).length; for(const e of G.enemies) if(e.type==='egg'||e.nurse===b) e.dead=true;
    const gp=R.HIVE_PACE[k].gap*(b.fp?1/1.5:1), at=[]; let prev=mine(), tt=0;
    for(let i=0;i<Math.round((gp*6+3)*30);i++){ tick(1/30); tt+=1/30; const m=mine(); assert(m-prev<=1,k+': two or more at once at '+tt.toFixed(1)+' s'); if(m>prev) at.push(tt);
      for(const e of G.enemies) if(!e.dead&&(e.type==='egg'||e.nurse===b)) e.dead=true; prev=mine(); }   /* cleared each frame, so three jellies never cap her */
    assert(at.length>=4,k+': spawns keep coming ('+at.length+')'); assert(at[0]<=3,k+': the first one comes quickly, at '+at[0].toFixed(1)+' s');
    const gaps=at.slice(1).map((x,i)=>x-at[i]), mx=Math.max(...gaps);
    assert(mx<=gp+0.5,k+': steady pace, longest gap '+mx.toFixed(1)+' s vs '+gp.toFixed(1));
    R.MAN.ai=true;
  }
});
await t('build 417: her spawns follow health lost first, one at a time, so fast damage still gets spawns', async()=>{
  /* Keith, Dec 31 2026: "The phasing should be a percent of encounter health first to ensure fast dps still gets spawns to deal with." */
  for(const [hp,k] of [[1,'brood'],[0.6,'nurse'],[0.3,'flood']]){
    const G=bossFight(LB().hive,'belt'), b=G.boss; R.MAN.ai=false; tick(6); b.hp=b.maxhp*hp; tick(0.1); assert.equal(R.BOSS_ST.hive[b.st],k); b.wind=0; tick(1/30);
    const P=R.HIVE_PACE[k], sl=b.maxhp/3/P.n, mine=()=>G.enemies.filter(e=>!e.dead&&(e.type==='egg'||e.nurse===b)).length;
    b.hvT=1e9; for(const e of G.enemies) if(e.type==='egg'||e.nurse===b) e.dead=true;   /* the backup clock out of the way: only health can bring them */
    let got=0, last=-9, tt=0;
    for(let i=0;i<30*12;i++){ if(i%15===0&&b.hp>b.maxhp*(hp-1/3)+sl) b.hp-=sl*0.5;   /* fast damage: a slice every second */
      tick(1/30); tt+=1/30; b.hvT=1e9; const m=mine(); assert(m<=1,k+': one at a time'); if(m){ got++; assert(tt-last>=R.HIVE_MIN-0.05,k+': spaced '+(tt-last).toFixed(2)+' s'); last=tt; for(const e of G.enemies) if(e.type==='egg'||e.nurse===b) e.dead=true; } }
    assert(got>=Math.min(Math.floor(P.n)-1,6),k+': '+got+' spawns from health alone'); R.MAN.ai=true;
  }
});
console.log('All '+n+' passed'); process.exit(0);
