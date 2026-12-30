/* Build 384 (Keith, Dec 30 2026: quick patrol on 3-star levels, "No bonus opp after a patrol otherwise build it"): a Patrol button beside Battle on a
   normal level with all three stars; it costs a level's energy and pays a replay win (same daily drop-off), 1 gem, replay Season XP; no bonus offer,
   no stars, no run log, no fifth-win ad count, no wheel boost used; elite has no patrol.
   Loads the real game in jsdom. Needs jsdom. Run: node tests/patrol384.test.mjs */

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
const tap=sel=>{ const el=d.querySelector(sel); assert(el,'no '+sel); el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pr=()=>P().prog[P().world];
const setup=()=>{ const q=pr(); q.best=12; q.stars=q.stars||{}; q.stars[8]=7; q.stars[9]=3; P().sel=8; R.UI.elite=false; R.UI.endless=false; R.UI.nav='battle'; P().en=50; P().rpd=null; R.renderArmory(); };
setup();
await t('a 3-star normal level shows Patrol beside Battle; a 2-star level and elite do not', async()=>{
  assert(d.querySelector('.pvgo'),'Battle'); assert(d.querySelector('[data-act="patrol"]'),'Patrol on level 8');
  P().sel=9; R.renderArmory(); assert(!d.querySelector('[data-act="patrol"]'),'no Patrol on a 2-star level');
  P().sel=8; R.UI.elite=true; R.renderArmory(); assert(!d.querySelector('[data-act="patrol"]'),'no Patrol on elite');
  R.UI.elite=false; R.renderArmory(); assert(!R.patrolOk(13),'not on an unbeaten level');
});
await t('a patrol costs 5 energy and pays crystals, 1 gem and Season XP with no battle', async()=>{
  const en=P().en, gm=P().gems|0, wb0=P().wb='heavy', adw=P().adw|0, rl=(P().rl||[]).length, st=pr().stars[8];
  const c0=R.cryAll(); tap('[data-act="patrol"]');
  assert(R.PAT&&R.PAT.fly,'flyover shows first'); assert.equal(P().en,en-5,'5 energy');
  assert.equal(P().gems-gm,1,'1 gem'); assert(R.cryAll()>c0,'crystals paid'); assert.notEqual(R.G?R.G.state:'armory','playing','no battle');
  assert.equal(P().wb,'heavy','wheel boost kept'); assert.equal(P().adw|0,adw,'no fifth-win ad count'); assert.equal((P().rl||[]).length,rl,'no run log entry');
  assert.equal(pr().stars[8],st,'stars unchanged'); assert.equal(P().rpd.n[P().world+'|n8'],1,'counts toward the replay drop-off');
  await sleep(1800); assert(!R.PAT.fly,'results after the flyover');
  const box=d.getElementById('patov'); assert(!box.hidden,'results shown'); assert(!box.querySelector('[data-o="bonus"]')&&!/Bonus crystals/i.test(box.textContent),'no bonus offer');
  assert(box.querySelector('[data-pt="again"]'),'Patrol again');
});
await t('the fourth patrol of a level in a day pays less, and says so', async()=>{
  tap('[data-pt="again"]'); await sleep(1800); tap('[data-pt="again"]'); await sleep(1800);
  assert.equal(P().rpd.n[P().world+'|n8'],3); assert(/pay half/.test(d.getElementById('patov').textContent),'drop-off note');
  P().wb=''; tap('[data-pt="done"]'); assert(d.getElementById('patov').hidden,'closed');
});
await t('no energy: no patrol and nothing paid', async()=>{
  P().en=2; const gm=P().gems; R.renderArmory(); tap('[data-act="patrol"]'); assert.equal(P().gems,gm); assert(!R.PAT,'nothing opened');
});
assert.equal(errs.length,0,errs.join(' | '));
console.log('All '+n+' passed');
process.exit(0);
