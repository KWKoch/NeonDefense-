/* Build 231: rare turret damage cards (Armor Piercing, Giant Slayer, Executioner) from level 16 after wave 5.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/tmod231.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},cu:Object.fromEntries(["ajet","apush","rico","hull","ozsh","apr","gsl","exe","mburn","recho","larc","cyperm","evo:laser","evo:cryo","evo:rail","evo:mortar","lprism","cyblizz","rult","mortnap"].map(k=>[k,1])),prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));   /* build 234: every gem-locked card unlocked for these tests */
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const step = (R, s) => { const G = R.G; for (let i = 0; i < s * 60; i++) { G.teachQ = []; const to = R.G && globalThis.__wdoc && null; if (G.state === 'teach') G.state = 'playing'; R.update(1 / 60); } };
await t('turret damage cards: level 16 up, only after wave 5, rare, 3 levels each', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr; let G = play(w, 15); G.wave = 8;
  for (const id of ['apr', 'gsl', 'exe']) { const c = R.CARDBY[id]; assert(c, id); assert.strictEqual(c.w, 'turret'); assert.strictEqual(c.max, 3); assert.strictEqual(c.wt, 1.5); assert(!R.eligible(c), id + ' not on level 15'); }
  G = play(w, 16); G.wave = 5; for (const id of ['apr', 'gsl', 'exe']) assert(!R.eligible(R.CARDBY[id]), id + ' not on wave 5');
  G.wave = 6; for (const id of ['apr', 'gsl', 'exe']) { const c = R.CARDBY[id]; assert(R.eligible(c), id + ' on wave 6'); R.applyCard(c); R.applyCard(c); R.applyCard(c); assert(!R.eligible(c), id + ' capped at 3'); }
});
const hit = (R, type, hpFrac) => { const G = R.G; G.enemies.length = 0; const e = R.spawn(type, 300, 200, { cr: 0 }); e.hp = e.maxhp = 1000; e.hp = 1000 * hpFrac; e.res = { k: type === 'brute' ? 0.5 : 1, b: 1, e: 1 }; e.mk = 0; e.lmT = 0; e.rsT = 0; e.cy = null; e.clk = 0; const h0 = e.hp; R.hurtFn(e, 10, 'k', false, 0, 'turret'); return h0 - e.hp; };
await t('Armor Piercing lifts the floor on turret damage to armored mobs', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 16); G.wave = 6;
  const base = hit(R, 'brute', 1); assert(Math.abs(base - 5) < 1e-6, 'brute takes 50% ' + base);
  const want = [0.65, 0.8, 1]; for (let l = 1; l <= 3; l++) { G.boost.apr = l; G.boost.gsl = 0; const d = hit(R, 'brute', 1); assert(Math.abs(d - 10 * want[l - 1]) < 1e-6, 'apr ' + l + ' ' + d); }
  G.boost.apr = 3; assert(Math.abs(hit(R, 'rock', 1) - 10) < 1e-6, 'no bonus past full damage');
});
await t('Giant Slayer and Executioner add turret damage', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 16); G.wave = 6;
  G.boost.gsl = 2; assert(Math.abs(hit(R, 'brute', 1) - 5 * 1.3) < 1e-6, 'gsl on brute'); assert(Math.abs(hit(R, 'rock', 1) - 10) < 1e-6, 'gsl not on meteor');
  G.boost.gsl = 0; G.boost.exe = 3; assert(Math.abs(hit(R, 'rock', 0.2) - 17.5) < 1e-6, 'exe below 30%'); assert(Math.abs(hit(R, 'rock', 0.5) - 10) < 1e-6, 'exe not at 50%');
});
process.exit(0);
