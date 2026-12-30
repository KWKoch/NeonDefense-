/* Build 369 (Keith, Dec 29 2026): "let's nerf the laser a bit. It never shuts off. Give it a finite amount of time it can run before overheating. And a
   cooling period." (build 371: both burning-ammo cards are offered again)
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/overheat369.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:5}},gems:0,intro:1,wown:{mortar:1,laser:1}},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const dummy=(R,x,y,type)=>{ const e=R.spawn(type||'rock',x,y,{}); e.vx=0; e.vy=0; e.hp=e.maxhp=1e9; e.res={k:1,b:1,e:1}; return e; };
const run=(R,s,dt=1/30)=>{ for(let k=0;k<Math.round(s/dt);k++) R.updateLaser(dt); };

await t('the laser overheats after its run time and cools before it can fire again', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={laser:true}; G.lasT=0;
  dummy(R,240,300); const RUN=R.LAS_OH_RUN, COOL=R.LAS_OH_COOL;
  assert(RUN>=6&&RUN<=12&&COOL>=1.5&&COOL<=4,'a light nerf: '+RUN+' s on, '+COOL+' s off');
  run(R,0.1); assert(G.las,'picks a target'); for(let k=0;k<90&&!G.las.on;k++) run(R,1/30); assert(G.las.on,'locks on (build 379: after its swing)'); run(R,RUN-0.4); assert(G.las&&!G.lasOH,'still firing just before the run time'); assert(G.lasH>0.9,'meter nearly full');
  run(R,0.5); assert(G.lasOH&&!G.las,'overheated, beam off'); assert(!R.wReady('laser'),'not ready while overheated');
  assert(!R.fireWeaponAt('laser',240,300),'cannot be fired by hand while overheated');
  run(R,COOL-0.3); assert(G.lasOH&&!G.las,'still cooling');
  run(R,0.5); assert(!G.lasOH,'cooled'); run(R,1.5); assert(G.las&&G.las.on,'fires again');
});
await t('the short lock between targets does not cool it; idle time does', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={laser:true}; G.lasT=0;
  const a=dummy(R,240,300); run(R,3); const h=G.lasH; a.hp=0; a.dead=true; dummy(R,260,320); run(R,0.2);
  assert(G.lasH>=h-1e-9,'lock gap keeps the heat'); G.enemies.forEach(e=>{ e.dead=true; }); G.enemies.length=0; run(R,3); assert.equal(G.lasH,0,'idle with nothing to shoot drains it');
});
await t('the heat meter shows on the button and draws in both looks', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={laser:true}; G.lasT=0; dummy(R,240,300);
  run(R,R.LAS_OH_RUN+1.2); assert(G.lasOH); R.renderTools(); const b=w.document.getElementById('toolLaser');
  assert(b.classList.contains('oh'),'button turns red'); assert(/^HOT /.test(w.document.getElementById('lasT').textContent),'button says HOT and the cooling time');
  for(const v of [false,true]){ R.vecSet(v); assert.equal(R.VEC.on,v); R.drawDefenses(); R.lasMeter(1); }
  assert.deepEqual(errs,[]);
});
await t('both burning-ammo cards are offered with the laser (build 371, Keith: "put the turret burn back in")', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,10); G.tools={laser:true,mortar:true};
  assert(R.eligible(R.CARDBY.amig),'Ignite Rounds offered'); assert(R.eligible(R.CARDBY.mhot),'Hot Shells offered');
});
await t('build 379/391/396: the laser holds still, swings to a new target and locks before it fires (time to target)', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={laser:true}; G.lasT=0;
  const a=dummy(R,40,300); G.lasA=1.3; run(R,1/30); assert(G.las&&!G.las.on,'no beam on the first frame'); const h0=a.hp;   /* emitter pointing far right, target far left */
  run(R,0.4); assert(!G.las.on&&a.hp===h0,'no damage while it waits'); assert.equal(G.lasA,1.3,'build 398: the emitter holds still for the wait');
  run(R,0.2); assert(G.lasA<1.3,'then it turns'); assert(!G.las.on&&a.hp===h0,'still turning, no damage'); for(let k=0;k<90&&!G.las.on;k++) run(R,1/30); assert(G.las.on,'locked');
  G.las=R.lasNew(a); run(R,0.4); assert(!G.las.on,'already aimed, still locking at 0.4 s (build 391: 0.5 s wait)'); for(let k=0;k<30&&!G.las.on;k++) run(R,1/30); assert(G.las.on,'locks once the 0.5 s wait is over');
  const t1=G.las; const b=dummy(R,440,300); G.las=R.lasNew(b); run(R,1/30); assert(!G.las.on,'a new target needs a new swing');
  assert(R.LAS_TURN>=1.5&&R.LAS_TURN<=8&&R.LAS_SETTLE===0.5,'a 0.5 s lock (build 391, Keith)');
});
await t('build 394: the second split beam waits the lock on each new target too', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={laser:true}; G.lasT=0; G.boost=Object.assign(G.boost||{},{lsplit:1});
  const a=dummy(R,200,300), c=dummy(R,230,300); for(let k=0;k<120&&!(G.las&&G.las.on);k++) run(R,1/30); assert(G.las&&G.las.on,'main beam locked');
  run(R,1/30); assert(G.las2,'second beam picks a target'); const o=G.las2.e, h0=o.hp; run(R,0.4); assert.equal(o.hp,h0,'no damage from the second beam before 0.5 s');
  run(R,0.2); assert(o.hp<h0,'second beam burns after the wait');
});
console.log(n+' passed'); process.exit(0);
