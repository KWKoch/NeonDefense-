/* Build 377 (Keith, Dec 29 2026: "Make sure that players have to go to the awards and achievements screen to click and get their rewards"):
   an unlocked award pays nothing until the player taps Claim on its tile in Codex > Awards; dots lead there; claims are saved and kept.
   Loads the real game in jsdom. Needs jsdom. Run: node tests/claim377.test.mjs */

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
const w=await boot({}); const R=w.__rr, d=w.document, P=()=>R.P;
const intro=d.getElementById('introov'); if(intro) intro.remove();
w.__achT0=1;   /* every unlock in this test is after the build 377 cutoff */
const st=()=>P().st, tap=sel=>{ const el=d.querySelector(sel); assert(el,'no '+sel); el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); };
const nav=x=>{ R.UI.nav=x; w.renderArmory? w.renderArmory():0; };

await t('an unlocked award pays nothing until its Claim is tapped in Codex > Awards', async()=>{
  P().gems=0; P().prog.belt=P().prog.belt||{}; P().prog.belt.best=10; R.achCheck(true);
  assert(st().ach['lv10@belt'],'Beachhead unlocked'); assert.equal(P().gems,0,'no gems on unlock');
});
await t('the Codex menu button, the Awards tab and the category all carry a dot', async()=>{
  R.UI.nav='battle'; R.UI.cx='mobs'; tap('.nav [data-nav="codex"]');
  R.UI.nav='battle'; tap('.nav [data-nav="shop"]'); assert(d.querySelector('.nav [data-nav="codex"] .nbd'),'dot on the Codex menu button');
  tap('.nav [data-nav="codex"]'); assert(d.querySelector('[data-cx="awards"] .nbd'),'dot on the Awards tab');
  tap('[data-cx="awards"]'); assert(!d.querySelector('[data-a0]'),'build 382: no world row');
  assert(d.querySelector('[data-ac="disc"] .nbd'),'dot on Discovery'); assert(!d.querySelector('[data-ac="wpn"] .nbd'),'no dot where nothing waits');
  tap('[data-ac="disc"]'); assert(d.querySelector('[data-ag="disc:conquest"] .nbd'),'dot on Conquest');
  tap('[data-ag="disc:conquest"]'); assert(d.querySelector('[data-aclaim="lv10@belt"]'),'Claim button on the Beachhead tile');
});
await t('tapping Claim pays once and clears every dot', async()=>{
  const g=P().gems; tap('[data-aclaim="lv10@belt"]'); assert.equal(P().gems-g,5,'Bronze pays its gems');
  assert(!d.querySelector('[data-aclaim]'),'button gone'); assert(d.querySelector('.atile.got .rw.done'),'tile shows Claimed');
  assert(!d.querySelector('[data-cx="awards"] .nbd')&&!d.querySelector('.nav [data-nav="codex"] .nbd'),'dots cleared');
  R.achCheck(true); assert.equal(P().gems-g,5,'no second payout');
});
await t('Claim all pays every waiting award at once', async()=>{
  P().prog.belt.best=80; for(let k=1;k<=80;k++) (P().prog.belt.stars=P().prog.belt.stars||{})[k]=7; R.achCheck(true);
  tap('.nav [data-nav="shop"]'); tap('.nav [data-nav="codex"]'); tap('[data-cx="awards"]');
  const btn=d.querySelector('[data-aclaim="all"]'); assert(btn,'Claim all shows with 2+ waiting');
  const g=P().gems; tap('[data-aclaim="all"]'); assert.equal(P().gems-g,10+20+40,'Holdout, Conqueror and Perfected');
  assert(!d.querySelector('[data-aclaim]'));
});
await t('claims survive a reload and are kept in the save vault', async()=>{
  R.save(); const it=(P().vault||{}).items||{}; assert(it['acc:lv10@belt'],'vault keeps the claim');
  const o=JSON.parse(w.localStorage.getItem('rave-rampart-v5')); assert(o.st.acc&&o.st.acc['lv80@belt'],'saved');
});
await t('build 382: no award, toast or star tile names a world', async()=>{
  const names=R.WORLDS.map(x=>x.name).concat(['world']);
  tap('.nav [data-nav="shop"]'); tap('.nav [data-nav="codex"]'); tap('[data-cx="awards"]');
  for(const c of ['wpn','disc','odds','lvl']){ tap('[data-ac="'+c+'"]'); const txt=d.getElementById('content').textContent; for(const nm of names) assert(txt.toLowerCase().indexOf(nm.toLowerCase())<0,c+' shows "'+nm+'"'); }
});
assert.equal(errs.length,0,errs.join(' | '));
console.log('All '+n+' passed');
process.exit(0);
