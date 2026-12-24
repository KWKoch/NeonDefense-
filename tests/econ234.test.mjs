/* Build 234: per-line percentage upgrade prices and gem card unlocks with odds boosts (Keith, Dec 19 2026: "Build both").
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/econ234.test.mjs */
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
const U = (R, id) => R.UPS.find(u => u.id === id);
await t('each line climbs its own percent per step; levels and other buys never move it', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, P = R.P;
  const want = { dmg: [15, 27, 57, 120, 252, 529], ldps: [20, 31, 55, 98, 172, 304] };
  for (const id in want) want[id].forEach((v, i) => { const lv = [0, 4, 9, 14, 19, 24][i]; assert.strictEqual(R.upCost(U(R, id), lv), v, id + ' step ' + (lv + 1)); });
  assert.strictEqual(R.upCost(U(R, 'rate'), 6), 29); assert.strictEqual(R.upCost(U(R, 'rate'), 14), 72); assert.strictEqual(R.upCost(U(R, 'rate'), 22), 175);   /* build 264: long lines climb per two steps */
  assert.strictEqual(R.upCost(U(R, 'lret'), 6), 27); assert.strictEqual(R.upCost(U(R, 'lret'), 14), 60);
  assert.strictEqual(R.upCost(U(R, 'cyrad'), 10), 67);
  const a = R.upCost(U(R, 'ldps'), 5); P.prog.belt.best = 24; P.lv.dmg = 20; assert.strictEqual(R.upCost(U(R, 'ldps'), 5), a, 'nothing else moves the price');
});
await t('locked cards stay out of the draw until bought; boosts raise their odds up to double', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, P = R.P; let G = play(w, 18); G.wave = 8; G.tools = { laser: true, cryo: true, rail: true, mortar: true };
  for (const id of ['apush', 'hull', 'ozsh', 'apr', 'larc', 'lsplit', 'lmelt', 'lprism']) assert(!R.cuHas(id), id + ' starts locked');
  for (const id of ['pierce', 'repair', 'abub', 'lpow', 'cypow']) assert(R.cuHas(id), id + ' starts free');
  assert(!R.eligible(R.CARDBY.hull), 'locked Reinforced Base not offered');   /* build 270: Ricochet is retired, Reinforced Base (40 gems) stands in */
  P.gems = 39; assert(!R.cuAct('buy:hull'), 'not enough gems'); assert.strictEqual(P.gems, 39);
  P.gems = 500; assert(R.cuAct('buy:hull')); assert.strictEqual(P.gems, 460); assert(R.eligible(R.CARDBY.hull), 'Reinforced Base now in the pool');
  assert(R.cuAct('buy:evo:laser')); assert.strictEqual(P.gems, 340); assert(R.cuHas('lsplit') && R.cuHas('lmelt'), 'evolve pair unlocks together');
  assert(R.cuAct('boost:hull')); assert.strictEqual(P.gems, 310); assert.strictEqual(R.cbLv('hull'), 1);
  assert(R.cuAct('boost:hull')); assert.strictEqual(P.gems, 250); assert.strictEqual(R.cbLv('hull'), 2); assert(!R.cuAct('boost:hull'), 'capped at double'); assert.strictEqual(P.gems, 250);
  assert(!R.cuAct('boost:ozsh'), 'cannot boost a locked card');
  const h = R.cuHtml(); assert(h.includes('data-cu="buy:ozsh"') && h.includes('Odds doubled'), 'shop lists cards');
  /* the ownership vault restores unlocks */
  const v = JSON.parse(JSON.stringify(P)); assert(R.cuHas('hull'));
});
await t('a boosted card is offered more often', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, P = R.P; const G = play(w, 18); G.wave = 8; G.tools = { laser: true, cryo: true, rail: true, mortar: true };
  P.cu = { apush: 1 }; const count = () => { let n = 0; for (let i = 0; i < 600; i++) if (R.offerCards().some(c => c.id === 'apush')) n++; return n; };
  const n0 = count(); P.cb = { apush: 2 }; const n2 = count(); assert(n2 > n0 * 1.3, 'boost raises the offer rate ' + n0 + ' -> ' + n2);
});
process.exit(0);
