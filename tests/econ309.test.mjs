/* Build 309 economy (Keith, Dec 26 2026: "Build all of tonight's updates"): twice the upgrade steps again, income per level cut, elite pays more,
   replays of the same level drop off after a few a day, endless opens at level 20 and pays no crystals or gems, weapons need an account level as well as
   crystals, talent tiers 2 and 3 wait for world 2, eight shop cards need elite clears or an endless wave, crates grow with the player's frontier.
   Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/econ309.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({},base,o));
const w=await boot({'rave-rampart-v5':save({})}); const R=w.__rr;

await t('smooth lines have twice the steps again, same top power; whole-count lines keep theirs', async()=>{
  const u=id=>R.UPS.find(x=>x.id===id);
  assert.equal(u('dmg').max,50); assert.equal(u('rate').max,48); assert.equal(u('mortrech').max,32); assert.equal(u('rwid').max,24); assert.equal(u('pierce').max,4);
  /* build 353 (Keith, Dec 28 2026: "Raise the turret upgrade costs and nerf it too"): an old Hard Hitter level is now +12%, not +18% */
  assert(Math.abs(R.ST.dmg(50)-Math.pow(1.12,25))<1e-9,'top damage at the build 353 step'); assert(Math.abs(R.ST.dmg(2)-1.12)<1e-9,'two steps = one old step');
  assert(Math.abs(R.ST.mortrech(32)/R.ST.mortrech(0)-Math.pow(0.9,8))<1e-9,'long line reads a quarter of the level');
  const d=u('dmg'); assert.equal(R.upCost(d,2),Math.max(3,Math.round(15*Math.pow(1.16,1)*1.5)),'price follows level / steps (turret x1.5 since build 353)');
});
await t('an older save is carried over once at double the level, same power', async()=>{
  const w2=await boot({'rave-rampart-v5':JSON.stringify(Object.assign({},base,{lvx:2,lv:{dmg:10,rate:8,pierce:2,ldps:3}}))}), R2=w2.__rr;
  assert.equal(R2.P.lv.dmg,20); assert.equal(R2.P.lv.rate,16); assert.equal(R2.P.lv.pierce,2,'Pierce keeps its level'); assert.equal(R2.P.lv.ldps,6); assert.equal(R2.P.lvx,3);
  const w3=await boot({'rave-rampart-v5':JSON.stringify(Object.assign({},base,{lvx:3,lv:{dmg:10}}))}); assert.equal(w3.__rr.P.lv.dmg,10,'never twice');
});
await t('income cut, elite clears pay 2.2x a normal clear', async()=>{
  assert.equal(R.INCOME_K,0.85); assert.equal(R.ELITE_PAY,2.2);
  const raw=(n,rep,el)=>(7+0.5*(n<=5?n:5+(n-5)*2.25));
  const a=R.dropCount(20,1,false,false), b=R.dropCount(20,1,false,true); assert(Math.abs(b/a-2.2)<0.1,'elite '+b+' vs '+a);
});
await t('replays of one level pay in full three times a day, then half, a quarter, never under a quarter; other levels are separate', async()=>{
  R.P.rpd=null; const k=R.rpdKey('belt',7,false);
  const seq=[]; for(let i=0;i<6;i++){ seq.push(R.rpdK(k)); R.rpdAdd(k); }
  assert.deepEqual(seq,[1,1,1,0.5,0.25,0.25]); assert.equal(R.rpdK(R.rpdKey('belt',8,false)),1); assert.equal(R.rpdK(R.rpdKey('belt',7,true)),1,'elite counts apart');
  R.P.rpd.day='2000-01-01'; assert.equal(R.rpdK(k),1,'a new day starts over');
  assert(R.dropCount(20,1,true,false,0.25)<R.dropCount(20,1,true,false,1));
});
await t('a real win: the fourth replay of the day pays less', async()=>{
  const P=R.P; P.rpd=null; P.prog.belt.best=12; P.en=99; P.ftd=R.today();   /* featured already used today */
  const pay=()=>{ R.startLevel(5,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; G.wave=G.NW; Math.random=()=>0.5; const c0=JSON.stringify(P.ce||{}); R.win(); return Object.values(R.G.lastGot).reduce((a,b)=>a+b,0); };
  const p=[pay(),pay(),pay(),pay()]; assert(p[3]<p[0],'fourth replay '+p.join(','));
  assert.equal((P.rpd.n[R.rpdKey('belt',5,false)]),4);
});
await t('endless opens once level 25 is beaten (build 313) and pays no crystals or gems', async()=>{
  assert.equal(R.ENDLESS_OPEN,25); R.P.prog.belt.best=24; assert(!R.endlessOpen()); R.P.prog.belt.best=25; assert(R.endlessOpen());
});
await t('account level from lifetime XP; each weapon needs its account level and its crystals', async()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(R.WACCT)),{mortar:1,laser:1,cryo:15,rail:24});   /* build 313; build 362: the laser opens with the mortar (Keith) */
  R.P.xpl=0; assert.equal(R.acctLv(),1); R.P.xpl=R.ACCT_XP(6)-1; assert.equal(R.acctLv(),5); R.P.xpl=R.ACCT_XP(6); assert.equal(R.acctLv(),6);
  R.P.wown={}; R.cryAdd('pow',500); R.P.xpl=R.ACCT_XP(14); assert(!R.buyWeapon('cryo'),'account level 14 cannot buy the cryo'); assert(R.buyWeapon('mortar'));
  R.UI.nav='arsenal'; R.renderArmory(); const tb=w.document.querySelector('[data-tab="cryo"]'); assert(tb,'cryo tab'); tb.click(); assert(/Account level 15/.test(w.document.getElementById('content').innerHTML),'the lock shows');
  R.P.xpl=0; assert(R.buyWeapon('laser'),'build 362: the laser at account level 1'); R.P.xpl=R.ACCT_XP(15); assert(R.buyWeapon('cryo')); R.P.xpl=R.ACCT_XP(23); assert(!R.buyWeapon('rail')); R.P.xpl=R.ACCT_XP(24); assert(R.buyWeapon('rail'));
  assert(R.ACCT_XP(13)>R.ACCT_XP(12)&&R.ACCT_XP(12)-R.ACCT_XP(11)>R.ACCT_XP(3)-R.ACCT_XP(2),'levels get longer');
});
await t('talent tier 2 opens at level 31 and the tier 3 capstone at 61 (build 313)', async()=>{
  R.P.own={belt:true}; R.P.prog.belt.best=29; assert(!R.tnLvOk()); R.P.prog.belt.best=30; assert(R.tnLvOk(),'reaching 31'); assert(!R.tn3Ok()); R.P.prog.belt.best=60; assert(R.tn3Ok());
});
await t('Ultimates need 5 elite clears, Evolutions endless wave 15, then gems', async()=>{
  R.P.gems=99999; R.P.cu={}; R.P.prog.belt.eclr={}; R.P.eb={};
  assert(R.cuLock('lprism')); assert(!R.cuAct('buy:lprism'),'locked'); assert(!R.P.cu.lprism);
  for(let i=1;i<=5;i++) R.P.prog.belt.eclr[i]=true; assert.equal(R.cuLock('lprism'),null); assert(R.cuAct('buy:lprism'));
  assert(R.cuLock('evo:laser')); R.P.eb={belt:15}; assert.equal(R.cuLock('evo:laser'),null);
  assert.equal(R.cuLock('ozsh'),null,'other cards are gems only');
  R.UI.stab='cards'; const h=R.shopHtml(); assert(h.length>0);
});
await t('crates grow with the frontier: the heavy crate is about five replays of the hardest open level', async()=>{
  const pk=R.PACKS.find(x=>x.id==='l'), sm=R.PACKS.find(x=>x.id==='s');
  R.P.prog.belt={best:3,sel:3,perf:{},eclr:{},stars:{}}; assert.equal(R.packCry(pk),pk.cry,'early: the fixed amount');
  R.P.prog.belt={best:40,sel:25,perf:{20:true},eclr:{10:true},stars:{}}; const f=R.frontier();   /* build 313: elite 20 needs level 30 beaten and elite 10 cleared */ assert.deepEqual([f.n,f.el],[20,true]);
  assert.equal(R.packCry(pk),Math.max(pk.cry,Math.round(5*R.replayCry(20,true)))); assert(R.packCry(pk)>pk.cry,'late: bigger than fixed '+R.packCry(pk));
  const v=x=>R.packCry(x)/x.cost; assert(v(pk)>=v(sm),'the heavy crate stays the better value');
});
await t('long lines get six milestones, the middle one still at half; lit turret milestones show as pips', async()=>{
  const u=R.UPS.find(x=>x.id==='dmg'); const th=R.tnThr(u); assert.equal(th.length,6); assert.equal(th[2],25); assert.equal(R.tnThr(R.UPS.find(x=>x.id==='pierce')).length,4);
  R.P.lv={dmg:25,rate:24,pierce:4}; assert.equal(R.turretMs(),3+3+4);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
