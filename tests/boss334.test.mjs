/* Build 334 (Keith, Dec 27 2026: "Formation commander is lame. It only works side to side at the ozone layer. And drops the same mobs as the previous
   boss. Need unique mechanics for each boss. Like I said before", then "make it happen"). Every boss fields only its own kinds of mob, none shared with
   another boss, and the Formation Commander flies its own pattern over the top half of the field. Needs jsdom. Run: node tests/boss334.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const bossFight=(lv,world,elite)=>{ R.P.world=world; R.P.prog=Object.assign({belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}},{[world]:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}); R.P.own={belt:true,[world]:true};
  R.startLevel(lv,world,!!elite); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };
const kindOf=e=>e.type+(e.brood?'/'+e.brood:'');
/* run one boss through all its phases with the field cleared every second, and list what it put on the field */
function drops(lv,elite){ const G=bossFight(lv,'belt',elite), b=G.boss, seen=new Set(), out=new Set(); R.MAN.ai=false;
  const look=()=>{ for(const e of G.enemies){ if(seen.has(e)) continue; seen.add(e); if(e!==b&&!e.host&&!e.dead) out.add(kindOf(e)); } };
  for(const e of G.enemies) seen.add(e);
  for(const f of [1,0.62,0.3,0.06]){ b.hp=b.maxhp*f; for(let s=0;s<40;s++){ for(let i=0;i<30;i++){ if(G.state!=='playing'){ G.teachQ=[]; G.state='playing'; } R.update(1/30); look(); }
    for(const e of G.enemies) if(e!==b&&!e.host){ e.dead=true; } if(b.dead) break; } }
  R.MAN.ai=true; return [...out].sort(); }
await t('every boss fields only its own kinds of mob: no kind is shared between two bosses, elite or not', async()=>{
  const by={}; for(const lv of [10,20,30,40,50,60,70,80]){ const a=drops(lv,false), e=drops(lv,true), bk=R.BOSS_OF.belt[lv]; by[bk]=[...new Set(a.concat(e))]; console.log('  '+bk+': '+by[bk].join(', ')); assert(by[bk].length>=1,bk+' drops something'); }
  const owner={}; for(const bk in by) for(const k of by[bk]){ assert(!owner[k],k+' is dropped by both '+owner[k]+' and '+bk); owner[k]=bk; }
  assert.deepStrictEqual(errs,[]);
});
await t('the Commander fields only marching rows and zigzag slag shots, never darts or swarms', async()=>{
  const G=bossFight(10,'belt'), b=G.boss; const shots=[]; R.MAN.ai=false;
  for(let i=0;i<30*40;i++){ if(G.state!=='playing'){ G.teachQ=[]; G.state='playing'; } R.update(1/30); for(const e of G.enemies) if(e.type==='orb'&&!shots.includes(e)) shots.push(e); }
  R.MAN.ai=true; assert(shots.length>=5,'it fires: '+shots.length); assert(shots.every(e=>e.zz),'its shots zigzag');
  assert(!G.enemies.some(e=>e.type==='dart'||e.type==='swarm'),'no darts or swarms');
  assert(G.enemies.some(e=>e.type==='invader'&&e.esc===b),'its escort rows');
});
await t('escort march: the Commander steps across the sky like an invader row, a step down at each edge, back up top; its rows deploy below it', async()=>{
  const G=bossFight(10,'belt'), b=G.boss; R.MAN.ai=false; let lo=1e9,hi=-1e9,ys=[];
  for(let i=0;i<30*30;i++){ if(G.state!=='playing'){ G.teachQ=[]; G.state='playing'; } R.update(1/30); if(i>30*8){ lo=Math.min(lo,b.x); hi=Math.max(hi,b.x); ys.push(b.y); } }
  R.MAN.ai=true; const yMax=Math.max(...ys), yMin=Math.min(...ys);
  const top=R.cmdY(R.CMD_SPAN.top);   /* build 347: rows run from near the top of the screen (Keith: "It still never leaves the bottom half") */
  assert(yMin<top+25,'climbs back to the top: '+Math.round(yMin)); assert(yMax>top+80,'steps down the sky: '+Math.round(yMax)); assert(yMin<R.OZ_Y*0.3,'flies through the upper field'); assert(yMax+b.r<R.OZ_Y,'above the line: '+Math.round(yMax));
  assert(hi-lo>R.W*0.55,'crosses the sky: '+Math.round(hi-lo));
  const f=G.enemies.find(e=>e.type==='invader'&&e.esc===b); assert(f&&f.y>b.y,'escort below it');
});
await t('bombing run: the Commander flies a box over the top half, edge to edge, dropping zigzag shots', async()=>{
  const G=bossFight(10,'belt'), b=G.boss; R.MAN.ai=false; for(let i=0;i<30*6;i++) R.update(1/30); b.hp=b.maxhp*0.6; let lo=1e9,hi=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<30*30;i++){ if(G.state!=='playing'){ G.teachQ=[]; G.state='playing'; } R.update(1/30); if(i>30*3){ lo=Math.min(lo,b.x); hi=Math.max(hi,b.x); y0=Math.min(y0,b.y); y1=Math.max(y1,b.y); } }
  R.MAN.ai=true; assert.equal(R.BOSS_ST.cmd[b.st],'bomb');
  assert(hi-lo>R.W*0.7,'edge to edge: '+Math.round(hi-lo)); assert(y1-y0>120,'up and down: '+Math.round(y0)+'..'+Math.round(y1)); assert(y1+b.r<R.OZ_Y,'above the line');
});
console.log('All '+n+' passed'); process.exit(0);
