/* Build 250: target band. Each normal level's mob health is scaled by LVBAL[n] (elite levels unchanged); twists keep their share on top.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/band250.test.mjs */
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
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:5}}})}); const R=w.__rr;
const hpS=(lvl,el)=>{ R.startLevel(lvl,'belt',!!el); return R.G.hpS; };
await t('band table as tuned', async()=>{ assert.deepEqual(JSON.parse(JSON.stringify(R.LVBAL)),{3:1.21,4:1.21,5:1.22,6:0.53,7:0.59,8:0.72,9:0.89,10:0.61,11:0.85,12:0.82,13:0.95,14:2.77,15:1.44,16:2.75,17:1.46,18:0.9,19:0.99,20:1.13,21:2.92,22:2.24,23:2.28,24:1.12,25:0.86}); });
await t('a level scales by its band factor, others do not', async()=>{
  for(const [n,f] of [[14,2.77],[7,0.59],[1,1]]){ const a=hpS(n); const keep=R.LVBAL[n]; delete R.LVBAL[n]; const b=hpS(n); if(keep!==undefined) R.LVBAL[n]=keep; assert(Math.abs(a/b-f)<1e-9,n+': '+a/b); }
});
await t('elite levels are untouched', async()=>{ const a=hpS(14,true); const keep=R.LVBAL[14]; delete R.LVBAL[14]; const b=hpS(14,true); R.LVBAL[14]=keep; assert.equal(a,b); });
await t('twist share stays on top of the band', async()=>{ R.startLevel(13,'belt',false); assert(Math.abs(R.G.mutHp-R.MUTX.armHp)<1e-9); });   /* build 254: the twist is its softened effect only */
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
