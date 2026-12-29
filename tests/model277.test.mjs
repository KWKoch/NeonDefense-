/* Build 277 (Keith, Dec 24 2026: "1 drop the 15 a day, 2 agreed, 3 agree ld, 4 agree, 5agree"): the economy model fixes.
   1. The season pass no longer pays 15 gems a day.  2. One ad reroll per card pick (pass holders too).
   3. Double works once a day on each level, for everyone.  4. Shop crates pay the crystal type the player picks.
   5. Cards bought in the Shop can be taken out of runs and put back.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/model277.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:5}},gems:0,intro:1},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({'neon-defense-v1':save({})}); const R=w.__rr, d=w.document;
const realNow=w.Date.now.bind(w.Date); let off=0; w.Date.now=()=>realNow()+off;
const pass=on=>{ R.P.pass=on?Date.now()+864e5:0; };
const play=(lvl,el)=>{ R.startLevel(lvl,'belt',!!el); const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const winAt=(lvl,el)=>{ const G=play(lvl,el); R.P.adw=1; R.win(); assert.equal(G.state,'won'); const s=d.getElementById('simrw'); if(s) s.remove(); return G; };

await t('1. the season pass shows no daily 15 gems and claiming it pays nothing', async()=>{
  pass(true); R.P.ss=null; const h=R.seasonHtml(); assert(!/15 gems/.test(h),'no 15 gems copy'); assert(!/data-claim="pass"/.test(h),'no claim button');
  const g=R.P.gems=100; R.claim('pass'); assert.equal(R.P.gems,g); pass(false);
});

await t('2. one ad reroll per card pick, also for VIP holders (build 365: was pass holders); the next pick gets its own', async()=>{
  R.P.vip=Date.now()+864e5; const G=play(5); G.pickQ=2; G.rerolls=0; R.openCards(); assert.equal(G.state,'cards'); assert(!G.adRr);
  assert(d.querySelector('[data-pick="ad"]'),'ad reroll offered');
  R.adReroll(); assert.equal(G.adRr,1,'reroll used'); assert(!d.querySelector('[data-pick="ad"]'),'no second ad reroll button'); assert(/Rerolled/.test(d.getElementById('shop').innerHTML));
  const before=G.offer.map(c=>c.id).join(); R.adReroll(); assert.equal(G.offer.map(c=>c.id).join(),before,'a second ad reroll does nothing');
  R.pickCard(0); assert.equal(G.state,'cards','next pick'); assert(!G.adRr,'reset for the next pick'); assert(d.querySelector('[data-pick="ad"]'),'ad reroll back for the new pick');
  R.P.vip=0;
});

await t('3. (build 291, replaces Double) bonus crystals after every win, 15% of the win\'s crystals, no gems, no daily cap', async()=>{
  R.P.vip=Date.now()+864e5; const tot=()=>['pow','tmp','cap'].reduce((a,t)=>a+R.cry(t),0);
  for(let i=0;i<3;i++){ winAt(5); const b=d.querySelector('#overlay [data-o="bonus"]'); assert(b,'offered on win '+(i+1)); assert(!d.querySelector('#overlay [data-o="double"]'),'no Double');
    const want=R.bonusAmt(R.G.lastGot); let exp=0; for(const t in R.G.lastGot) exp+=Math.ceil(R.G.lastGot[t]*0.15); assert.equal(want,exp); assert(/Bonus crystals/.test(b.textContent)&&!/\d/.test(b.textContent),'build 292: no amount on the button');
    const g=R.P.gems, c=tot(); b.click(); assert.equal(tot()-c,want,'paid the bonus'); assert.equal(R.P.gems,g,'no gems');
    assert.equal(R.P.rl[R.P.rl.length-1].bc,1,'run log marks the bonus win'); assert(/Bonus crystals added/.test(d.getElementById('overlay').innerHTML));
    const c2=tot(); R.bonusRewards(); assert.equal(tot(),c2,'once per win'); }
  assert.equal(R.BONUS_X,0.15);
  R.P.vip=0;   /* build 365: VIP (was the pass) skips the ad */
});

await t('4. a Shop crate pays every crystal as the type the player picked', async()=>{
  R.UI.stab='crates'; R.UI.gs='pk:m'; const h=R.shopHtml(); R.UI.gs=''; assert(/data-pkt="tmp"/.test(h)&&/data-pkt="pow"/.test(h)&&/data-pkt="cap"/.test(h),'three type buttons after picking a crate (build 294)');
  R.UI.ct='tmp';
  R.P.pk={s:0,m:0,l:0,f:1}; R.P.gems=1000*R.GEMX; const ce=R.P.ce, before={...ce}; R.openPack('m');
  assert.equal(R.P.gems,850*R.GEMX,'price x GEMX (build 301)'); assert.equal(R.P.ce.tmp-before.tmp,38,'all 38 are the picked type'); assert.equal(R.P.ce.pow,before.pow); assert.equal(R.P.ce.cap,before.cap);
  const o=d.getElementById('gainov'); if(o) o.remove();
  R.UI.ct='bogus'; R.openPack('s'); assert.equal(R.P.ce.pow-before.pow,9,'an unknown pick falls back to Ruby'); const o2=d.getElementById('gainov'); if(o2) o2.remove();
});

await t('5. a bought card can be taken out of runs and put back; base cards are not affected', async()=>{
  R.P.gems=0; R.P.cu={}; R.P.cx={}; const G=play(5); let key=null;
  for(const k of Object.keys(R.CU_PRICE)){ if(k.indexOf('evo:')===0) continue; const c=R.CARDBY[k]; if(!c) continue; R.P.cu[k]=1; if(R.eligible(c)){ key=k; break; } delete R.P.cu[k]; }
  assert(key,'found a Shop card that can be offered on level 5');
  assert(R.cuAct('pool:'+key)); assert.equal(R.P.cx[key],1); assert(!R.eligible(R.CARDBY[key]),'out of runs');
  R.UI.stab='cards'; R.UI.gs='c:'+key; let h=R.shopHtml(); assert(/Out of runs/.test(h)&&/Put back in runs/.test(h),'Shop shows it out with a put-back button');
  assert(R.cuAct('pool:'+key)); assert(!R.P.cx[key]); assert(R.eligible(R.CARDBY[key]),'back in runs');
  h=R.shopHtml(); assert(/Take out of runs/.test(h));
  assert(!R.cuAct('pool:'+Object.keys(R.CU_PRICE).find(k=>!R.P.cu[k])),'a card not bought cannot be switched');
  R.P.cx={pierce:1}; const base=R.CARDBY.pierce; if(base) assert.equal(R.eligible(base),(R.P.cx={},R.eligible(base)),'base cards ignore the switch');
});

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
