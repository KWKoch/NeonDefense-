/* Build 365 (Keith, Dec 28-29 2026: Galaxy Defense's ad-removal card, "Plan it for Neon", "$34.99", "pull the yearly out", then "Both"):
   VIP $4.99 for 30 days or $34.99 for life: no ads (rewarded ads pay without playing), +20 max energy, 25 gems and 5 crystals of the player's pick
   a day, a silver or gold name on the Endless board, and the Gold Commander turret for lifetime. Ad-free moved off the Season pass. No yearly anything.
   Pop-up offers: one at app open a day, a small gem pack beside Revive on every 3rd loss, one every 6 levels played; at least 10 minutes apart, 3 a day
   at most, never while an ad is due, pass first then gems. Loads the real game in jsdom. Needs jsdom. Run: node tests/vip365.test.mjs */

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
const TEST=(html.match(/const TEST_EMAILS=\['([^']+)'/)||[])[1];
const w=await boot({}); const R=w.__rr, d=w.document, P=()=>R.P, DAY=864e5, MIN=60000;
const vipOff=()=>{ P().vip=0; P().vipL=0; };
const intro=d.getElementById('introov'); if(intro) intro.remove();

await t('prices: VIP $4.99 for 30 days, lifetime $34.99, no yearly anything', async()=>{
  assert.equal(R.PRICES.vip,'$4.99'); assert.equal(R.PRICES.vipL,'$34.99'); assert.equal(R.PRICES.passy,undefined); assert.equal(R.PRICES.pass,'$4.99');
});
await t('the season pass no longer removes ads; VIP does', async()=>{
  vipOff(); P().prem={}; P().prem[R.seasonNo()]=1; assert(R.passActive()); assert(!R.adFree(),'pass alone is not ad-free');
  P().adw=4; assert(R.istCount(),'pass holders get the fifth-win interstitial now'); P().prem={};
  P().vip=Date.now()+DAY; assert(R.adFree()); P().adw=4; assert(!R.istCount(),'VIP: no interstitial'); assert.equal(P().adw,4,'not counted');
  let got=0; R.rewardFlow('x',()=>{ got++; }); assert.equal(got,1,'VIP gets the reward without an ad'); vipOff();
});
await t('VIP adds 20 max energy while it runs', async()=>{
  vipOff(); assert.equal(R.enMax(),50); P().vip=Date.now()+DAY; assert.equal(R.enMax(),70); P().en=69; R.enTick(); assert.equal(P().en,69,'room above 50');
  vipOff(); R.enTick(); assert.equal(P().en,50,'back to 50 when VIP ends');
});
await t('30-day VIP stacks; lifetime gives the gold name and the Gold Commander turret', async()=>{
  vipOff(); const now=Date.now(); R.grantSku('vip'); assert(Math.abs(P().vip-(now+30*DAY))<5000); R.grantSku('vip'); assert(Math.abs(P().vip-(now+60*DAY))<5000,'time adds on');
  assert.equal(R.vipName(),'s'); R.grantSku('vipL'); assert.equal(R.vipName(),'g'); assert(R.vipLife());
  assert(P().skin.own.t.vipgold,'skin owned'); assert.equal(P().skin.t,'vipgold','skin equipped'); vipOff();
});
await t('the Gold Commander is never sold', async()=>{
  vipOff(); const k=P().skin; delete k.own.t.vipgold; k.t='std'; const g=P().gems=99999; R.skinAct('t:vipgold:buy'); R.skinAct('buy:t:vipgold');
  assert(!k.own.t.vipgold,'not bought'); assert.equal(P().gems,g,'no gems spent'); assert(/Lifetime VIP/.test(R.skinsHtml()),'tile says how to get it');
});
await t('daily VIP reward: 25 gems and 5 crystals of the picked type, once a day, VIP only', async()=>{
  vipOff(); P().vipDay=''; assert(!R.vipDayClaim('pow'),'no VIP, no reward');
  P().vip=Date.now()+DAY; const g=P().gems=100, c=R.cry('tmp');
  assert(R.vipDayClaim('tmp')); assert.equal(P().gems,g+25); assert.equal(R.cry('tmp'),c+5); assert(!R.vipDayClaim('tmp'),'once a day');
  assert(/Claimed today/.test(R.vipCardHtml(true))); vipOff();
});
await t('the VIP card sells 30 days and lifetime (portals: tests/portal287)', async()=>{
  vipOff(); const h=R.vipCardHtml(true); assert(/data-sku="vip"/.test(h)&&/data-sku="vipL"/.test(h)); assert(h.includes('$4.99')&&h.includes('$34.99'));
  assert(!/data-sku/.test(R.vipCardHtml(false)),'buttons wait for store billing');
});
await t('Endless board: silver and gold names', async()=>{
  R.LB.w=P().world; R.LB.t=Date.now(); R.LB.rows=[{uid:'a',name:'Ace',wave:9,sk:'std',vip:'g'},{uid:'b',name:'Bee',wave:8,sk:'std',vip:'s'},{uid:'c',name:'Cee',wave:7,sk:'std'}];
  const h=R.endlessHtml(); assert(/class="lbp vg">Ace/.test(h)); assert(/class="lbp vs">Bee/.test(h)); assert(/class="lbp">Cee/.test(h));
});
await t('the vault keeps VIP', async()=>{
  vipOff(); P().vip=Date.now()+10*DAY; P().vipL=1; R.save(); const u=P().vip; P().vip=0; P().vipL=0;
  R.hydrate(w.localStorage.getItem('rave-rampart-v5')); assert(P().vip>=u-2000,'30-day end restored'); assert(P().vipL,'lifetime restored'); vipOff();
});
/* offers: purchases only work on a test account before store billing, so the offers need one */
w.RRcloud=Object.assign(w.RRcloud||{},{user:{email:TEST,uid:'t'}});
const reset=()=>{ P().ofr={}; R.G.adDue=false; R.G.state='armory'; R.ofrClose(); };
await t('an offer flies over: the pass first, then gems once the pass is owned', async()=>{
  reset(); P().prem={}; vipOff(); assert(R.ofrShow('open')); assert(!R.ofrEl.hidden); assert(/data-sku="pass"/.test(R.ofrEl.innerHTML)); assert(!R.bannerOn(),'no banner beside an offer');
  R.ofrClose(); P().ofr.t=Date.now()-11*MIN; P().prem[R.seasonNo()]=1; assert(R.ofrShow('lv')); assert(/data-sku="g550"/.test(R.ofrEl.innerHTML),'pass owned: gems'); R.ofrClose(); P().prem={};
});
await t('limits: 10 minutes apart, 3 a day, never while an ad is due', async()=>{
  reset(); assert(R.ofrShow('open')); R.ofrClose(); assert(!R.ofrShow('lv'),'too soon');
  P().ofr.t=Date.now()-11*MIN; assert(R.ofrShow('lv')); R.ofrClose(); P().ofr.t=Date.now()-11*MIN; assert(R.ofrShow('lv')); R.ofrClose();
  P().ofr.t=Date.now()-11*MIN; assert(!R.ofrShow('lv'),'three a day');
  reset(); R.G.adDue=true; assert(!R.ofrShow('lv'),'ad due'); R.G.adDue=false; R.G.state='playing'; assert(!R.ofrShow('lv'),'not mid-battle'); reset();
});
await t('every 3rd loss puts a small gem pack beside Revive', async()=>{
  reset(); assert.equal(R.ofrLossHtml(),''); assert.equal(R.ofrLossHtml(),''); const h=R.ofrLossHtml(); assert(/data-sku="g100"/.test(h)&&h.includes('$0.99')); assert.equal(P().ofr.n,1,'counts toward the day');
});
await t('every 6 levels played brings an offer back on the menu', async()=>{
  reset(); for(let i=0;i<5;i++) R.ofrLevelDone(); R.ofrAfterLevel(); assert(R.ofrEl.hidden,'not yet');
  R.ofrLevelDone(); R.ofrAfterLevel(); assert(!R.ofrEl.hidden,'6th level'); assert.equal(P().ofr.lv,0); reset();
});
await t('build 366 (Keith: "The sales offering flyovers need to show visuals of what you can get from it"): offers show the rewards as art', async()=>{
  reset(); P().prem={}; vipOff(); const a=R.passGets(); assert(a.skin.length&&a.cry>0&&a.nc>0,'the premium track has skins, crystals and cards');
  assert(R.ofrShow('open')); const h=R.ofrEl.innerHTML; for(const id of a.skin) assert(h.includes('data-sk="'+id+'"'),'live preview of '+id);
  assert((h.match(/class="otile"/g)||[]).length>=5,'reward tiles'); assert(/<svg/.test(h),'reward art'); assert(h.includes(a.cry+' crystals'),'crystal total'); R.ofrClose();
  P().ofr.t=0; P().prem[R.seasonNo()]=1; assert(R.ofrShow('lv')); const g=R.ofrEl.innerHTML; assert(g.includes('<b>'+(550*R.GEMX)+'</b>'),'gem amount'); assert(/Crystal crates/.test(g)&&/<svg/.test(g),'what gems buy'); R.ofrClose(); P().prem={};
  const v=R.vipCardHtml(true); assert(v.includes('data-sk="vipgold"'),'Gold Commander drawn live'); assert(/No ads/.test(v)&&/lbp vg/.test(v)&&/\+20 energy/.test(v),'perks shown'); reset();
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
