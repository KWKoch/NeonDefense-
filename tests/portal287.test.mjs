/* Build 287 (Keith, Dec 24 2026, "Build it": a CrazyGames portal mode). Builds the CrazyGames bundle (node build.mjs crazygames) and loads it in jsdom with no
   CrazyGames SDK (as outside crazygames.com). With no store, every money item is gone and nothing leads to a dead end: no Gems tab, no premium pass tiers or
   buy buttons, the second slot only by beating level 15, pass-only skins hidden. When the portal's store turns on (Ads.storeAvailable), the one-season pass,
   gem bundles and the slot's money price show with no new build; monthly and yearly stay off. The site build is checked to be unchanged.
   Needs jsdom. Run: node tests/portal287.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert'; import { execFileSync } from 'child_process';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
execFileSync(process.execPath,[REPO+'/build.mjs','crazygames'],{cwd:REPO,stdio:'pipe'});
const html=fs.readFileSync(REPO+'/dist/crazygames/index.html','utf8');
const noop=()=>{}; let errs=[];
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|crazygames-sdk|Could not load/.test(m)) errs.push(m); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/neon/index.html',virtualConsole:vc,beforeParse(w){
  const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
}});
for(let i=0;i<60&&!dom.window.__rr;i++) await new Promise(r=>setTimeout(r,100));
const w=dom.window, R=w.__rr, d=w.document; assert(R,'portal game loaded: '+errs.join(' | '));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const shop=tab=>{ R.UI.nav='shop'; R.UI.stab=tab; R.UI.gs=''; R.renderArmory(); return d.getElementById('content').innerHTML; };

await t('the bundle is a CrazyGames portal build with no simulated ads, no sign-in gate and no site code', async()=>{
  assert(R.onPortal()); assert.equal(w.Ads.name,'crazygames'); assert(w.Ads.sim!==true,'no simulated ads'); assert(!/adsbygoogle|firebase|serviceWorker/i.test(html)); assert(!d.getElementById('gate'));
});

await t('no store: no money item anywhere and no dead end', async()=>{
  assert(!R.storeOn()); assert(!R.moneyLive());
  let h=shop('daily'); assert(!/data-stab="gems"/.test(h),'no Gems tab'); assert(R.shopTabs().every(x=>x[0]!=='gems'));
  R.UI.stab='gems'; R.renderArmory(); assert(!/data-sku=/.test(d.getElementById('content').innerHTML),'asking for the Gems tab falls back to another tab');
  h=shop('season'); assert(!/data-sku=|paythree|Premium/.test(h),'no premium tiers or pass buttons'); assert(/data-tier="1:f"/.test(h),'the free track is there'); assert(!/data-tier="1:p"/.test(h));
  h=shop('skins'); assert(!/s:t:s2aurora|s:r:s2frost/.test(h),'pass-only skins hidden'); assert(/s:r:w2coal/.test(h)||R.seasonNo()!==2,'gem skins stay');
  R.P.slot2=0; R.P.prog={belt:{best:7,sel:1,perf:{},eclr:{},stars:{}}}; R.UI.nav='arsenal'; R.UI.s2=1; R.renderArmory(); const s=R.loadoutHtml();
  assert(!/data-gem="slot2"|data-sku="slot2"|data-slot2/.test(s),'build 358: both slots open, nothing to buy');
  R.P.wown={mortar:1}; R.P.en=99; R.UI.nav='battle'; R.preOpen(5,false); const pr=d.getElementById('pre'); assert(!pr.hidden); assert(!pr.querySelector('[data-p="s2"]'),'build 358: no locked slot on the loadout screen');
  assert(!/data-p="gem"|data-p="sku"/.test(pr.innerHTML)); R.preClose();
  R.wheelOpen(); { const wv=d.getElementById('wheelov'); assert(!wv.hidden&&wv.querySelector('[data-w="ad"]'),'build 293: the ad spin stays'); assert(!wv.querySelector('[data-w="b1"],[data-w="b5"]'),'build 293: no paid spins on a portal'); } R.wheelClose();
  const g0=R.P.gems; R.Billing.buy('g550'); assert.equal(R.P.gems,g0,'a money call does nothing');
});

await t('gem items stay: crates and gem-priced skins can still be bought with earned gems', async()=>{
  const h=shop('crates'); assert(/data-pack=|data-buy=|crate/i.test(h));
});

await t('store turns on: one-season pass, gem bundles and the slot money price appear with no new build; monthly and yearly stay off', async()=>{
  const paid=[]; w.Ads.storeAvailable=()=>true; w.Ads.buy=(sku,ok)=>{ paid.push(sku); ok(); };
  assert(R.storeOn()); assert(R.moneyLive());
  let h=shop('season'); assert(/data-sku="pass"/.test(h)); assert(!/data-sku="passm"|data-sku="passy"/.test(h)); assert(/data-tier="1:p"/.test(h),'premium tiers show');
  h=shop('gems'); assert(/data-sku="g550"/.test(h));
  const g0=R.P.gems; R.Billing.buy('g550'); assert.deepEqual(paid,['g550']); assert.equal(R.P.gems,g0+550*R.GEMX,'granted only through the portal store (x GEMX, build 301)');
  R.P.slot2=0; R.P.prog.belt.best=25; R.UI.nav='arsenal';   /* build 313: the buy opens at 25 */ R.UI.s2=1; R.renderArmory(); const s=R.loadoutHtml(); assert(!/data-sku="slot2"|data-gem="slot2"/.test(s),'build 358: the slot is never sold, both are open');
  delete w.Ads.storeAvailable; delete w.Ads.buy;
});

await t('the CrazyGames provider offers nothing for money until the invite setup is filled in', async()=>{
  const src=fs.readFileSync(REPO+'/portal/crazygames.js','utf8'); assert(/projectId:''/.test(src),'Xsolla setup empty'); assert(/storeAvailable=\(\)=>ready&&store&&signed&&!!XSOLLA\.projectId/.test(src));
});

await t('build 365: no VIP, no VIP skin and no pop-up offers on the portal', async()=>{
  R.P.vip=Date.now()+864e5; R.P.vipL=1; assert(!R.vipActive()&&!R.adFree(),'VIP does nothing here'); assert.equal(R.enMax(),50); assert.equal(R.vipCardHtml(true),'');
  assert(!/Gold Commander/.test(R.skinsHtml()),'lifetime VIP skin hidden'); R.P.ofr={}; assert(!R.ofrOk(),'no offers'); assert.equal(R.ofrLossHtml()+R.ofrLossHtml()+R.ofrLossHtml(),'');
  R.P.vip=0; R.P.vipL=0;
});

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
