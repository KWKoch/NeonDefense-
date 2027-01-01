/* Build 424 (Keith, Jan 1 2027: "remove all 4, but we are going to utilize warp as a mob mechanic, and we may add that specific mechanic to types of waves or
   chapters"; build 406 had removed Ionized, Hardened and Bunkered): no normal or elite level has a twist, and the warp-in code stays for the elite Ambush doctrine.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/notwists424.test.mjs */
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
const w=await boot({}); const R=w.__rr;
/* build 423 elite doctrines, taken before the twists were removed: the old twist roll still draws its numbers, so each elite level keeps these */
const DOC={"e":{"1":"surge","2":"surge","3":"surge","4":"surge","5":"surge","6":"surge","7":"pincer","8":"veterans","9":"pincer","10":"veterans","11":"ambush","12":"pincer","13":"ambush","14":"surge","15":"ambush","16":"surge","17":"surge+convoy","18":"pincer+veterans","19":"pincer+convoy","20":"surge+convoy","21":"ambush+surge","22":"pincer+convoy","23":"pincer+ambush","24":"veterans+ambush","25":"ambush+surge","26":"pincer+veterans","27":"ambush+surge","28":"ambush+surge","29":"pincer+ambush","30":"pincer+ambush","31":"pincer+surge","32":"ambush+pincer","33":"veterans+surge","34":"ambush+pincer","35":"ambush+surge","36":"surge+convoy","37":"convoy+pincer","38":"pincer+surge","39":"veterans+pincer","40":"veterans+surge","41":"ambush+veterans","42":"surge+ambush","43":"convoy+veterans","44":"pincer+surge","45":"convoy+pincer","46":"ambush+pincer","47":"surge+ambush","48":"surge+pincer","49":"ambush+pincer","50":"pincer+surge","51":"ambush+pincer","52":"convoy+veterans","53":"surge+pincer","54":"surge+pincer","55":"veterans+pincer","56":"surge+veterans","57":"veterans+surge","58":"convoy+ambush","59":"veterans+surge","60":"surge+ambush","61":"pincer+ambush","62":"ambush+convoy","63":"veterans+surge","64":"pincer+ambush","65":"ambush+veterans","66":"ambush+surge","67":"pincer+surge","68":"pincer+ambush","69":"convoy+ambush","70":"ambush+pincer","71":"veterans+convoy","72":"pincer+ambush","73":"surge+pincer","74":"veterans+ambush","75":"veterans+convoy","76":"veterans+pincer","77":"surge+convoy","78":"pincer+ambush","79":"veterans+ambush","80":"surge+ambush"}};
await t('no level, normal or elite, has a twist',()=>{
  for(const e of [0,1]) for(let lv=1;lv<=80;lv++){ const p=R.profileFor(R.WORLDS[0],lv,!!e);
    assert(!p.mut&&!p.mut2,(e?'elite ':'level ')+lv+' has a twist: '+[p.mut,p.mut2].filter(Boolean).join('+'));
    if(e&&DOC.e[lv]!==undefined) assert.equal((p.doc||[]).join('+'),DOC.e[lv],'elite '+lv+' doctrines changed'); }
  assert.deepEqual(Object.keys(R.MUTS),[]); assert.deepEqual(Object.keys(R.MUTX),[]); assert.deepEqual(Object.keys(R.MUTRES),[]);
});
await t('old twist levels play with no twist health, speed or count',()=>{
  for(const lv of [6,7,13,11,22]){ R.startLevel(lv,'belt',false); const G=R.G; assert.equal(G.mutHp,1,'level '+lv+' health'); assert.equal(G.mutSp,1,'level '+lv+' speed'); assert(!G.prof.mut,'level '+lv+' twist'); }
  const r=R.mutRes({k:1,b:1,e:1}); assert.deepEqual(r,{k:1,b:1,e:1});
});
await t('the warp-in code stays (elite Ambush, phantoms)',()=>{ assert.equal(typeof R.warpIn,'function'); assert.equal(typeof R.warpMaxY,'function'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
