/* Build 253: one barrel drawn at every Extra Barrels level, and three barrels in all while world 1 is the only world.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/barrels253.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], tr=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k==='translate') return (x,y)=>tr.push([x,y]); if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:5}},gems:0,intro:1,wown:{mortar:1}},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
/* build 273 (Keith, Dec 24 2026: card lines): barrels come only from the Spread Shot card, still three in all in world 1. The Extra Barrels line left the menu. */
await t('Extra Barrels is off the menu and a saved level stays in the save unread', async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{barrels:5}})}), R=w.__rr, u=R.UPS.find(x=>x.id==='barrels');
  assert(R.upHidden(u),'hidden from the menu'); assert.equal(R.P.lv.barrels,5,'save untouched');
  R.startLevel(3,'belt',false); R.G.bullets.length=0; R.fire(null); assert.equal(R.G.bullets.length,1,'one round a volley without Spread Shot');
});
await t('two Spread Shot picks make three barrels; Spread Shot+ removes the damage cost', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, c=R.CARDS.find(x=>x.id==='barrel');
  assert.equal(c.max,2); R.startLevel(3,'belt',false); const G=R.G;
  G.bullets.length=0; R.fire(null); const d1=G.bullets[0].dmg;
  G.boost.barrel=2; assert.equal(R.eligible(c),false,'no fourth barrel');
  /* build 309: barrels take turns, one round a shot, at full damage; Spread Shot+ adds 15% a barrel */
  G.bullets.length=0; R.fire(null); assert.equal(G.bullets.length,1,'one round a shot (barrels take turns)');
  assert(Math.abs(G.bullets[0].dmg-d1)<1e-6,'no damage cost for barrels');
  const xs=new Set(); for(let i=0;i<6;i++){ G.bullets.length=0; R.fire(null); xs.add(Math.round(G.bullets[0].vx)); } assert.equal(xs.size,3,'the three barrels take turns');
  G.boost.spr2=1; G.bullets.length=0; R.fire(null); assert(Math.abs(G.bullets[0].dmg-d1*1.3)<1e-6,'Spread Shot+ adds 15% for each extra barrel');
});
await t('the turret is drawn with one barrel at three barrels', async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{barrels:2}})}), R=w.__rr; R.startLevel(3,'belt',false); R.G.state='playing';
  tr=[]; R.paintStock({save:noop,restore:noop,rotate:noop,translate:(x,y)=>tr.push([x,y]),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop,arc:noop,fillRect:noop,quadraticCurveTo:noop},{t:0,n:1,k:1});
  assert(tr.every(([x])=>x===0),'no side-by-side barrel offsets');
  assert(/n:BRL_SHOW/.test(html)&&!/paintStock\(ctx,\{[^}]*n:barrelN\(\)/.test(html)&&!/paintTurret\(ctx,\{[^}]*n:barrelN\(\)/.test(html),'drawTurret draws one barrel');
});
await t('turret bonus skills need Pierce level 2 (build 273: Pierce is the third trunk)', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, n=R.TREE.turret.nodes.find(x=>x.id==='px');
  const st=R.tnState(Object.assign({w:'turret',key:'turret_px'},n)); assert(st.req.some(r=>r.txt==='Pierce level 2'),JSON.stringify(st.req));
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
