/* build 350 (Keith, Dec 28 2026, level 10 screenshot: "Still getting mothership projectiles that are coming from the sky not the shi[p]"): on a tall phone
   the field grows upward and spawn() lifted anything starting above y=0 to the top of the sky, so a boss in the upper field threw its shots and drops
   from the top edge. Every boss's shots must leave its hull and its drops must start inside it, on any screen height. Needs jsdom.
   Run: node tests/bossfire350.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B0=await boot(); if(!B0){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B0;
const bossFight=(lv)=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.P.own={belt:true}; R.startLevel(lv,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.state='playing'; return G; };
/* run a boss fight through its phases and check everything it brings in on the frame it appears */
const watch=(lv,TOP)=>{ R.TOPX=TOP; const G=bossFight(lv), b=G.boss; assert(b&&b.bk,'level '+lv+' has a boss');
  const seen=new Set(G.enemies), bad=[]; let shots=0, drops=0;
  for(let i=0;i<30*75;i++){ if(G.state!=='playing'){ G.teachQ=[]; G.state='playing'; }
    if(i===30*25) b.hp=b.maxhp*0.55; if(i===30*50) b.hp=b.maxhp*0.2; if(b.bk==='haul'&&b.hpHold) b.hpHold=b.hp;
    const pre=G.enemies.filter(e=>e.lch&&!seen.has(e)).map(e=>[e,e.x,e.y]);
    R.update(1/30);
    for(const e of G.enemies){ if(seen.has(e)) continue; seen.add(e); if(e.type==='boss'||e.host||e.gr||e.type==='gen'||e.type==='bay') continue;
      const L=e.lch; if(!L){ const gunner=G.enemies.some(o=>o.form&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<o.r+30);   /* a Gunner row's own shot leaves that mob */
        if(e.type==='orb'&&!gunner) bad.push('a '+e.type+' that did not leave a boss, at '+e.x.toFixed(0)+','+e.y.toFixed(0)); continue; }
      const B=L.B, hx=B.x+L.ox, hy=B.y+B.r*0.25;
      if(L.k==='shot'){ shots++; const ty=L.ty; if(Math.hypot(L.tx-B.x,ty-B.y)>B.r*2.5) bad.push('shot flies to '+L.tx.toFixed(0)+','+ty.toFixed(0)+' far from the boss at '+B.x.toFixed(0)+','+B.y.toFixed(0)); }
      else { drops++; const ty=e.form?e.form.oy+e.row*50:L.ty; if(ty<-R.TOPX-e.r) bad.push(e.type+' launches off the top of the screen to y '+ty.toFixed(0)); }
      const s=Math.hypot(e.x-hx,e.y-hy); if(L.t>=0&&L.t<0.06&&s>B.r*0.9) bad.push(e.type+' starts '+s.toFixed(0)+' away from the hull'); } }
  R.TOPX=0; return {bad,shots,drops}; };
for(const TOP of [0,300]) for(const lv of [10,20,30,40,50,60,70,80]){
  await t('level '+lv+' boss: shots leave the hull and drops start inside it ('+(TOP?'tall phone':'3:4 screen')+')', async()=>{
    const r=watch(lv,TOP); assert.deepEqual(r.bad.slice(0,4),[],'level '+lv+': '+r.bad.length+' bad'); assert(r.shots+r.drops>0,'it brought something in'); });
}
await t('the Commander\'s volleys on a tall phone stay with it and fall from it', async()=>{
  R.TOPX=300; const G=bossFight(10), b=G.boss; for(let i=0;i<30*6;i++) R.update(1/30); b.hp=b.maxhp*0.2; for(let i=0;i<30*2;i++) R.update(1/30);
  const before=new Set(G.enemies); G.lchB=b; R.bossShoot(b,'orb',3,46,{zz:1}); G.lchB=null; const sh=G.enemies.filter(e=>!before.has(e));
  assert.equal(sh.length,3); for(let i=0;i<8;i++) R.update(1/30);
  for(const e of sh){ assert(!e.lch,'flying'); assert(e.y>b.y,'below the boss, not up in the sky: '+e.y.toFixed(0)+' vs '+b.y.toFixed(0)); assert(Math.abs(e.x-b.x)<b.r*1.6,'beside it'); }
  R.TOPX=0; });
await t('the boss health bar is a tall bar down the right edge, clear of the middle, on any screen height', async()=>{
  for(const TOP of [0,150,300,420]){ R.TOPX=TOP; const b=R.bossBarBox(), Wd=R.W;
    assert(b.h>b.w*8,'vertical: '+b.w+'x'+b.h); assert(b.x>Wd*0.9&&b.x+b.w<=Wd,'on the right edge: x '+b.x+' of '+Wd);
    assert(b.y>=-TOP+60,'below the top HUD'); assert(b.y+b.h<=R.OZ_Y,'above the ozone'); }
  R.TOPX=0; });
console.log('All '+n+' passed'); process.exit(0);
