/* Build 273 (Keith, Dec 24 2026: "Do the proposed card lines and weapon purchase and upgrade lines"): card lines for every weapon.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cards273.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], tr=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k==='translate') return (x,y)=>tr.push([x,y]); if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
const mtFlat=(R,e)=>{ e.lh=0; };
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:5}},gems:0,intro:1,wown:{mortar:1}},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const dummy=(R,x,y,type)=>{ const e=R.spawn(type||'rock',x,y,{}); e.vx=0; e.vy=0; e.hp=e.maxhp=1e6; e.res={k:1,b:1,e:1}; return e; };

await t('permanent lines are damage, speed and one role stat', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, vis=tab=>R.UPS.filter(u=>u.tab===tab&&!R.upHidden(u)).map(u=>u.id);
  assert.deepEqual(vis('turret'),['dmg','rate','pierce']); assert.deepEqual(vis('mortar'),['mortdmg','mortrech','mortrad']);
  assert.deepEqual(vis('cryo'),['cydps','cyrech','cyrad']); assert.deepEqual(vis('laser'),['ldps','lret','lramp']); assert.deepEqual(vis('rail'),['rdmg','rchg','rwid']);
  assert.deepEqual(R.TREE.turret.lines,['dmg','rate','pierce']);
});
await t('the two lines of a weapon are no longer either/or, and each step needs the one before', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,10); G.tools={laser:true,cryo:true,rail:true,mortar:true};
  for(const id of ['lsplit','lmelt','cybrit','cyspread','rtwin','rshred','mortclu']) assert(!R.CARDBY[id].ex,id+' excludes nothing');
  const chain={spr2:'barrel',sharp:'mom',xr2:'xr',xr3:'xr2',lsplit2:'lsplit',lmelt2:'lmelt',lign2:'lsear',lwild:'lign2',cyspread:'cybrit',cychs:'cyspread',rtwin2:'rtwin',rshred2:'rshred',recho:'rstun',recst:'recho',mclx:'mortclu'};
  for(const k in chain) assert(R.CARDBY[k].req&&R.CARDBY[k].req[chain[k]],k+' needs '+chain[k]);
  assert.deepEqual(R.CARDBY.lprism.any,['lmelt2']); assert.deepEqual(R.CARDBY.cyblizz.any,['cyperm']); assert.deepEqual(R.CARDBY.rult.any,['rshred2']); assert.deepEqual(R.CARDBY.mortnap.any,['mburn']);
  assert(!R.eligible(R.CARDBY.xr2),'Mega Blast waits for Blast Rounds'); G.boost.xr=1; assert(R.eligible(R.CARDBY.xr2),'then it is offered');
});
await t('Ricochet, Bunker Buster and Hot Barrel are out; the turret stat cards are back', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; play(w,10);
  for(const id of ['rico','mortbust','hbar']) assert(!R.eligible(R.CARDBY[id]),id+' not offered');
  for(const id of ['dmg','rate','barrel','xr']) assert(R.eligible(R.CARDBY[id]),id+' offered');
  assert.equal(R.CARDBY.dmg.max,3); assert.equal(R.CARDBY.rate.max,3);
});
await t('ammo and linked cards need their partner weapon', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,10); G.tools={};
  const need={amcy:'cryo',amig:'laser',amsh:'rail',amsp:'mortar',mshat:'cryo',mhot:'laser',mrub:'rail',rcold:'cryo',rovl:'laser',lthm:'cryo'};
  for(const k in need){ const own=R.CARDBY[k].w; G.tools={}; if(own!=='turret') G.tools[own]=true; assert(!R.eligible(R.CARDBY[k]),k+' hidden without '+need[k]); G.tools[need[k]]=true; assert(R.eligible(R.CARDBY[k]),k+' offered with '+need[k]); }
});
await t('Blast Rounds hurts mobs near the hit; Chain Blast sets off a second blast', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,3);
  const a=dummy(R,300,200), b=dummy(R,320,200), far=dummy(R,500,200); G.boost.xr=1; R.xrBoom(300,200,100,0);
  assert(a.hp<1e6&&b.hp<1e6,'mobs in the blast take damage'); assert.equal(far.hp,1e6,'a mob far away does not');
  G.boost.xr2=1; G.boost.xr3=1; const c=dummy(R,300,300); c.hp=1; const d=dummy(R,335,300); const n0=G.delay.length; R.xrBoom(300,300,100,0);
  assert(c.dead,'the weak mob dies'); assert(G.delay.length>n0,'its blast is queued');
});
await t('linked cards change other weapons\' hits', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,3); G.tools={laser:true,cryo:true,rail:true,mortar:true};
  const e=dummy(R,300,200); assert.equal(R.linkMul(e,'rail',false,10),1);
  e.chl=1; G.boost.rcold=1; assert.equal(R.linkMul(e,'rail',false,10),1.5,'Cold Rail vs a chilled mob');
  G.boost.lthm=1; assert.equal(R.linkMul(e,'laser',true,10),1.5,'Thermal Shock vs a chilled mob');
  G.boost.amsp=1; R.ammoHit(e,10); assert(Math.abs(R.linkMul(e,'mortar',false,10)-1.3)<1e-9,'Spotter Rounds mark for shells');
  G.boost.amig=1; const f=dummy(R,400,200); R.ammoHit(f,10); assert(R.ignBurning(f),'Ignite Rounds set the mob burning');
  G.boost.amcy=1; const g=dummy(R,450,200); R.ammoHit(g,10); assert(g.chl>0,'Cryo Rounds chill');
});
await t('laser and cryo line numbers', async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{cyfrz:6}})}), R=w.__rr; const G=play(w,3);
  assert(!R.CARDBY.lign,'Hot Ignite is gone (build 408)'); assert.equal(R.CARDBY.lsear.name,'Searing Beam'); assert.equal(R.CARDBY.lsear.max,1);
  const i0=R.ignX(); G.boost.lsear=1; assert.equal(R.ignX(),i0,'Searing Beam adds no Ignite');
  { G.boost={}; const lo=dummy(R,300,200), hi=dummy(R,400,200); lo.hp=0.25e6; hi.hp=0.5e6; mtFlat(R,lo); mtFlat(R,hi);
    R.hurt(lo,1000,'e',true,0,'laser'); R.hurt(hi,1000,'e',true,0,'laser'); const dLo0=0.25e6-lo.hp, dHi0=0.5e6-hi.hp;
    G.boost.lsear=1; lo.hp=0.25e6; hi.hp=0.5e6; R.hurt(lo,1000,'e',true,0,'laser'); R.hurt(hi,1000,'e',true,0,'laser');
    assert(Math.abs((0.25e6-lo.hp)/dLo0-1.4)<1e-9,'Searing Beam: +40% beam damage below 30% health');
    assert(Math.abs((0.5e6-hi.hp)/dHi0-1)<1e-9,'no bonus at 50% health');
    lo.hp=0.25e6; R.hurt(lo,1000,'e',true,0,'laser-ignite'); const dIg1=0.25e6-lo.hp; G.boost.lsear=0; lo.hp=0.25e6; R.hurt(lo,1000,'e',true,0,'laser-ignite');
    assert(Math.abs(dIg1-(0.25e6-lo.hp))<1e-9,'the Ignite burn gets no Searing bonus'); }
  const l0=R.ignLinger(); G.boost.lign2=1; assert.equal(R.ignLinger(),l0*2,'Long Burn doubles the linger');
  const f0=R.cyFrz(); assert.equal(f0,R.ST.cyfrz(0),'Long Freeze levels no longer count'); G.boost.cyperm=1; assert(R.cyFrz()>f0,'Permafrost adds freeze time');
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
