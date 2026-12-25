/* Build 284 (Keith, Dec 24 2026: "We can also do seasonal adds that are purchase / pass /achievement based (think endless mode)", then "Build the winter set"):
   each season has three skin sources. Winter (season 2): the Krampus turret and Coal rounds sold in the Shop only that season; the pass pair (Aurora, Frost Shard);
   and the Snowman turret and Snowball rounds earned by reaching wave 40 in endless that season. After the season they leave the Shop but stay owned.
   Loads the real game in jsdom (no cloud). Needs jsdom. Run: node tests/winter283.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','');
const noop=()=>{}; let errs=[];
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
const DAY=864e5, S0=Date.UTC(2026,10,4,8); let now=S0+40*DAY;   /* inside season 2 */
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
  w.RRcloud={enabled:false,user:{name:'Keith Koch',uid:'u1'},hold:false,push(){},lbPost:async()=>true,lbTop:async()=>[]};
  const N=w.Date.now; w.Date.now=()=>now;
}});
await new Promise(r=>setTimeout(r,200));
const w=dom.window, R=w.__rr, d=w.document; assert(R,'game loaded: '+errs.join(' | '));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
R.P.prog={belt:{best:25,sel:5,perf:{},eclr:{},stars:{}}}; R.P.world='belt'; R.P.en=50; R.P.slot2=1;
const show=()=>{ R.UI.nav='shop'; R.UI.stab='skins'; R.UI.gs=null; R.renderArmory(); return d.getElementById('content').innerHTML; };
const T=id=>R.SKT.find(x=>x.id===id), Rd=id=>R.SKR.find(x=>x.id===id);

await t('winter set: Krampus 500 gems and Coal 250 gems sold in season 2; Snowman and Snowball earned at endless wave 40; Aurora and Frost Shard stay on the pass', async()=>{
  assert.equal(R.seasonNo(),2); assert.deepEqual([T('w2krampus').price,T('w2krampus').sw,Rd('w2coal').price,Rd('w2coal').sw],[500*R.GEMX,2,250*R.GEMX,2]);
  assert.deepEqual([T('w2snowman').ea,T('w2snowman').sw,Rd('w2snow').ea,Rd('w2snow').sw],[40,2,40,2]); assert.deepEqual(R.SEASON_SK[2],{t:'s2aurora',r:'s2frost'});
  const h=show(); for(const id of ['t:w2krampus','r:w2coal','t:w2snowman','r:w2snow','t:s2aurora','r:s2frost']) assert(h.includes('data-gs="s:'+id+'"'),id+' shows');
  assert(/Endless wave 40/.test(h)); assert.equal(R.swThru(2),'Jan 2','on sale through Jan 2 (the season ends at midnight Pacific)');
});

await t('Krampus can be bought with gems in its season; the endless skins cannot be bought', async()=>{
  R.P.gems=1000*R.GEMX; R.UI.gs='s:t:w2krampus'; R.renderArmory(); assert(/Winter only/.test(d.getElementById('content').innerHTML)); R.skinAct('buy:t:w2krampus'); assert(R.skinP().own.t.w2krampus); assert.equal(R.P.gems,500*R.GEMX);
  R.skinAct('buy:t:w2snowman'); R.skinAct('buy:r:w2snow'); assert(!R.skinP().own.t.w2snowman&&!R.skinP().own.r.w2snow); assert.equal(R.P.gems,500*R.GEMX);
  R.UI.gs='s:t:w2snowman'; R.renderArmory(); const h=d.getElementById('content').innerHTML; assert(/Reach wave 40 in Endless/.test(h)); assert(!/data-skin="buy:t:w2snowman"/.test(h));
});

await t('the endless screen shows the winter goal; a run that reaches wave 40 unlocks the Snowman pair, mid-run and on the run-over screen', async()=>{
  R.UI.endless=true; assert(/Winter goal: reach wave 40 for the Snowman turret and Snowball rounds, through Jan 2/.test(R.battleHtml()));
  assert(R.tryEndless()); const G=R.G; G.teachQ=[]; R.startWave(39); assert(!R.skinP().own.t.w2snowman,'not at 38 waves cleared');
  R.startWave(41); assert(R.skinP().own.t.w2snowman&&R.skinP().own.r.w2snow,'unlocked when wave 40 is cleared');
  G.state='playing'; G.wave=43; G.hp=0; R.gameOver(); assert(/Snowman turret and Snowball rounds unlocked/.test(d.getElementById('overlay').innerHTML));
  R.UI.endless=true; assert(!/Winter goal/.test(R.battleHtml()),'goal gone once earned');
  R.skinAct('eq:t:w2snowman'); assert.equal(R.skinP().t,'w2snowman');
});

await t('a short run grants nothing; the run-over check also counts a run that ends on its 40th wave', async()=>{
  delete R.skinP().own.t.w2snowman; delete R.skinP().own.r.w2snow; R.skinP().t='std';
  R.P.en=50; R.tryEndless(); R.G.state='playing'; R.G.wave=20; R.G.hp=0; R.gameOver(); assert(!R.skinP().own.t.w2snowman);
  R.P.en=50; R.tryEndless(); R.G.state='playing'; R.G.wave=41; R.G.hp=0; R.gameOver(); assert(R.skinP().own.t.w2snowman&&R.skinP().own.r.w2snow);
});

await t('after the season: Krampus and Coal leave the Shop unless owned, owned ones stay; endless wave 40 no longer grants the winter pair', async()=>{
  delete R.skinP().own.t.w2snowman; delete R.skinP().own.r.w2snow; now=S0+65*DAY; assert.equal(R.seasonNo(),3);
  const h=show(); assert(h.includes('data-gs="s:t:w2krampus"'),'owned Krampus stays'); assert(!h.includes('data-gs="s:r:w2coal"'),'unbought Coal gone'); assert(!h.includes('s:t:w2snowman'),'unearned Snowman gone');
  R.P.gems=1000; R.skinAct('buy:r:w2coal'); assert(!R.skinP().own.r.w2coal); assert.equal(R.P.gems,1000);
  assert.deepEqual(R.seasonEA(60),[]); R.UI.endless=true; assert(!/Winter goal/.test(R.battleHtml()));
  R.skinAct('eq:t:w2krampus'); assert.equal(R.skinP().t,'w2krampus','still equips');
});

await t('every winter skin has its own vector art inside the turret and round footprint', async()=>{
  for(const id of ['w2krampus','w2snowman']) assert(R.SKV[id],id); for(const id of ['w2coal','w2snow']) assert(R.RV[id],id);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
