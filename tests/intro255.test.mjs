/* Build 255: the level intro gets its own dark panel above the field, and the canvas WAVE line is not drawn under it.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/intro255.test.mjs */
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
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:18}}})}); const R=w.__rr, d=w.document; const b=d.getElementById('banner');
await t('every level start gets the intro panel, level 1 included', async()=>{ for(const n of [1,18]){ play(w,n); assert(b.classList.contains('intro'),'level '+n); assert(R.G.introOn); } });
await t('no WAVE line under the intro', async()=>{ const G=play(w,18); G.wave=1; G.tag={t:0.5,color:'#0ff',text:'WAVE 1 / 17'}; assert.equal(R.tagShown(),false); });
await t('the WAVE line comes back once the intro ends', async()=>{ const G=R.G; b.dispatchEvent(new w.Event('animationend')); assert.equal(G.introOn,false); G.tag={t:0.5,color:'#0ff',text:'WAVE 2 / 17'}; G.wave=2; assert.equal(R.tagShown(),true); });
await t('the panel style sits above the field', async()=>{ const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n'); assert(/#banner\.intro\{z-index:6;[^}]*background:rgba\(3,6,14,\.86\)/.test(css)); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
