/* Build 238: each in-run card in the Shop plays a looping preview scene. Run: node tests/cdemo238.test.mjs */
/* Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). */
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
await t('every card in the Shop has a preview that draws without errors', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, doc = w.document; R.P.gems = 0;
  const keys = Object.keys(R.CU_PRICE).filter(k => k !== 'ajet');
  for (const k of keys) { assert(R.CDEMO[k], 'scene for ' + k); assert(R.cuTxt(k).length > 10, 'text for ' + k);
    const cv = doc.createElement('canvas'); cv.width = 600; cv.height = 300; const g = cv.getContext('2d');
    for (const tt of [0, 0.3, 0.7, 1.2, 1.7, 2.2, 3.1, 3.9, 4.3]) R.CDEMO[k](g, tt); }
  R.toArmory(); R.UI.nav = 'shop'; R.UI.stab = 'cards'; R.renderArmory();
  /* build 271: cards are tiles; each tile's sheet shows its preview */
  const cvs = []; for (const k of keys) { R.UI.gs = 'c:' + k; R.renderArmory(); const c = doc.querySelector('.gsheet canvas[data-cd]'); if (c) cvs.push(c.dataset.cd); } R.UI.gs = '';
  assert(keys.every(k => cvs.includes(k)), 'shop shows a preview on every card: ' + cvs.join(','));
});
process.exit(0);
