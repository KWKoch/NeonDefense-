/* Build 390 (Keith, Dec 30 2026: "Achievements should not be shown during a match show them in post match screen"): no award pop-up while a match
   runs; the win, loss and endless results list the awards unlocked in that match; a quit match's awards pop up on the menus.
   Loads the real game in jsdom. Needs jsdom. Run: node tests/achres389.test.mjs */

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
w.__achT0=1;
const toastOn=()=>{ const e=d.getElementById('achToast'); return !!(e&&e.classList.contains('on')); };
const start=n=>{ R.startLevel(n,'belt',false); const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing'; };

await t('an award earned in a match shows no pop-up while the match runs', async()=>{
  start(3); P().prog.belt=P().prog.belt||{}; P().prog.belt.best=10; R.achCheck(true);
  assert(P().st.ach['lv10@belt'],'Beachhead unlocked mid-match'); assert(!toastOn(),'no pop-up in the match');
  await new Promise(r=>setTimeout(r,700)); assert(!toastOn(),'still none after the delayed check');
});
await t('the win screen lists the award and points to Codex > Awards', async()=>{
  R.win(); const ov=d.getElementById('overlay'), txt=ov.textContent;
  assert(/Award unlocked/.test(txt)&&/Beachhead/.test(txt)&&/Codex › Awards/.test(txt),'results list it: '+txt.slice(0,300));
  assert(!toastOn(),'no pop-up on the results screen either'); assert.equal(R.P.gems>0,true);
  assert(!d.querySelector('.achres')||d.querySelectorAll('.achres .acr').length===1);
  w.__achLastRes=ov.innerHTML;
});
await t('the loss screen lists awards from a lost match', async()=>{
  start(4); P().prog.belt.best=18; R.achCheck(true); assert(P().st.ach['lv18@belt']); assert(!toastOn());
  R.gameOver(); const txt=d.getElementById('overlay').textContent; assert(/Holdout/.test(txt),'loss screen lists Holdout');
});
await t('an award from a quit match pops up once back on the menus', async()=>{
  start(5); P().prog.belt.best=80; R.achCheck(true); assert(!toastOn()); R.toArmory(); await new Promise(r=>setTimeout(r,600));
  assert(toastOn(),'pop-up on the menu');
});
assert.equal(errs.length,0,errs.join(' | '));
fs.writeFileSync('/tmp/achres389.html',w.__achLastRes||'');
console.log('All '+n+' passed');
process.exit(0);
