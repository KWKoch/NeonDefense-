/* Build 309 weekly endless league (Keith, Dec 26 2026): percentile rewards for the top 65% growing with rank, a pool that grows with the number of real
   players, promotion tiers, very beatable AI pilots that never count toward percentiles or reward places, settlement simulated on the device.
   Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/league309.test.mjs */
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
const base={lv:{},prog:{belt:{best:12,sel:12,perf:{},eclr:{},stars:{}}},gems:0,intro:1,lvx:3};
const w=await boot({'rave-rampart-v5':JSON.stringify({lv:{},prog:{belt:{best:25,sel:25,perf:{},eclr:{},stars:{}}},gems:0,intro:1,lvx:3,en:50})}); const R=w.__rr;
await t('the week starts on Monday (UTC)', async()=>{ assert.equal(R.lgWeek(Date.UTC(2026,11,26,12)),'2026-12-21'); assert.equal(R.lgWeek(Date.UTC(2026,11,28,0,0,1)),'2026-12-28'); });
await t('AI pilots have player-style names (no repeats on a board), sit under the tier mark (very beatable), and are the same all week', async()=>{
  const b=R.lgBots('2026-12-21',0,29); assert.equal(b.length,29); assert(b.every(x=>x.ai&&x.wave<R.LG_TIERS[0].mark));
  for(const tier of [0,1,2,3,4]) for(const wk of ['2026-12-21','2026-12-28','2027-01-04']){ const nm=R.lgBots(wk,tier,29).map(x=>x.name); assert.equal(new Set(nm).size,29,'no repeated name '+wk+' '+tier); assert(nm.every(x=>R.LG_NAMES.includes(x)),'names come from the pool'); } assert.deepEqual(JSON.parse(JSON.stringify(R.lgBots('2026-12-21',0,29))),JSON.parse(JSON.stringify(b)));
});
await t('rewards: top 65% only, growing with rank, the pool growing with real players up to a cap', async()=>{
  assert.equal(R.lgReward(0,66,30),null); const a=R.lgReward(0,60,30).gems, b=R.lgReward(0,10,30).gems, c=R.lgReward(0,0,30).gems; assert(a<b&&b<c,[a,b,c]);
  assert(R.lgReward(0,0,5).gems<R.lgReward(0,0,30).gems,'five players: a smaller pool'); assert.equal(R.lgReward(0,0,30).gems,R.lgReward(0,0,300).gems,'capped');
  assert(R.lgReward(2,0,30).gems>R.lgReward(0,0,30).gems,'higher tiers pay more'); assert(R.lgReward(0,5,30).boost&&!R.lgReward(0,40,30).boost,'top 10% add a boost');
});
await t('an endless run counts toward the week; AI pilots never change the percentile', async()=>{
  const g=R.lgState(); g.best=0; g.runs=0; R.leagueRun(7); R.leagueRun(5); assert.equal(g.best,7); assert.equal(g.runs,2);
  const r=R.lgResult(g); assert.equal(r.N,1,'only real players count'); assert.equal(r.rank,1); assert.equal(r.p,0);
  R.UI.endless=true; const h=R.battleHtml(); assert(/Bronze league/.test(h)&&/simulated/.test(h),'the league shows on the endless screen');
  const lg=h.slice(h.indexOf('Bronze league')); assert(!/aitag|\bAI\b|AI pilot/.test(lg.slice(0,lg.indexOf('Top pilots'))),'build 407: no AI tag or AI note on the league board (Keith)');
});
await t('week end: promotion needs the tier mark, the reward waits to be claimed, then pays once', async()=>{
  const g=R.lgState(); g.best=R.LG_TIERS[0].mark; g.runs=1; g.wk='2026-01-05'; const g0=R.P.gems;
  R.lgState(); const P=R.P; assert.equal(P.lg.tier,1,'moved up to Silver'); assert.equal(P.lg.best,0); assert(P.lg.hist[0].rw&&!P.lg.hist[0].claimed);
  assert(R.lgClaim()); assert(R.P.gems>g0); assert(!R.lgClaim(),'once');
  P.lg.wk='2026-01-12'; P.lg.runs=0; R.lgState(); assert.equal(P.lg.tier,0,'a week with no runs moves down'); assert.equal(P.lg.hist[0].rw,null);
  P.lg.wk='2026-01-19'; P.lg.runs=1; P.lg.best=R.LG_TIERS[0].mark-1; R.lgState(); assert.equal(P.lg.tier,0,'under the mark: stays');
});
await t('an endless run over posts to the league and pays no crystals', async()=>{
  R.P.prog.belt.best=25; R.P.en=50; R.UI.endless=false; assert(R.tryEndless()); const G=R.G; G.teachQ=[]; G.state='playing'; G.wave=9; G.hp=0; R.gameOver();
  assert.equal(R.P.lg.best,8); assert.deepEqual(JSON.parse(JSON.stringify(R.G.lastGot)),{});
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
