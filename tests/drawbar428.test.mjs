/* Build 202: a Splitter breaks into asteroids (build 271: two medium rocks, each breaking into two small ones) in its own colour, each with a tenth of its health and a health bar that shows from the start.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/splitter202.test.mjs */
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('build 428: the draw meter line fills with the real card draw meter and flashes once when a draw is earned',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,2), d=w.document;
  const bar=d.getElementById('drawBar'), fill=d.getElementById('drawFill');
  assert(bar&&fill,'the meter is in the battle header'); assert(d.getElementById('hud').contains(bar),'it sits inside the header');
  assert(G.thr&&G.thr.t>0&&G.thr.t<1e8,'level 2 has a draw threshold');
  R.renderHud(); assert.strictEqual(bar.hidden,false); assert.strictEqual(fill.style.width,'0%');
  R.thrAdd(G.thr.t*0.5); R.renderHud();
  assert(Math.abs(parseFloat(fill.style.width)-50)<0.5,'half the threshold shows half full: '+fill.style.width);
  assert(!bar.classList.contains('pop'),'no flash before a draw');
  const q=G.pickQ; R.thrAdd(G.thr.t*0.75); R.renderHud();
  assert.strictEqual(G.pickQ,q+1,'one draw earned');
  assert(Math.abs(parseFloat(fill.style.width)-25)<0.5,'the meter carries the extra over: '+fill.style.width);
  assert(bar.classList.contains('pop'),'a draw flashes the line');
  assert.strictEqual(errs.length,0,errs.join(' | '));
});
console.log(n+' passed'); process.exit(0);
