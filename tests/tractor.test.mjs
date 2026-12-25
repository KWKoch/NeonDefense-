/* Build BNUM (Keith, Dec 25 2026: "It's OK that shield drones change the movement pattern of a mob they are protecting, but let's show it as having a tractor
   beam pulling it"). Needs jsdom (npm i jsdom). Run: node tests/tractor.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const W_EDGE=600;   /* past the right edge: forces a turn and a drop */
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };


await t('a tractor beam joins a drone to each mob riding behind it, and to its escorted mob only while it pushes it',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14);
  const d=R.spawn('shield',300,200,{},true), b=R.spawn('brute',300,154,{vx:0,lead:d,ax:0,ay:-46},true), x=R.spawn('rock',100,100,{},true);
  let p=R.tractorPairs(); assert.strictEqual(p.length,1); assert(p[0][0]===d&&p[0][1]===b);
  const e=R.spawn('shield',420,260,{lead:b,ax:0,ay:42},true); p=R.tractorPairs(); assert.strictEqual(p.length,1,'an escort drone following a mob draws no beam');
  b.tbD=e; b.tbT=G.time; assert.strictEqual(R.tractorPairs().length,2,'the escort drone pushing its mob draws one');
  G.time+=0.5; assert.strictEqual(R.tractorPairs().length,1,'and stops once the push ends');
  d.dead=true; assert.strictEqual(R.tractorPairs().length,0,'no beam from a dead drone');
});
await t('the beam draws in the vector and classic look with no errors',async()=>{
  for(const on of ['1','0']){ const w=await boot({'rave-rampart-v5':save({}),'nd-vec':on}), R=w.__rr, G=play(w,14);
    const d=R.spawn('shield',300,200,{},true); R.spawn('chunk',300,154,{vx:0,lead:d,ax:0,ay:-46},true); R.render(0.016); R.drawTractors(); assert.deepStrictEqual(errs,[]); }
});
console.log(n+' passed'); process.exit(0);
