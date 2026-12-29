/* Build 281 (Keith, Dec 24 2026: "Let's make the pass money only. And offer a one time month, monthly, and annual"): the season pass is sold for money only:
   one season $4.99, monthly $3.99, yearly $29.99. A running subscription turns premium on. Loads the real game in jsdom. Needs jsdom. Run: node tests/pass281.test.mjs */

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
const w=await boot({}); const R=w.__rr; const DAY=864e5;
R.P.prem={}; R.P.sub=null;
await t('no gem price; the money options with their prices (one season and monthly; build 365 dropped yearly)', async()=>{
  assert.equal(R.COST.pass,undefined); const g=R.P.gems=5000; R.buyGems('pass'); assert.equal(R.P.gems,g,'gems cannot buy the pass'); assert(!R.premActive());
  const h=R.seasonHtml(); assert(!/data-gem="pass"/.test(h)); for(const p of ['$4.99','$3.99']) assert(h.includes(p),p); assert(!h.includes('$29.99')&&!/Yearly/.test(h),'build 365 (Keith: "pull the yearly out"): no yearly option');
  assert(!/data-sku="pass/.test(h),'buttons wait for store billing (not the test account)');
});
await t('one season: premium for this season only', async()=>{ R.grantSku('pass'); assert(R.premActive()); R.P.prem={}; assert(!R.premActive()); });
await t('monthly subscriptions keep premium on while they run and stack', async()=>{
  const now=Date.now(); R.grantSku('passm'); assert(R.premActive()); assert(Math.abs(R.P.sub.u-(now+30*DAY))<5000); assert.equal(R.P.sub.p,'m');
  R.grantSku('passm'); assert.equal(R.P.sub.p,'m'); assert(Math.abs(R.P.sub.u-(now+60*DAY))<5000,'time adds on');
  const u=R.P.sub.u; R.grantSku('passy'); assert.equal(R.P.sub.u,u,'build 365: no yearly sku grants anything');
  assert(/Monthly pass active until/.test(R.seasonHtml()));
  R.P.sub={p:'m',u:Date.now()-1000}; assert(!R.premActive(),'an ended subscription stops');
});
await t('the ownership vault keeps a subscription', async()=>{ R.P.sub={p:'y',u:Date.now()+10*DAY}; R.save(); const u=R.P.sub.u; R.P.sub=null; R.hydrate(JSON.stringify(Object.assign({},JSON.parse(w.localStorage.getItem('rave-rampart-v5')||'{}')))); assert(R.P.sub&&R.P.sub.u>=u-2000&&R.premActive(),'restored (the vault keeps the latest end it has seen)'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
