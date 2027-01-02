/* Build 449 (Keith, Jan 2 2027: "3 with 2 and 4, scaling with levels and capability. Fine tuned by health"): normal levels cap the mobs on screen.
   The next spawn waits, with the wave clock standing still, while the field (warps on their way included) plus what it brings would pass ONS_CAP;
   invaders and swarmers have their own limit, ONS_CHEAP of the cap. An empty field always takes the next event. Elite, endless and boss fights are not capped.
   No level is played. Needs jsdom. Run: node tests/ons449.test.mjs */
import assert from 'assert';
let lib; try{ lib=await import('./sim/lib.mjs'); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=await lib.boot();
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('PASS',name); };
const C=R.ONS_CAP;
t('the cap has a value for all 80 levels, rises with the level, and sits at 34 on level 9', ()=>{
  assert.equal(C.length,80); for(let i=1;i<80;i++) assert(C[i]>=C[i-1],'level '+(i+1)+' drops'); assert.equal(C[8],34); });
function field(lvl,rocks,invs,elite){ R.startLevel(lvl,'belt',!!elite); const G=R.G; G.state='playing'; G.enemies=[]; G.warps=[];
  for(let i=0;i<rocks;i++) R.spawn('rock',40+(i%12)*45,120+Math.floor(i/12)*40,{vx:0});
  for(let i=0;i<invs;i++){ const e=R.spawn('invader',40+(i%12)*45,300+Math.floor(i/12)*40,{vx:0}); e.type='invader'; }
  G.waveT=5; return G; }
const ev=(ch)=>({t:4,fn:()=>{},ch:ch||0});
t('a due event waits while the field is full, and goes when the field is empty', ()=>{
  let G=field(9,C[8],0); G.events=[ev()]; assert.equal(R.onsHold(),true);
  G=field(9,0,0); G.events=[ev()]; assert.equal(R.onsHold(),false); });
t('invaders and swarmers have their own limit inside the cap', ()=>{
  const sub=Math.round(C[8]*R.ONS_CHEAP);
  let G=field(9,0,sub-2); G.events=[ev(4)]; assert.equal(R.onsHold(),true,'a formation of 4 on top of '+(sub-2)+' cheap mobs should wait');
  G=field(9,0,sub-4); G.events=[ev(4)]; assert.equal(R.onsHold(),false);
  G=field(9,10,0); G.events=[ev(4)]; assert.equal(R.onsHold(),false,'rocks alone do not fill the cheap share'); });
t('the wave clock stands still while a spawn waits', ()=>{
  const G=field(9,C[8],0); G.events=[ev()]; const w0=G.waveT; R.update(0.2); assert(Math.abs(G.waveT-w0)<1e-9,'wave clock moved '+(G.waveT-w0)); assert.equal(G.events.length,1); });
t('elite is not capped', ()=>{ const G=field(9,C[8]+5,0,true); G.events=[ev()]; assert.equal(R.onsHold(),false); });
console.log('All '+n+' passed'); process.exit(0);
