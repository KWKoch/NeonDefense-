/* Build 259: three crystals. Verdant and Aurum merge into one crystal; all three are renamed Ruby (power), Diamond (speed), Olivine (range, size, capacity).
   Saved unspent Verdant moves into Olivine once. Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/crystals259.test.mjs */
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
await t('three crystals with Milky Way names', async()=>{ assert.equal(R.CTYPES?R.CTYPES.length:3,3); const d=w.document; R.P=R.newP(); R.cryAdd('pow',5); R.cryAdd('tmp',6); R.cryAdd('cap',7);
  assert.equal(R.cry('pow'),5); assert.equal(R.cry('tmp'),6); assert.equal(R.cry('cap'),7); assert.equal(R.cry('rch'),7,'old Verdant id reads the merged crystal'); });
await t('Verdant drops and costs go to the merged crystal', async()=>{ R.P=R.newP(); R.cryAdd('rch',4); assert.equal(R.cry('cap'),4); R.crySpend('rch',3); assert.equal(R.cry('cap'),1); });
await t('a range line is paid with the merged crystal', async()=>{ R.P=R.newP(); const u=R.UPS.find(x=>x.ty==='rch'); R.cryAdd('cap',500); const before=R.cry('cap'); const c=R.upCost(u,0); assert(R.cry(u.ty)>=c); R.crySpend(u.ty,c); assert.equal(R.cry('cap'),before-c); });
await t('saved Verdant moves into Olivine once', async()=>{
  R.P=R.newP(); R.loadCry({ce:{pow:20,tmp:10,rch:13,cap:9,frt:0},cs:{pow:5,tmp:0,rch:3,cap:2,frt:0}});
  assert.equal(R.cry('cap'),(9-2)+(13-3),'7 Aurum + 10 Verdant'); assert.equal(R.cry('pow'),15);
  const again={ce:Object.assign({},R.P.ce),cs:Object.assign({},R.P.cs)}; R.P=R.newP(); R.loadCry(again); assert.equal(R.cry('cap'),17,'no double count on reload');
});
await t('names on screen', async()=>{ const s=fs.readFileSync(REPO+'/index.html','utf8'); assert(/pow:\{name:'Ruby'/.test(s)&&/tmp:\{name:'Diamond'/.test(s)&&/cap:\{name:'Olivine'/.test(s)); assert(/CTYPES=\['pow','tmp','cap'\], CW=\{pow:46,tmp:26,cap:28\}/.test(s)); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
