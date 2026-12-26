/* Build 257: Ignite replaces Quick Lock on the laser (same line id lret). While the beam is on a mob it burns for 5% of the base beam damage per second a level,
   in 0.5 s ticks, and keeps ticking 3 more times after the beam moves off. The lock time is fixed.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/ignite257.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], rects=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k==='fillRect') return (x,y,ww,h)=>rects.push({x,y,w:ww,h,f:st.fillStyle}); if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['laser'])}); const R=w.__rr;
const u=R.UPS.find(x=>x.id==='lret');
await t('the line is Ignite, not Quick Lock', async()=>{ assert.equal(u.name,'Ignite'); assert.equal(u.max,32); assert(/40% of beam damage per second as a burn while the beam is on, lasting 3 ticks/.test(u.txt(32)),u.txt(32));   /* build 264: twice the steps */ });
await t('levels raise the burn, not the lock time', async()=>{ R.P.lv.lret=0; const a=R.lasRet(), x0=R.ignX(); R.P.lv.lret=32; const b=R.lasRet(), x8=R.ignX(); assert.equal(a,b); assert.equal(x0,0); assert(Math.abs(x8-0.4)<1e-9); });
await t('burns while the beam is on, then 3 more ticks after it moves', async()=>{
  R.P.lv.lret=32; R.MAN.ai=false; R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9;
  const m=R.spawn('rock',200,300,{vx:0}); m.hp=m.maxhp=1e6; m.res={k:1,b:1,e:1}; m.vet=0;
  const b={e:m,t:0};
  for(let i=0;i<60;i++){ G.time+=1/60; R.lasBurn(b,1/60,1); R.ignTick(1/60); }   // 1 s with the beam on
  assert(m.ign&&m.ign.dps>0,'burning while on');
  const before=m.hp; for(let i=0;i<300;i++){ G.time+=1/60; R.ignTick(1/60); }   // 5 s with the beam off
  const lost=before-m.hp;
  assert(!m.ign,'burn ends after the linger');
  const exp=3*0.5*(0.4*w.__rr.ST.ldps(R.P.lv.ldps||0));
  assert(lost>0,'kept burning after the beam left');
  assert(lost<=exp*1.6+1e-6,'about 3 ticks after: '+lost+' vs '+exp);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
