/* Build 228 (Keith, Dec 18 2026: "after starting the level mobs don't appear for up to 5ish seconds. They need to start on click"): every level's
   first wave launches its first mob FIRST_T s after the start. Loads the real game page in jsdom (no cloud). Needs jsdom. Run: node tests/start228.test.mjs */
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
const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
await t('the first mob of every level launches right after the start, normal and elite',async()=>{
  assert(R.FIRST_T<=0.5);
  for(const el of [false,true]) for(let lv=2;lv<=25;lv++){
    R.startLevel(lv,'belt',el); const G=R.G; const t0=Math.min(...G.events.map(q=>q.t));
    assert(t0<=R.FIRST_T+1e-6,(el?'E':'N')+lv+': first mob at '+t0.toFixed(2)+' s');
    let first=null; for(let i=0;i<30*3&&first===null;i++){ G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); if(G.state!=='playing') G.state='playing'; G.pickQ=0; R.update(1/30); if(G.enemies.length) first=i/30; }
    assert(first!==null&&first<=2,(el?'E':'N')+lv+': a mob is on the field within 2 s ('+first+')');
  }
});
assert(!errs.length,errs.join(' | '));
console.log(n+' passed'); process.exit(0);
