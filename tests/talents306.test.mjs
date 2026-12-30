/* Build 306 (Keith, Dec 25 2026: "Let's make sure the T2/T3 for base defense weapons have actual uniqueness like we did for the turret", then his picks):
   laser, cryo, rail and mortar talents change how the weapon plays; mortar hybrids are charges picked on the loadout screen.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/talents306.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:24,sel:5}},gems:0,intro:1,wown:{mortar:1,laser:1,cryo:1,rail:1}},o));
const tn=(...k)=>Object.fromEntries(k.map(x=>[x,1]));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const dummy=(R,x,y,type,hp)=>{ const e=R.spawn(type||'rock',x,y,{}); e.vx=0; e.vy=0; e.hp=e.maxhp=hp||1e6; e.res={k:1,b:1,e:1}; return e; };

await t('no base weapon talent is a stat bump, and every tooltip is short', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
  for(const wp of ['laser','cryo','rail','mortar']) for(const nd of R.TREE[wp].nodes){ assert.equal(Object.keys(nd.eff).length,0,wp+' '+nd.id+' has no stat bump'); assert(nd.d&&nd.d.length<=52,wp+' '+nd.id+' tooltip is short: '+nd.d); }
  assert.deepEqual(R.TREE.mortar.nodes.filter(x=>x.ch).map(x=>x.name),['EM Projectiles','Nutcracker','Carpet Bomb']);
});
await t('laser: Refraction splits to nearby mobs, Conflagration ignites mobs near the beam', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('laser_px','laser_pt'),lv:{lret:3}})}), R=w.__rr; const G=play(w,24); G.tools={laser:true};
  const e=dummy(R,200,200), a=dummy(R,260,200), far=dummy(R,200,500); const b=R.lasNew(e); for(let i=0;i<10;i++) R.lasBurn(b,0.05,1);
  assert(a.hp<1e6,'a nearby mob takes a split'); assert.equal(far.hp,1e6,'a far mob does not'); assert(b.ref&&b.ref.length>=1);
  /* Conflagration: a mob right beside the beam (not its target) starts burning */
  const w2=await boot({'rave-rampart-v5':save({tn:tn('laser_pt'),lv:{lret:3}})}), R2=w2.__rr; const G2=play(w2,24); G2.tools={laser:true};
  const tg=dummy(R2,200,60), b2=R2.lasNew(tg); R2.lasBurn(b2,0.01,1); const o=R2.lasFrom(), side=dummy(R2,(o.x+tg.x)/2+12,(o.y+tg.y)/2), off=dummy(R2,o.x+300>500?20:o.x+300,(o.y+tg.y)/2);
  R2.lasBurn(b2,0.05,1); assert(side.ign&&side.ign.dps>0,'a mob beside the beam ignites'); assert(!off.ign,'a mob away from the beam does not');
});
await t('laser: Core Shot can kill a non-heavy target outright, never a brute', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('laser_tx')})}), R=w.__rr; const G=play(w,24); G.tools={laser:true}; w.Math.random=()=>0;
  const e=dummy(R,200,200,'rock'); const b=R.lasNew(e); b.t=99; R.lasBurn(b,0.6,1); assert(e.dead,'killed by Core Shot');
  const br=dummy(R,200,200,'brute'); const b2=R.lasNew(br); b2.t=99; R.lasBurn(b2,0.6,1); assert(!br.dead,'a brute is never core-shot');
});
await t('laser: Death Ray lances the whole line at full heat', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('laser_ap')})}), R=w.__rr; const G=play(w,24); G.tools={laser:true};
  const e=dummy(R,200,100); const b=R.lasNew(e); b.t=99; R.lasBurn(b,0.01,1); assert(G.dray&&G.dray.length===1,'a lance fired'); assert.equal(G.drT,6);
});
await t('cryo: Polar Front triples the cloud and adds a 5 s cold burn; Absolute Zero freezes heavies on every 3rd cloud', async()=>{
  const w0=await boot({'rave-rampart-v5':save({})}), r0=w0.__rr.cyR(); const w=await boot({'rave-rampart-v5':save({tn:tn('cryo_tx','cryo_ap')})}), R=w.__rr; const G=play(w,24); G.tools={cryo:true};
  assert(Math.abs(R.cyR()/r0-3)<1e-6,'3x cloud');
  const e=dummy(R,200,200,'rock'); R.cryoHit(200,200); assert(e.cdot&&e.cdot.until-G.time>4.9,'5 s cold burn');
  const br=dummy(R,400,200,'brute'); R.cryoHit(400,200); assert(!(br.frz>0),'2nd cloud only chills a brute'); R.cryoHit(400,200); assert(br.frz>0,'3rd cloud freezes it');
});
await t('cryo: Flash Freeze cuts the recharge on a shatter; Frost Field leaves frost', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('cryo_pt','cryo_px')})}), R=w.__rr; const G=play(w,24); G.tools={cryo:true};
  G.cryoT=5; const e=dummy(R,200,200); R.cryoShatter(e,1); assert.equal(G.cryoT,4);
  R.cryoHit(200,200); for(let i=0;i<40;i++) R.updateCryo(0.1); assert(G.cyfr&&G.cyfr.length,'frost is left behind');
});
await t('rail: Hunter Sight aims at the toughest armored mob; Mass Driver hits 3x on every 5th slug', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('rail_tx','rail_ap')})}), R=w.__rr; const G=play(w,24); G.tools={rail:true};
  const soft=dummy(R,100,200,'rock'), b=dummy(R,330,150,'brute'); b.res={k:0.5,b:1,e:1}; const a=R.railAim(); assert(a>0,'swings toward the brute');
  G.railN=4; G.rail={a:a,ta:a,t:99,max:1,rt:1}; R.updateRail(0.01); assert.equal(G.rslugs[G.rslugs.length-1].md,1,'5th slug is a Mass Driver');
});
await t('mortar: charges are owned talents, the loadout picks one, and each changes the shell', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('mortar_pt','mortar_tx')})}), R=w.__rr; const G=play(w,24); G.tools={mortar:true};
  assert.deepEqual(R.mChOwned(),['pt','tx']); assert.equal(R.mCh(),'pt','first owned by default'); R.P.mch='tx'; assert.equal(R.mCh(),'tx'); R.P.mch='px'; assert.equal(R.mCh(),'pt','an unowned pick falls back');
  R.P.mch='tx'; const n0=G.delay.length; R.mortCharge({tx:300,ty:300},60,10); assert.equal(G.delay.length-n0,6,'Carpet Bomb queues 6 bomblets');
  w.Math.random=()=>0; R.P.mch='pt'; const m=dummy(R,300,300,'invader'); R.mortCharge({tx:300,ty:300},60,1); assert(m.frz>=0.5,'EM Rounds stun a mech');   /* build 337: darts are ethereal now */
  const w2=await boot({'rave-rampart-v5':save({tn:tn('mortar_px')})}), R2=w2.__rr; play(w2,24); const ar=dummy(R2,300,300,'brute'); ar.res={k:0.3,b:0.3,e:1}; dummy(R2,310,300,'invader'); dummy(R2,290,300,'invader');   /* build 340: a shell that catches one mob does a third, so the armor test is in a crowd */
  R2.mortCharge({tx:300,ty:300},60,10); assert(1e6-ar.hp>=9.9*0.6,'Nutcracker hits through armor'); assert(ar.ncT>R2.G.time,'armor melted');
});
await t('the loadout screen offers the owned charges when the mortar is equipped', async()=>{
  const w=await boot({'rave-rampart-v5':save({tn:tn('mortar_pt','mortar_px'),en:99,enT:Date.now()}),nd_loadout_v1:JSON.stringify(['mortar'])}), R=w.__rr; R.preOpen(5,false);
  const pre=w.document.getElementById('pre'); const ch=[...pre.querySelectorAll('[data-p="ch"]')].map(b=>b.textContent); assert.deepEqual(ch,['EM Projectiles','Nutcracker']);
  pre.querySelector('[data-c="px"]').click(); assert.equal(R.P.mch,'px'); R.preClose();
});
await t('rail aims at heavy mobs over fast movers, even when the darts are closer to the city', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,24); G.tools={rail:true};
  const br=dummy(R,120,150,'brute'), ds=[]; for(let i=0;i<4;i++) ds.push(dummy(R,380,300+i*20,'dart'));
  const a=R.railAim(); br.dead=true; const aD=R.railAim(); br.dead=false; ds.forEach(d=>d.dead=true); const aB=R.railAim();
  assert(Math.abs(a-aB)<Math.abs(a-aD),'lines up the brute, not four darts ('+a.toFixed(2)+' brute '+aB.toFixed(2)+' darts '+aD.toFixed(2)+')');
});
console.log(n+" passed"); process.exit(0);
