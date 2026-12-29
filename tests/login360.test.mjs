/* Build 360 (Keith, Dec 29 2026: "Also let's add a daily login bonus", then "Build it"): a 7-day daily bonus replaces the daily chest.
   Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/login360.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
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
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(), ago=k=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-k); return dk(d); };
const w=await boot({}); const R=w.__rr, d=w.document; { const g=d.getElementById('gate'); if(g) g.hidden=true; }
const cry=()=>['pow','tmp','cap'].reduce((a,k)=>a+R.cry(k),0);
await t('the week: day 1 is 10 gems, day 7 is 50 gems plus a Shop card, gems and crystals step up between',()=>{
  const g=R.DLY.map(x=>x.g||0), c=R.DLY.map(x=>x.c||0); assert.equal(R.DLY.length,7); assert.equal(g[0],10); assert.equal(g[6],50); assert(R.DLY[6].card);
  const gs=g.filter(x=>x), cs=c.filter(x=>x); for(let i=1;i<gs.length;i++) assert(gs[i]>gs[i-1],'gems rise'); for(let i=1;i<cs.length;i++) assert(cs[i]>=cs[i-1],'crystals do not fall');
  for(const x of R.DLY) assert((x.g||0)<=300,'each claim fits the 300 gems a save rule'); });
await t('a new player starts on day 1 and claims it once a day',()=>{ delete R.P.lgn; R.P.gems=0; assert.equal(R.dlyNext(),1);
  const r=R.dlyClaim(); assert.equal(r.n,1); assert.equal(R.P.gems,10); assert.equal(R.dlyNext(),0,'claimed today'); assert.equal(R.dlyClaim(),null,'not twice'); assert.equal(R.P.gems,10); });
await t('claiming yesterday moves to the next day; after day 7 the week starts again',()=>{ for(let k=1;k<=7;k++){ R.P.lgn={d:ago(1),n:k}; assert.equal(R.dlyNext(),k%7+1); } });
await t('missing a day starts the week over at day 1',()=>{ R.P.lgn={d:ago(2),n:5}; assert.equal(R.dlyNext(),1); R.P.lgn={d:ago(9),n:6}; assert.equal(R.dlyNext(),1); });
await t('a crystal day pays its crystals and no gems',()=>{ R.P.lgn={d:ago(1),n:2}; const c0=cry(), g0=R.P.gems; const r=R.dlyClaim(); assert.equal(r.n,3); assert.equal(cry()-c0,R.DLY[2].c); assert.equal(R.P.gems,g0); });
await t('day 7 unlocks a Shop card the player does not own, or pays gems once every card is owned',()=>{ R.P.cu={}; R.P.lgn={d:ago(1),n:6}; const g0=R.P.gems; const r=R.dlyClaim(); assert.equal(r.n,7); assert(r.card&&R.P.cu[r.card],'card unlocked'); assert.equal(R.P.gems-g0,50);
  R.P.cu={}; for(const k of R.dlyCards()) R.P.cu[k]=1; assert.equal(R.dlyCards().length,0); R.P.lgn={d:ago(1),n:6}; const g1=R.P.gems; const r2=R.dlyClaim(); assert.equal(r2.card,''); assert.equal(R.P.gems-g1,50+R.DLY_CARD_G);
  for(const k of R.dlyCards()) assert(k.indexOf('evo:')!==0,'no locked evolutions'); });
await t('the claim screen opens by itself on the menu once a day, and the Claim tap pays',async()=>{ delete R.P.lgn; R.P.prog.belt=Object.assign(R.P.prog.belt||{},{best:3}); R.toArmory(); R.UI.nav='battle'; R.renderArmory();
  await new Promise(r=>setTimeout(r,1100)); assert(!d.getElementById('dlyov'),'not over the intro cinematic');
  { const io=d.getElementById('introov'); if(io) io.remove(); } R.P.intro=1; R.P.tut=R.P.tut||{}; for(const k in R.COACH) R.P.tut[k]=1;   /* intro and tips done */
  const c=d.getElementById('coach'); if(c) c.remove(); R.renderArmory(); await new Promise(r=>setTimeout(r,1100)); const o=d.getElementById('dlyov');
  assert(o,'screen shown'); assert.equal(o.querySelectorAll('.dt').length,7); assert(o.querySelector('.dt.now'),'today lit'); const g0=R.P.gems;
  o.querySelector('[data-dly="claim"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); assert.equal(R.P.gems-g0,10); assert(/Come back tomorrow for day 2/.test(o.textContent)); assert(o.querySelector('.dt.done'));
  o.querySelector('[data-dly="close"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); assert(!d.getElementById('dlyov'),'closed'); });
await t('Shop > Daily shows the daily bonus in place of the chest',()=>{ R.toArmory(); R.UI.nav='shop'; R.UI.stab='daily'; R.renderArmory(); const h=d.getElementById('content').innerHTML;
  assert(/Daily bonus/.test(h)&&!/Daily chest/.test(h)); assert(/Claimed today/.test(h)); assert(d.querySelector('[data-dly]')); });
await t('the claim survives a reload of the save',async()=>{ R.save(); const k=Object.keys(w.localStorage).find(q=>(w.localStorage.getItem(q)||'').indexOf('"lgn"')>=0); assert(k,'saved');
  const w2=await boot({[k]:w.localStorage.getItem(k)}); assert.equal(w2.__rr.dlyNext(),0,'still claimed today'); });
// cloud merge keeps the newer claim day
{ const src=fs.readFileSync(REPO+'/cloud.js','utf8'); const a=src.indexOf('const score='), b=src.indexOf('const code='); const body=src.slice(a,b).replace(/const mine=[^\n]*\n/,'');
  const {merge}=new Function(body+'; return {merge,score};')(); const base=()=>({lv:{},gems:0,own:{belt:true},prog:{belt:{best:9,stars:{}}},st:{ach:{}},ledger:[]});
  await t('cloud merge keeps the newer claim day, in either direction',()=>{ const A=base(), B=base(); A.lgn={d:'2026-12-28',n:4}; B.lgn={d:'2026-12-29',n:1}; B.prog.belt.best=3;
    for(const [x,y] of [[A,B],[B,A]]) assert.deepEqual(JSON.parse(merge(JSON.stringify(x),JSON.stringify(y))).lgn,{d:'2026-12-29',n:1});
    const C=base(), D=base(); C.lgn={d:'2026-12-29',n:2}; D.lgn={d:'2026-12-29',n:3}; assert.equal(JSON.parse(merge(JSON.stringify(C),JSON.stringify(D))).lgn.n,3);
    const E=base(), F=base(); E.lgn={d:'2026-12-9',n:5}; F.lgn={d:'2026-12-10',n:6}; assert.equal(JSON.parse(merge(JSON.stringify(E),JSON.stringify(F))).lgn.d,'2026-12-10','day numbers compare as dates, not text'); }); }
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
