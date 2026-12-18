/* Build 226 (Keith, Dec 18 2026: "The carrier is op. Let's slow it way down, and make a max of two on screen at a time"): Carriers drop their pack
   every 12 s instead of 5, and no more than two are on the field; a third waits until one is gone.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/carrier226.test.mjs */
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
const start=()=>{ R.startLevel(12,'belt',true); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.pickQ=0; return G; };
const step=(G,secs)=>{ for(let i=0;i<secs*30;i++){ G.teachQ=[]; G.pickQ=0; if(G.state!=='playing') G.state='playing'; G.hp=G.maxHp=1e9; for(const e of G.enemies) if(!e.dead&&e.type==='drop') e.hp=e.maxhp=1e9; R.update(1/30); } };
const live=(G,ty)=>G.enemies.filter(e=>!e.dead&&e.type===ty).length;

await t('a Carrier drops its pack every 12 seconds, first after 5',async()=>{
  assert.strictEqual(R.CAR_GAP,12); assert.strictEqual(R.CAR_FIRST,5); assert.strictEqual(R.CARRIER_LIVE,2);
  const G=start(); const c=R.spawn('drop',300,140,{cargo:'swarm'}); c.y=140;
  const packs=()=>6-(c.dc===undefined?6:c.dc);
  step(G,4.5); assert.strictEqual(packs(),0,'no pack before 5 s');
  step(G,1); const p1=packs(); assert.strictEqual(p1,1,'first pack at 5 s');
  step(G,10.5); assert.strictEqual(packs(),p1,'nothing more for 12 s');
  step(G,1.5); assert.strictEqual(packs(),2,'second pack at 17 s');
});

await t('no more than two Carriers on the field; a third waits for a gap',async()=>{
  const G=start(); const a=R.spawn('drop',200,140,{cargo:'swarm'}), b=R.spawn('drop',400,140,{cargo:'swarm'});
  R.paceD(()=>R.spawn('drop',300,-40,{cargo:'swarm'}),{d:0,b:0,c:1})();
  assert.strictEqual(live(G,'drop'),2,'third Carrier held back');
  step(G,3); assert.strictEqual(live(G,'drop'),2,'still held while two are up');
  a.dead=true; G.enemies.splice(G.enemies.indexOf(a),1); step(G,2);
  assert.strictEqual(live(G,'drop'),2,'third Carrier comes in once one is gone');
});
assert(!errs.length,errs.join(' | '));
console.log(n+' passed'); process.exit(0);
