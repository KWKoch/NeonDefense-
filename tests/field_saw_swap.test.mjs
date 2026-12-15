/* Build 191 shelved the Dimensional Field and brought the Buzz Saw back in its place. A save that owned, upgraded or equipped the field must find the saw
   owned, equipped in the same slot and carrying the field's upgrades and bonus skills, with nothing taken away. A new player buys the saw at the field's old price.
   Loads the real game page in jsdom (no cloud). Needs the jsdom package (npm i jsdom). Run: node tests/field_saw_swap.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{};
async function boot(store){
  const vc=new VirtualConsole(); const errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:12,sel:12}},gems:0,intro:1},o));
await t('the field is shelved and the saw is in play',async()=>{
  const w=await boot({}), R=w.__rr;
  assert.deepStrictEqual([...R.SHELVED],['mine','field','chain']); assert([...R.TABS].some(x=>x.id==='saw')&&![...R.TABS].some(x=>x.id==='field')); assert(R.WCTL.includes('saw')&&!R.WCTL.includes('field'));
});
await t('a new player does not own the saw and can buy it for 35 crystals',async()=>{
  const w=await boot({}), R=w.__rr;
  assert(!R.wOwned('saw')); R.cryAdd('pow',34); assert(!R.buyWeapon('saw'),'34 crystals is not enough'); R.cryAdd('pow',1); assert(R.buyWeapon('saw')); assert(R.wOwned('saw')); assert.deepStrictEqual([...R.loadout()],['saw']);
});
await t('a field owner gets the saw, equipped in the field slot',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{mortar:1,field:1}}),'nd_loadout_v1':JSON.stringify(['field','mortar'])}), R=w.__rr;
  assert(R.wOwned('saw')); assert.deepStrictEqual([...R.loadout()],['saw','mortar']); assert(!R.buyWeapon('saw'),'already owned, nothing to buy');
  assert.deepStrictEqual(JSON.parse(w.localStorage.getItem('nd_loadout_v1')),['saw','mortar'],'the new loadout is kept on the device');
});
await t('field upgrades and bonus skills carry over to the saw, and the field keeps its own',async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{fdps:9,frech:4,fdur:8,fwid:2,sdmg:12},tn:{field_pt:1,field_tx:1}}),'nd_loadout_v1':JSON.stringify(['chain','field'])}), R=w.__rr, P=R.P;
  assert(R.wOwned('saw'),'upgrading the field counts as owning it'); assert.deepStrictEqual([...R.loadout()],['laser','saw']);
  assert.strictEqual(P.lv.sdmg,12,'a saw line already higher is not lowered'); assert.strictEqual(P.lv.scool,4); assert.strictEqual(P.lv.ssz,6,'Big Blade is capped at its max');
  assert.strictEqual(P.lv.fdps,9); assert.strictEqual(P.lv.fdur,8); assert.strictEqual(P.lv.fwid,2);
  assert(P.tn.saw_pt&&P.tn.saw_tx&&!P.tn.saw_px&&!P.tn.saw_ap); assert(P.tn.field_pt&&P.tn.field_tx);
});
await t('the saw has a talent tree like the other base defenses, and Long Run is hidden',async()=>{
  const w=await boot({}), R=w.__rr;
  const src=html; assert(/saw:\{lines:\['sdmg','scool','ssz'\]/.test(src)); assert(/UP_HIDE=\[[^\]]*'sspd'/.test(src));
});
await t('a level with the saw equipped plays through without errors',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{saw:1,mortar:1}}),'nd_loadout_v1':JSON.stringify(['saw','mortar'])}), R=w.__rr; R.MAN.ai=true;
  R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let steps=0, saws=0, sx=null;
  while(steps<30*60*10&&G.state!=='won'&&G.state!=='over'){ if(G.state==='cards'){ R.pickCard(0); continue; } if(G.state!=='playing') G.state='playing'; R.update(1/30); steps++; if(G.saws.length&&sx===null) sx=G.saws[0].x; saws=Math.max(saws,G.saws.length); }
  assert(R.hasTool('saw')&&saws>0,'the saw launched'); assert(Math.abs(sx-64)<20,'it launches from the saw machine on the base (first slot), not the turret: '+sx); assert.strictEqual(G.state,'won');
});
console.log(n+' passed');
process.exit(0);
