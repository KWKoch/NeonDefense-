/* Build 331 (Keith, Dec 27 2026: "Level ten is extremely sparse and boring through 16/17 waves. This is a boss level and should be much more."; plan
   approved with "Build it"). Level 10: 11 waves before the Formation Commander, filled close to level 9's head count, the Commander's rows growing
   from one to three, shooting formations on waves 5 and 10, two formations on wave 11. Elite level 10 keeps its waves. Run: node tests/level10_331.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
const {w,R}=await boot();
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const start=(lvl,el)=>{ R.P=R.newP(); R.P.prog={belt:{best:el?80:lvl-1,sel:lvl,perf:{},eclr:{},stars:{}}}; R.startLevel(lvl,'belt',!!el); return R.G; };
const count=(lvl,el)=>{ const G=start(lvl,el), per=[]; let s=1; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  for(let wv=1;wv<G.NW;wv++){ G.wave=wv; G.enemies.length=0; const o=R.buildWave(lvl,wv); for(const e of o.ev) e.fn(); per.push(G.enemies.filter(e=>!e.dead&&e.type!=='orb').length); }
  return {NW:G.NW,per,avg:per.reduce((a,b)=>a+b,0)/per.length}; };
await t('level 10 has 11 waves before the Commander, and elite level 10 keeps its 17', async()=>{
  assert.equal(start(10,false).NW,12); assert.equal(start(10,true).NW,17); });
await t('level 10 waves carry close to level 9 head count (it had a sixth of it)', async()=>{
  const a=count(10,false), b=count(9,false); console.log('  level 10 mobs a wave '+a.avg.toFixed(1)+', level 9 '+b.avg.toFixed(1));
  assert(a.avg>=0.7*b.avg,'level 10 '+a.avg.toFixed(1)+' vs level 9 '+b.avg.toFixed(1)); });
await t('the Commander rows grow from one to three, shoot back on waves 5 and 10, and come two at once on wave 11', async()=>{
  const G=start(10,false); const rows=[], guns=[], forms=[];
  for(let wv=1;wv<G.NW;wv++){ G.wave=wv; G.enemies.length=0; if(G.warps) G.warps.length=0; const o=R.buildWave(10,wv); for(const e of o.ev) e.fn();
    /* build 436: invaders are a warp class, so a wave's ships are still warping in (G.warps) right after their events run */
    const ships=[...G.enemies.filter(e=>e.type==='invader').map(e=>({form:e.form,row:e.row})),...(G.warps||[]).filter(q=>q.type==='invader').map(q=>({form:q.o.form,row:q.o.row}))];
    const fs=[...new Set(ships.map(e=>e.form))]; forms.push(fs.length);
    rows.push(Math.max(...fs.map(f=>1+Math.max(...ships.filter(e=>e.form===f).map(e=>e.row))))); guns.push(fs.some(f=>f.gunner)); }
  assert.deepEqual(rows,[1,1,1,2,2,2,2,3,3,3,3]); assert.deepEqual(guns.map((g,i)=>g?i+1:0).filter(Boolean),[5,10]); assert.equal(forms[10],2);
  assert(forms.slice(0,10).every(k=>k===1),'one formation a wave before 11: '+forms); });
console.log('All '+n+' passed'); process.exit(0);
