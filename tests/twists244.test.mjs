/* Build 244: every level twist keeps its idea with half its old effect.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/twists244.test.mjs */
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
await t('each twist has half its old effect',()=>{
  const X=R.MUTX, M=R.MUTRES;
  assert.equal(M.ionized.e,0.7); assert.equal(M.hardened.k,0.72); assert.equal(M.bunkered.b,0.72);
  assert.equal(X.swiftSp,1.125); assert.equal(X.swiftHp,0.925); assert.equal(X.armHp,1.15); assert.equal(X.armCnt,0.925); assert.equal(X.denseCnt,1.1); assert.equal(X.denseHp,0.9); assert.equal(X.warpP,0.25);
});
await t('Swift (level 6) and Dense (level 7) use the softer numbers in a run',()=>{
  let G=play(w,6); assert.equal(G.prof.mut,'swift'); assert.equal(G.mutSp,1.125); assert.equal(G.mutHp,0.925);
  G=play(w,7); assert.equal(G.prof.mut,'dense');
  G=play(w,13); assert.equal(G.prof.mut,'armored'); assert(Math.abs(G.mutHp-1.15*2.6)<1e-9,'level 13 has the twist and its x2.6 compensation (build 248)');
  G=play(w,7); assert(Math.abs(G.mutHp-0.9*0.7)<1e-9,'level 7 eases');
  G=play(w,9); assert.equal(G.mutHp,1,'non-twist level untouched');
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
