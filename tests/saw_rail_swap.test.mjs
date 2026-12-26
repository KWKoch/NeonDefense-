/* Build 201 shelved the Buzz Saw (Keith disliked its look) and put the Railgun in its place. Build 191 had already turned the Dimensional Field into the saw,
   so a save that owned, upgraded or equipped the saw or the old field must find the railgun owned, equipped in the same slot and carrying the saw's upgrades
   (Razor Edge -> Slug Mass, Frenzy -> Fast Capacitor, Big Blade -> Wide Bore) and bonus skills, with nothing taken away. A new player buys the railgun at the
   saw's old price. Replaces field_saw_swap.test.mjs. Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/saw_rail_swap.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:12,sel:12}},gems:0,intro:1,xpl:5000,slot2:1,lvx:3},o));   /* build 309: weapons need an account level too */
await t('the saw and the field are shelved and the railgun is in play',async()=>{
  const w=await boot({}), R=w.__rr;
  assert.deepStrictEqual([...R.SHELVED],['mine','field','chain','saw']); assert([...R.TABS].some(x=>x.id==='rail')&&![...R.TABS].some(x=>x.id==='saw'||x.id==='field')); assert(R.WCTL.includes('rail')&&!R.WCTL.includes('saw'));
});
await t('a new player does not own the railgun and can buy it for 35 crystals',async()=>{
  const w=await boot({}), R=w.__rr;
  assert(!R.wOwned('rail')); R.P.xpl=5000; R.cryAdd('pow',34); assert(!R.buyWeapon('rail'),'34 crystals is not enough'); R.cryAdd('pow',1); assert(R.buyWeapon('rail')); assert(R.wOwned('rail')); assert.deepStrictEqual([...R.loadout()],['rail']);
});
await t('a saw owner gets the railgun, equipped in the saw slot',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{mortar:1,saw:1}}),'nd_loadout_v1':JSON.stringify(['saw','mortar'])}), R=w.__rr;
  assert(R.wOwned('rail')); assert.deepStrictEqual([...R.loadout()],['rail','mortar']); assert(!R.buyWeapon('rail'),'already owned, nothing to buy');
  assert.deepStrictEqual(JSON.parse(w.localStorage.getItem('nd_loadout_v1')),['rail','mortar'],'the new loadout is kept on the device');
});
await t('an old field owner goes through the saw to the railgun',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{field:1}}),'nd_loadout_v1':JSON.stringify(['field'])}), R=w.__rr;
  assert(R.wOwned('rail')); assert.deepStrictEqual([...R.loadout()],['rail']);
});
await t('saw upgrades and bonus skills carry over to the railgun, and the saw keeps its own',async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{sdmg:9,scool:4,ssz:6,rdmg:12},tn:{saw_pt:1,saw_tx:1}}),'nd_loadout_v1':JSON.stringify(['chain','saw'])}), R=w.__rr, P=R.P;
  assert(R.wOwned('rail'),'upgrading the saw counts as owning it'); assert.deepStrictEqual([...R.loadout()],['laser','rail']);
  assert.strictEqual(P.lv.rdmg,12,'a railgun line already higher is not lowered'); assert.strictEqual(P.lv.rchg,4); assert.strictEqual(P.lv.rwid,6);
  assert.strictEqual(P.lv.sdmg,9); assert.strictEqual(P.lv.scool,4); assert.strictEqual(P.lv.ssz,6);
  assert(P.tn.rail_pt&&P.tn.rail_tx&&!P.tn.rail_px&&!P.tn.rail_ap); assert(P.tn.saw_pt&&P.tn.saw_tx);
});
await t('the railgun has a talent tree like the other base defenses',async()=>{
  assert(/rail:\{lines:\['rdmg','rchg','rwid'\]/.test(html));
});
await t('a level with the railgun equipped plays through without errors and fires',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{rail:1,mortar:1}}),'nd_loadout_v1':JSON.stringify(['rail','mortar'])}), R=w.__rr; R.MAN.ai=true;
  R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let steps=0, beams=0;
  while(steps<30*60*10&&G.state!=='won'&&G.state!=='over'){ if(G.state==='cards'){ R.pickCard(0); continue; } if(G.state!=='playing') G.state='playing'; R.update(1/30); steps++; if((G.rslugs||[]).length) beams++; }
  assert(R.hasTool('rail')&&beams>0,'the railgun fired'); assert.strictEqual(G.state,'won');
});
console.log(n+' passed');
process.exit(0);
