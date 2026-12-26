/* Build 288 (Keith, Dec 24 2026: "The visual says lvl 15 on the second slot, which would stop players from clicking it. What if we did the whole load out prior
   to lvl load." and "Build it"): a loadout screen before each level. Battle, Next, Retry and Endless open it once a base defense weapon is owned; it keeps the
   last loadout, so a retry is one tap on Start; a locked second slot is a plus with no level label, and tapping it shows level 15 progress (and the prices
   where the store is on). Before the first weapon is owned, levels start straight away. Loads the real game in jsdom. Needs jsdom. Run: node tests/pre288.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','');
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
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({'neon-defense-v1':JSON.stringify({lv:{},prog:{belt:{best:9,sel:5}},gems:0,intro:1})}); const R=w.__rr, d=w.document;
R.P.prog={belt:{best:9,sel:5,perf:{},eclr:{},stars:{}}}; R.P.world='belt'; R.P.wown={}; R.P.en=99; R.P.slot2=0;
const pre=()=>d.getElementById('pre'), tap=sel=>{ const b=pre().querySelector(sel); assert(b,'button '+sel); b.click(); };
const deploy=()=>{ R.toArmory(); R.UI.nav='battle'; R.UI.elite=false; R.UI.endless=0; R.renderArmory(); const b=d.querySelector('.pvgo[data-act="deploy"]'); assert(b,'Battle button'); b.click(); };
const settle=()=>{ const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; };

await t('with no weapon owned, Battle starts the level straight away', async()=>{
  R.P.sel=4; deploy(); assert(pre().hidden,'no loadout screen'); assert.equal(R.G.n,4); assert(['playing','teach','cards'].includes(R.G.state));
});

await t('Battle opens the loadout screen once a weapon is owned; the locked second slot is a plus with no level label', async()=>{
  R.P.wown={mortar:1,laser:1}; R.toggleEquip('mortar'); R.P.sel=5; deploy();
  assert(!pre().hidden,'loadout screen up'); assert.equal(R.G.state,'armory','level not started yet'); const h=pre().innerHTML;
  assert(/Level 5/.test(h)); assert(/data-p="go"/.test(h)&&/Start/.test(h),'big Start'); assert(/class="pslot on"[^>]*data-w="mortar"/.test(h),'last loadout kept');
  assert(/class="pslot plus"[^>]*><svg class="pl"[\s\S]*?<span>Add<\/span>/.test(h),'plus slot'); assert(!/Lvl 15|level 15/i.test(h),'no level label until tapped');
  assert(/data-w="laser"/.test(h),'owned weapons to pick'); assert(/class="pw"[^>]*data-w="laser"[^>]*disabled/.test(h),'one slot full');
});

await t('tapping the plus shows the elite earn path and the buy opening at level 25 (build 313); past 25, gems open the slot right there', async()=>{
  tap('[data-p="s2"]'); let h=pre().innerHTML; assert(/Elite clear or level 40/.test(h)&&/9\/25/.test(h)&&/Opens at level 25/.test(h)); assert(!/data-p="gem"/.test(h),'no gem price before level 25');
  const b0=R.P.prog.belt.best; R.P.prog.belt.best=25; tap('[data-p="s2"]'); tap('[data-p="s2"]'); h=pre().innerHTML; assert(/data-p="gem"/.test(h),'gem price past level 25 (site has the store)');
  R.P.gems=R.COST.slot2; tap('[data-p="gem"]'); assert.equal(R.slotMax(),2,'slot opened'); h=pre().innerHTML; assert(!/class="pslot plus"/.test(h)); assert(/class="pslot"/.test(h),'empty second slot');
  tap('[data-p="eq"][data-w="laser"]'); assert.deepEqual(R.loadout(),['mortar','laser']);
});

await t('Start begins the level with the loadout picked; Back closes the screen', async()=>{
  tap('[data-p="go"]'); assert(pre().hidden); assert.equal(R.G.n,5); assert(['playing','teach','cards'].includes(R.G.state)); assert.deepEqual(R.loadout(),['mortar','laser']);
  settle(); R.toArmory(); R.P.sel=3; deploy(); assert(!pre().hidden); tap('[data-p="back"]'); assert(pre().hidden); assert.equal(R.G.state,'armory','nothing started');
});

await t('Retry and Next from the results go through the screen, and a retry is one tap on Start', async()=>{
  R.P.sel=5; deploy(); tap('[data-p="go"]'); settle(); R.G.hp=0; R.gameOver();
  d.querySelector('#overlay [data-o="retry"]').click(); assert(!pre().hidden); assert(/Level 5/.test(pre().innerHTML));
  const en0=R.P.en; tap('[data-p="go"]'); assert.equal(R.G.n,5); assert(R.P.en<en0,'energy spent on Start'); settle(); R.P.adw=1; R.win(); const s=d.getElementById('simrw'); if(s) s.remove();
  d.querySelector('#overlay [data-o="next"]').click(); assert(/Level 6/.test(pre().innerHTML)); tap('[data-p="go"]'); assert.equal(R.G.n,6);
});

await t('with no energy, Battle goes straight to the refill as before', async()=>{
  settle(); R.toArmory(); R.P.en=0; R.P.enT=Date.now(); R.P.sel=4; deploy(); assert(pre().hidden); assert.equal(R.G.state,'armory'); R.P.en=99;
});

await t('the Arsenal slot is a plus too', async()=>{ R.P.slot2=0; R.P.prog.belt.best=9; R.UI.nav='arsenal'; const h=R.loadoutHtml(); assert(/lslot lock add[^>]*><svg class="pl"[\s\S]*?<span>Add<\/span>/.test(h)); assert(!/Lvl 15/.test(h)); });

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
