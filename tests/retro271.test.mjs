/* Build 271 (Keith, Dec 24 2026: "Do all, but be able to revert the vector if I don't like it"): the retro arcade touches.
   Formation rush, the bonus courier, and the Vector art switch (shared with the menus) (the rock break is in splitter202.test.mjs).
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/retro271.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const W_EDGE=600;   /* past the right edge: forces a turn and a drop */
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('a formation moves sideways faster as it loses ships, up to 1.5x with one left, and reaches the line no sooner',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,8);
  R.spawnFormation(5,2,40,0,{warp:0}); const ms=G.enemies.filter(e=>e.type==='invader');   /* build 436: spawned straight in (no warp) so the march can be timed from its first frame */ const f=ms[0].form;
  assert.strictEqual(f.n0,10);
  R.update(0.01); assert(Math.abs(f.rush-1)<1e-9,'full formation at normal speed');
  for(let i=0;i<5;i++) ms[i].dead=true; R.update(0.01); assert(Math.abs(f.rush-(1+R.FORM.rush*0.5))<1e-9,'half left: '+f.rush);
  for(let i=5;i<9;i++) ms[i].dead=true; R.update(0.01); assert(Math.abs(f.rush-(1+R.FORM.rush*0.9))<1e-9,'one left: '+f.rush);
  const e=ms[9]; assert(Math.abs(Math.abs(e.vx)-f.vx*f.rush)<1e-6,'the last ship reports its real sideways speed for aiming');
  f.oy=100;   /* build 330: rows still above the screen glide in at FORM_ENTRY, so the march is measured once the front row shows */
  const oy=f.oy; f.dir=1; f.ox=200; R.update(0.1); assert(Math.abs((f.oy-oy)-0.7)<1e-6,'descent per second unchanged: '+(f.oy-oy));
  const y1=f.oy; f.dir=1; f.ox=W_EDGE; R.update(0.01); assert(Math.abs((f.oy-y1)-(26/f.rush+0.07))<1e-6,'edge drop shrinks with the rush: '+(f.oy-y1));
  assert.deepStrictEqual(errs,[]);
});
await t('the bonus courier: not a mob, only aimed turret rounds hit it, and a hit pays a free card pick',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,8);
  R.bonusSpawn(); const b=G.bonus; assert(b,'courier out'); assert(!G.enemies.includes(b),'not in the mob list');
  assert(b.y<R.OZ_Y-200,'it crosses the very top');
  b.x=300; b.vx=0; const q0=G.pickQ;
  G.bullets.push({x:300,y:b.y,vx:0,vy:0,dmg:1,pierce:0,hits:[],man:0}); R.updateBonus(0.001); assert(G.bonus,'an AI or ricochet round does not hit it');
  G.bullets.push({x:300,y:b.y,vx:0,vy:0,dmg:1,pierce:0,hits:[],man:1}); R.updateBonus(0.001); assert(!G.bonus,'an aimed round knocks it out');
  assert.strictEqual(G.pickQ,q0+1,'one free card pick');
  R.bonusSpawn(); G.bonus.x=700; R.updateBonus(0.01); assert(!G.bonus,'it leaves the field on its own');
  assert.deepStrictEqual(errs,[]);
});
await t('the turret round is marked as aimed in play, never for the simulator AI turret',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,8);
  G.bullets.length=0; R.fire(null); assert(G.bullets.length>0&&G.bullets.every(b=>b.man===1));
  R.MAN.ai=true; G.bullets.length=0; R.fire(null); assert(G.bullets.every(b=>b.man===0)); R.MAN.ai=false;
});
await t('a bonus courier sometimes comes from level 3, never before, and waits while a boss is out',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; let got=0;
  for(let i=0;i<60;i++){ R.startLevel(2,'belt',false); assert.strictEqual(R.G.bonusT,-1); }
  for(let i=0;i<200;i++){ R.startLevel(8,'belt',false); if(R.G.bonusT>0){ got++; assert(R.G.bonusT>=R.BONUS.t0&&R.G.bonusT<=R.BONUS.t1); } }
  assert(got>40&&got<120,'about 2 levels in 5: '+got+' of 200');
  const G=play(w,8); G.bonusT=0.05; G.boss={}; R.updateBonus(0.1); assert(!G.bonus,'held while a boss is out'); G.boss=null; R.updateBonus(0.1); assert(G.bonus,'comes once the boss is gone');
});
await t('the Vector art switch: on by default, saved, and off brings back the old fireball and filled hulls',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,8);
  assert.strictEqual(R.VEC.on,true,'on by default');
  const e=R.spawn('rock',300,300,{}); G.parts.length=0; R.explode(e); assert(G.parts.some(p=>p.seg),'line debris with the retro look');
  R.vecSet(false,true); assert.strictEqual(w.localStorage.getItem('nd-vec'),'0');
  G.parts.length=0; R.explode(e); assert(!G.parts.some(p=>p.seg),'no line debris with it off');
  const w2=await boot({'rave-rampart-v5':save({}),'nd-vec':'0'}); assert.strictEqual(w2.__rr.VEC.on,false,'off stays off after a reload');
  R.vecSet(true,true); R.render(0.016); assert.deepStrictEqual(errs,[]);
});
await t('the Vector art button in Settings also switches the battle look',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, d=w.document;
  R.openOrb(); const b=d.querySelector('[data-vec]'); assert(b,'button in Settings'); assert.strictEqual(b.textContent,'Vector art: On');
  b.click(); assert.strictEqual(R.VEC.on,false); assert.strictEqual(b.textContent,'Vector art: Off'); b.click(); assert.strictEqual(R.VEC.on,true);
});
await t('levels with formations, splitters and couriers play through with no errors, retro look on and off',async()=>{
  for(const on of [true,false]){ const w=await boot({'rave-rampart-v5':save({lv:{dmg:6,rate:4}}),'nd-vec':on?'1':'0'}), R=w.__rr;
    for(const lv of [8,14]){ R.startLevel(lv,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.bonusT=3;
      let seen=0; for(let s=0;s<30*60&&G.state!=='won'&&G.state!=='over';s++){ if(G.state==='cards') R.pickCard(0); if(G.state!=='playing'&&G.state!=='won'&&G.state!=='over') G.state='playing'; R.update(1/30); if(s%10===0) R.render(1/30); if(G.bonus) seen=1; }
      assert(seen,'courier crossed on level '+lv); }
    assert.deepStrictEqual(errs,[]); }
});
console.log(n+' passed'); process.exit(0);
