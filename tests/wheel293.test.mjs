/* Build 293 (Keith, Dec 24 2026: "Make the turret boost ad trap a wheel spin that you watch an ad or purchase spins for in game boost." and "It should be a
   tap, then fly over"): the Battle screen's Boost wheel button opens a wheel over the screen with its odds listed; one spin per level, free by ad or bought
   with gems (never on portals); the result is one boost for the next run. Build 353 (Keith, Dec 28 2026: "Yeah remove that"): the built-in +20% turret
   fire rate (BASE_HASTE) is gone, so the base is 1 and the wheel's Rapid fire gives 1.2.
   Loads the real game in jsdom. Needs jsdom. Run: node tests/wheel293.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','');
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
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({'neon-defense-v1':JSON.stringify({lv:{},prog:{belt:{best:9,sel:5}},gems:0,intro:1})}); const R=w.__rr, d=w.document;
R.P.prog={belt:{best:9,sel:5,perf:{},eclr:{},stars:{}}}; R.P.world='belt'; R.P.en=99; R.P.wb=''; R.P.spins=0;
const wo=()=>d.getElementById('wheelov'), tap=sel=>{ const b=wo().querySelector(sel); assert(b,'button '+sel); b.click(); }, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const settle=()=>{ const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing'; };

await t('odds add to 100, every slice is listed with its odds, slices are sized by their odds, and no boost beats the old +20%', async()=>{
  assert.equal(R.WHEEL.reduce((a,x)=>a+x.p,0),100); for(const x of R.WHEEL) if(x.x&&x.id!=='haul') assert(x.x<=1.25,x.id);
  R.toArmory(); R.UI.nav='battle'; R.renderArmory(); d.querySelector('[data-act="wheel"]').click(); assert(!wo().hidden,'flies over the Battle screen'); assert.equal(R.G.state,'armory');
  const h=wo().innerHTML; for(const x of R.WHEEL) assert(new RegExp(x.name+'[\\s\\S]*?'+x.p+'%').test(h),x.id+' odds shown');
  let a=0; for(const x of R.WHEEL){ const b=a+x.p*3.6; assert(h.includes(x.c+' '+a+'deg '+b+'deg'),x.id+' slice size'); a=b; }
  const c={}; for(let i=0;i<10000;i++){ const id=R.wheelPick(i/100); c[id]=(c[id]||0)+1; } for(const x of R.WHEEL) assert.equal(c[x.id],x.p*100,x.id+' covers exactly its odds of the draw');
});

await t('every run keeps its built-in +20% fire rate; the boost adds only on the run it was won for', async()=>{
  R.startLevel(3,'belt',false); settle(); const h0=R.turretHaste(); assert(Math.abs(h0-1)<1e-9,'base '+h0);
  R.P.wb='rate'; R.startLevel(3,'belt',false); settle(); assert(Math.abs(R.turretHaste()-1.2)<1e-9,'Rapid fire'); assert.equal(R.P.wb,'','used up');
  R.startLevel(3,'belt',false); settle(); assert(Math.abs(R.turretHaste()-1)<1e-9,'next run back to base');
  R.P.wb='hull'; R.startLevel(3,'belt',false); const hp=R.G.maxHp; R.startLevel(3,'belt',false); assert(Math.abs(hp/R.G.maxHp-1.25)<1e-9,'Thick hull');
  R.P.wb='dmg'; R.startLevel(3,'belt',false); assert.equal(R.wbX('dmg'),1.2); R.startLevel(3,'belt',false); assert.equal(R.wbX('dmg'),1);
  R.P.wb='card'; R.startLevel(3,'belt',false); assert(R.G.pickQ>=1,'Head start pick'); settle(); R.toArmory();
});

await t('a free spin (VIP holder, no ad; build 365) lands one boost, then the wheel waits for the next level', async()=>{
  R.P.vip=Date.now()+864e5; R.P.wb=''; R.wheelOpen(); tap('[data-w="ad"]'); assert(R.P.wb&&R.WHEELBY[R.P.wb],'boost saved at once');
  if(R.P.wb==='rev'){ await sleep(3300); R.P.wb=''; R.wheelOpen(); tap('[data-w="ad"]'); }   /* a Revive token spins again once the first turn ends (the wheel ignores taps mid-turn) */
  for(let i=0;i<40&&!/Ready for your next level/.test(wo().innerHTML);i++) await sleep(200);   /* the turn's 3.1 s timer can run late on a busy CI runner */
  assert(/Ready for your next level/.test(wo().innerHTML)); assert(!wo().querySelector('[data-w="ad"]'),'one spin per level');
  tap('[data-w="x"]'); assert(wo().hidden); assert(/ready/.test(d.querySelector('[data-act="wheel"]').textContent));
  R.P.vip=0;
});

await t('bought spins cost gems and are used one per level; Revive token pays at once', async()=>{
  const X=R.GEMX; R.P.wb=''; R.P.gems=100*X; R.wheelOpen(); tap('[data-w="b5"]'); assert.equal(R.P.spins,5); assert.equal(R.P.gems,40*X); tap('[data-w="b1"]'); assert.equal(R.P.spins,6); assert.equal(R.P.gems,25*X);
  R.P.gems=0; tap('[data-w="b1"]'); assert.equal(R.P.spins,6,'not enough gems');
  tap('[data-w="use"]'); assert.equal(R.P.spins,5); assert(R.P.wb); await sleep(3300);
  R.P.wb=''; const r0=+R.P.rev||0; R.wheelSpin(99.5); assert.equal(R.P.wb,'rev'); assert.equal(R.P.rev,r0+1,'revive token at once'); await sleep(3300);
  R.startLevel(3,'belt',false); assert.equal(R.G.wb||'','','a revive token is not a run boost'); settle(); R.toArmory(); R.wheelClose();
});

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
