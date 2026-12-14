/* Portal build (CrazyGames): builds dist/crazygames with build.mjs, then runs it in jsdom with a mock CrazyGames SDK.
   Checks the portal rules the build has to meet: no sign-in screen, no external links or AdSense, saves go through the SDK data module,
   no real-money items, the daily chest is a plain claim, rewarded offers hide when ads are off (Basic Launch) and wait RW_GAP between end screens,
   a level-end ad plays only on Next/Retry of a screen that offered no rewarded ad, and only the Meteor Belt ships.
   Needs the jsdom package (npm i jsdom). Run: node tests/portal_build.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert'; import { execFileSync } from 'child_process';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
execFileSync(process.execPath,[REPO+'/build.mjs','crazygames'],{cwd:REPO,stdio:'pipe'});
const built=fs.readFileSync(REPO+'/dist/crazygames/index.html','utf8');
const noop=()=>{};
async function boot(mode){
  const vc=new VirtualConsole(); const errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|Could not load/.test(m)) errs.push(m); });
  const store=new Map(), ads=[];
  const SDK={ init:async()=>{}, environment:'crazygames',
    data:{ getItem:k=>store.has(k)?store.get(k):null, setItem:(k,v)=>store.set(k,String(v)) },
    game:{ loadingStart:noop, loadingStop:noop, gameplayStart:noop, gameplayStop:noop },
    ad:{ hasAdblock:async()=>false, requestAd:(type,cb)=>{ ads.push(type); if(mode==='off') cb.adError({code:'adsDisabled',message:'Basic Launch'}); else { cb.adStarted(); cb.adFinished(); } } } };
  const dom=new JSDOM(built,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://games.crazygames.com/en_US/neon-defense/index.html',virtualConsole:vc,beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    // the adapter loads the SDK with a script tag: hand it the mock instead of fetching
    const app=w.Node.prototype.appendChild;
    w.Node.prototype.appendChild=function(n){ if(n&&n.tagName==='SCRIPT'&&/sdk\.crazygames\.com/.test(n.src||'')){ w.CrazyGames={SDK}; setTimeout(()=>n.onload&&n.onload(),0); return n; } return app.call(this,n); };
  }});
  for(let i=0;i<40&&!dom.window.__rr;i++) await new Promise(r=>setTimeout(r,50));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return {w:dom.window,R:dom.window.__rr,store,ads,errs};
}
function play(R,end){ R.startLevel(1,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.wave=Math.max(G.wave||1,6); if(end==='win') R.win(); else R.gameOver(); return G; }
const click=(w,o)=>{ const b=w.document.querySelector('#overlay [data-o="'+o+'"]'); assert(b,'button '+o+' is on screen'); b.click(); };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('portal page has no sign-in, Firebase, AdSense, service worker or outside links',()=>{
  assert(!/id="gate"|firebase|adsbygoogle|googlesyndication|serviceWorker|script\.google\.com|kwkoch\.github\.io/i.test(built)); assert(!/href="https?:/.test(built),"no outside links");
  const urls=[...built.matchAll(/https?:\/\/[^\s'"<>)`]+/g)].map(m=>m[0]).filter(u=>u!=='https://localhost'&&!/www\.w3\.org/.test(u));
  assert.deepStrictEqual([...new Set(urls)],['https://sdk.crazygames.com/crazygames-sdk-v3.js']);
});
await t('game boots straight to the home screen and saves through the SDK data module',async()=>{
  const {w,R,store}=await boot('on');
  assert(!w.document.getElementById('gate')); assert(w.Ads.portal===true);
  R.P.gems=77; R.save(); assert(store.size>0,'save went to SDK.data'); assert([...store.values()].some(v=>/"gems":77/.test(v)));
});
await t('no real-money items or banner placeholder on portals',async()=>{
  const {w,R}=await boot('on'); const h=R.shopHtml();
  assert(!/Gem bundles|data-sku|Starter pack|\$\d/.test(h),'no money items'); assert(!w.document.getElementById('adban'));
});
await t('daily chest is a plain claim (no ad) on portals',async()=>{
  const {R,ads}=await boot('off'); const g=R.P.gems; R.claim('chest'); assert.strictEqual(R.P.gems,g+8); assert.strictEqual(ads.length,0);
  assert(!/Open chest <small>\(watch ad\)/.test(R.shopHtml()));
});
await t('ads on: revive is offered, granted after the ad, then no rewarded offer on end screens for 3 minutes',async()=>{
  const {w,R,ads}=await boot('on');
  let G=play(R,'over'); click(w,'revive'); assert.deepStrictEqual(ads,['rewarded']); assert.strictEqual(G.state,'playing');
  R.gameOver(); assert(!w.document.querySelector('#overlay [data-o="revive"]'),'revived run: no second revive');
  G=play(R,'win'); assert(!w.document.querySelector('#overlay [data-o="double"]'),'double hidden inside the 3 minute gap');
});
await t('ads on: level-end ad only on Next/Retry of a screen with no rewarded offer, never in the first runs',async()=>{
  const {w,R,ads}=await boot('on');
  play(R,'win'); assert(w.document.querySelector('#overlay [data-o="double"]')); R.P.en=50; click(w,'next'); assert.deepStrictEqual(ads,[],'rewarded offered: no midgame');
  play(R,'over'); play(R,'over'); R.P.en=50;
  click(w,'retry'); assert.deepStrictEqual(ads,['midgame'],'midgame after the third end screen with no offer');
  play(R,'over'); click(w,'armory'); assert.deepStrictEqual(ads,['midgame'],'no ad on the Home button');
});
await t('ads off (Basic Launch): one failed try hides every rewarded offer and grants nothing',async()=>{
  const {w,R,ads}=await boot('off');
  const G=play(R,'over'); const gems=R.P.gems; click(w,'revive');
  for(let i=0;i<5;i++) await new Promise(r=>setTimeout(r,20));
  assert.strictEqual(G.state,'over','no revive without an ad'); assert.strictEqual(R.P.gems,gems); assert(w.Ads.noAds===true);
  assert(!w.document.querySelector('#overlay #dblrow'),'offer removed from the screen');
  play(R,'win'); assert(!w.document.querySelector('#overlay [data-o="double"]'),'no double offer');
  R.toArmory(); R.renderArmory(); assert(!w.document.querySelector('[data-act="ad"]')&&!w.document.querySelector('[data-act="boost"]'),'no energy or boost ad buttons');
  R.P.en=50; play(R,'over'); play(R,'over'); click(w,'retry'); assert.deepStrictEqual(ads,['rewarded'],'no midgame requests once ads are off');
});
await t('ads on: a declined revive still starts the 3 minute gap (no revive offer after every loss)',async()=>{
  const {w,R}=await boot('on');
  play(R,'over'); assert(w.document.querySelector('#overlay [data-o="revive"]')); R.toArmory();
  play(R,'over'); assert(!w.document.querySelector('#overlay [data-o="revive"]'),'second loss inside the gap: no revive offer');
});
await t('only the Meteor Belt ships: other worlds are hidden, not shown locked',async()=>{
  const {w,R}=await boot('on');
  assert.strictEqual(R.WORLDS.map(x=>x.id).join(','),'belt');
  R.UI.nav='worlds'; R.renderArmory(); const wl=w.document.querySelector('.wlist'); assert(wl,'worlds screen shown'); const d=wl.textContent;
  assert.strictEqual(w.document.querySelectorAll('.wcard').length,1,'one world card');
  assert(!/Swarm Nebula|Iron Armada|Plasma Rift|Void Gate/.test(d),'no other world named on the worlds screen');
  assert(!/open new worlds/.test(built.match(/nav_worlds:[^\n]*/)[0])||/WORLDS_HIDDEN\?/.test(built.match(/nav_worlds:[^\n]*/)[0]),'worlds tip has a portal version');
});
console.log(n+' passed');
process.exit(0);
