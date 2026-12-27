/* Build 326 (Keith, Dec 27 2026: "make sure that updates happen, but they only get pushed on load, and that players don't lose progress in the middle of runs.
   We can go ahead and force them to update after a level run, but not in between. So updates only get pushed on load, or require a forced accept update in
   between runs. So only when they're on the menu screens."). Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/update326.test.mjs */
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
import fs2 from 'fs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const w=await boot({}); const R=w.__rr, U=w.__upd, d=w.document; let went=0; U.go=()=>{ went++; };
const B=w.__BUILD; const card=()=>d.getElementById('updov');
await t('a newer build found while the page loads (on the menu) reloads straight away', async()=>{
  U.reset(); went=0; w.sessionStorage.clear(); R.G.state='armory'; U.found(B+1,true); await sleep(50); assert.equal(went,1,'reloaded'); assert(!card(),'no card needed');
});
await t('found mid-run: no reload and no card during the run, its picks, pause, the win or the loss screen', async()=>{
  U.reset(); went=0; w.sessionStorage.clear(); for(const st of ['playing','cards','shop','paused','teach','ctl','won','over']){ R.G.state=st; U.found(B+1,false); U.maybe(); await sleep(20); assert(!card(),'no card in '+st); assert.equal(went,0,'no reload in '+st); }
});
await t('back on a menu screen, a full-screen Update ready card appears; its only button saves and reloads', async()=>{
  { const io=d.getElementById('introov'); if(io) io.remove(); }
  R.G.state='armory'; U.maybe(); const c=card(); assert(c,'card on the menu'); assert(/Update ready/.test(c.textContent)); const bs=c.querySelectorAll('button'); assert.equal(bs.length,1,'no way to skip it'); assert(/Update now/.test(bs[0].textContent));
  bs[0].click(); await sleep(50); assert.equal(went,1,'reloaded on Update now');
});
await t('found at load while a run is somehow going waits for the menu too', async()=>{
  U.reset(); went=0; w.sessionStorage.clear(); R.G.state='playing'; U.found(B+1,true); await sleep(30); assert.equal(went,0); assert(!card()); R.G.state='armory'; U.maybe(); assert(card());
});
await t('the service worker never reloads the page, and the old mid-run banner is gone', async()=>{
  const html=fs2.readFileSync(REPO+'/index.html','utf8'); assert(!/controllerchange[^\n]*location\.reload/.test(html),'no reload on a new service worker'); assert(!/Update ready\. Tap to reload/.test(html),'no mid-run banner');
});
console.log('All '+n+' passed'); process.exit(0);
