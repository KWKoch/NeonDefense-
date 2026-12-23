/* Build 258: the Snap Lock in-run card is gone; Residual Heat replaces it: when the laser moves to a new target it keeps 30/45/60% of its heat.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/resheat258.test.mjs */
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
const w=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['laser'])}); const R=w.__rr;
await t('Snap Lock is gone, Residual Heat is in', async()=>{ assert(!R.CARDBY.lfast); const c=R.CARDBY.lres; assert(c&&c.w==='laser'&&c.max===3); assert(/keeps 30% of its heat/.test(c.txt(1))); assert(/60%/.test(c.txt(3))); });
await t('lock time no longer changes with cards', async()=>{ const a=R.lasRet(); assert(a>0.4&&a<0.6,'lock '+a); });
await t('heat carries to the next target after a kill', async()=>{
  R.MAN.ai=false; R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9;
  assert(R.eligible(R.CARDBY.lres),'offered with the laser equipped'); R.applyCard(R.CARDBY.lres); R.applyCard(R.CARDBY.lres); R.applyCard(R.CARDBY.lres);
  const a=R.spawn('rock',200,300,{vx:0}); a.hp=a.maxhp=1e9; const b=R.spawn('rock',260,300,{vx:0}); b.hp=b.maxhp=1e9; a.vy=b.vy=0;
  G.las={e:a,t:2.5}; a.dead=true; R.updateLaser(1/60); assert(!G.las||G.las.e!==a);
  for(let i=0;i<60&&!G.las;i++){ a.dead=true; b.vy=0; R.updateLaser(1/60); }
  assert(G.las&&G.las.e===b,'locked the next mob'); assert(G.las.t>=2.5*0.6-0.05&&G.las.t<=2.5*0.6+0.2,'kept heat '+G.las.t);
});
await t('without the card a new target starts cold', async()=>{ R.lasLastT=2.5; const G=R.G; G.boost={}; const n=R.lasNew({},false); assert.equal(n.t,0); });
await t('the beam stays on its target and keeps heating when there is no reason to switch', async()=>{
  R.MAN.ai=false; R.startLevel(3,'belt',false); const G=R.G; G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9;
  const a=R.spawn('rock',200,300,{vx:0}); a.hp=a.maxhp=1e9; a.vy=0; G.las={e:a,t:0};
  for(let i=0;i<60;i++){ a.vy=0; R.updateLaser(1/60); }
  assert(G.las&&G.las.e===a,'same target'); assert(G.las.t>0.9,'heat built '+G.las.t);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
