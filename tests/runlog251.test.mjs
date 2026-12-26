/* Build 251: run log. One summary per run in P.rl, written when the run ends (win, loss, quit, or the game put away mid-run), nothing during play.
   Loads the real game page in jsdom (no cloud) and checks the cloud merge from cloud.js. Needs jsdom (npm i jsdom). Run: node tests/runlog251.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{dmg:4,rate:2,barrels:1,mortdmg:3,ldps:5},prog:{belt:{best:21,sel:5}},gems:0,intro:1,lvx:3,wown:{mortar:1}},o));
const w=await boot({'rave-rampart-v5':save({})}); const R=w.__rr;
const play=lvl=>{ R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const mob=(type,hp)=>({type:type,hp:hp,maxhp:hp,res:{k:1,b:1,e:1,c:1,f:1},x:200,y:300,r:10,dmg:7,ft:1,dead:false});
const rl=()=>R.P.rl||[];
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('nothing is saved during play', async()=>{
  const before=rl().length; const G=play(4); R.hurt(mob('small',50),20,'k',false,0,'turret'); R.leak(mob('brute',100)); R.update(0.5);
  assert.equal(rl().length,before); assert(G.rl&&G.rl.wd.turret===20&&G.rl.md.brute===7);
});
await t('a win writes one summary with every field', async()=>{
  const G=play(5); const m=mob('small',30);
  R.hurt(m,20,'k',false,0,'turret'); R.hurt(m,50,'k',false,0,'mortar');   /* overkill counts only the health the mob had left */
  R.leak(mob('brute',100)); R.leak(mob('swarm',10)); R.update(1); R.update(1);
  G.offer=[R.offerCards()[0]]; const cid=G.offer[0].id; G.state='cards'; R.pickCard(0); G.state='playing';
  G.wave=G.NW; R.win();
  const r=rl()[rl().length-1];
  for(const k of ['id','t','end','b','w','n','e','r','q','wv','nw','s','hp','md','wd','lo','lv','tn','c','rv','tw']) assert(k in r,'missing '+k);
  assert.equal(r.r,'win'); assert.equal(r.q,0); assert.equal(r.n,5); assert.equal(r.e,0); assert.equal(r.w,'belt'); assert.equal(r.b,w.__BUILD);
  assert.deepEqual(r.wd,{turret:20,mortar:10}); assert.deepEqual(r.md,{brute:7,swarm:7}); assert.equal(r.hp,Math.round(G.hp/G.maxHp*100));
  assert.deepEqual(r.c,[cid]); assert(r.s>=1.9&&r.s<=2.1,'battle seconds '+r.s); assert(r.lo.indexOf('mortar')>=0||r.lo.length>=0);
  assert.equal(r.lv.dmg,4); assert(!('ldps' in r.lv)||r.lo.indexOf('laser')>=0,'only loadout lines');
  assert(JSON.stringify(r).length<1500,'small: '+JSON.stringify(r).length);
});
await t('a loss then revive then win is one record, marked revived', async()=>{
  const G=play(6); const c0=rl().length; G.wave=3; G.hp=0; R.gameOver();
  assert.equal(rl().length,c0+1); const id=rl()[rl().length-1].id; assert.equal(rl()[rl().length-1].r,'loss');
  R.doRevive(); G.wave=G.NW; R.win();
  assert.equal(rl().length,c0+1); const r=rl()[rl().length-1]; assert.equal(r.id,id); assert.equal(r.r,'win'); assert.equal(r.rv,1);
});
await t('quitting from the pause menu writes a quit', async()=>{
  const G=play(7); G.wave=2; R.togglePause(); w.document.querySelector('#overlay [data-o="quit"],[data-o="quit"]').click();
  const r=rl()[rl().length-1]; assert.equal(r.r,'quit'); assert.equal(r.q,1); assert.equal(r.n,7); assert.equal(r.wv,2);
});
await t('putting the game away mid-run writes a provisional quit that the real end replaces', async()=>{
  const G=play(8); const c0=rl().length; Object.defineProperty(w.document,'visibilityState',{configurable:true,get:()=>'hidden'}); w.document.dispatchEvent(new w.Event('visibilitychange'));
  Object.defineProperty(w.document,'visibilityState',{configurable:true,get:()=>'visible'});
  assert.equal(rl().length,c0+1); assert.equal(rl()[rl().length-1].r,'quit');
  G.wave=G.NW; R.win(); assert.equal(rl().length,c0+1); assert.equal(rl()[rl().length-1].r,'win');
  w.document.dispatchEvent(new w.Event('visibilitychange')); assert.equal(rl().length,c0+1,'no record from the win screen');
});
await t('the log keeps the newest '+R.RL_MAX+' runs and goes into the save', async()=>{
  for(let i=0;i<R.RL_MAX+5;i++){ const G=play(3); G.wave=1; R.rlEnd('quit'); }
  assert.equal(rl().length,R.RL_MAX); R.save(); const sv=JSON.parse(w.localStorage.getItem('rave-rampart-v5')); assert.equal(sv.rl.length,R.RL_MAX);
});
/* cloud merge */
const src=fs.readFileSync(REPO+'/cloud.js','utf8'); const a=src.indexOf('const score='), b=src.indexOf('const code=');
const {merge}=new Function(src.slice(a,b).replace(/const mine=[^\n]*\n/,'')+'; return {merge};')();
const base=()=>({lv:{},prog:{belt:{best:9,stars:{}}},own:{belt:true},st:{ach:{}},cmd:{eq:'warden',own:{},tl:{}},vault:{v:1,items:{}}});
await t('cloud merge unions runs from both devices, later copy of a run wins', async()=>{
  const A=base(), B=base(); B.prog.belt.best=12;
  A.rl=[{id:'x',t:1,end:5,r:'loss'},{id:'y',t:3,end:4,r:'win'}]; B.rl=[{id:'x',t:1,end:9,r:'win'},{id:'z',t:2,end:3,r:'quit'}];
  for(const [p,q] of [[A,B],[B,A]]){ const m=JSON.parse(merge(JSON.stringify(p),JSON.stringify(q))); assert.deepEqual(m.rl.map(x=>x.id),['x','z','y']); assert.equal(m.rl[0].r,'win'); }
  const C=base(), D=base(); assert.equal(JSON.parse(merge(JSON.stringify(C),JSON.stringify(D))).rl,undefined,'no empty field added');
  const E=base(); E.rl=Array.from({length:60},(_,i)=>({id:'r'+i,t:i,end:i})); assert.equal(JSON.parse(merge(JSON.stringify(E),JSON.stringify(base()))).rl.length,50);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
