/* Build 216: the railgun fires a fast slug down its aimed line instead of an instant beam. Mobs on the line are hit only when the slug reaches them,
   each once, for the same damage the beam dealt; mobs off the line are not hit.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/rail216.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:5,sel:5}},gems:0,intro:1,wown:{rail:1}},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
await t('the slug flies down the line and hits each mob on it once, when it gets there',async()=>{
  const w=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['rail'])}), R=w.__rr;
  R.MAN.ai=false; R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.railT=1e9;
  const near=R.spawn('rock',300,520,{vx:0}), far=R.spawn('rock',300,40,{vx:0}), off=R.spawn('rock',300,300,{vx:0});
  for(const e of [near,far,off]){ e.hp=e.maxhp=1e6; e.vx=e.vy=0; e.res={k:1,b:1,e:1}; }
  const hn=near.hp, hf=far.hp;
  /* fire straight up from the gun, whatever its x: put the near and far mobs right on that line */
  const piv=R.defPos('rail'); near.x=far.x=piv.x;
  R.railFire(0,1);
  assert.strictEqual(near.hp,hn,'nothing is hit the moment it fires'); assert.strictEqual(G.rslugs.length,1,'one slug in the air');
  let tNear=-1,tFar=-1; for(let i=1;i<=60;i++){ for(const e of [near,far,off]){ e.vx=e.vy=0; } near.y=520; far.y=40; R.update(1/120); if(tNear<0&&near.hp<hn) tNear=i; if(tFar<0&&far.hp<hf){ tFar=i; assert(G.rslugs[0]&&!G.rslugs[0].hit.has(off),'the slug passed the mob off the line'); } }
  assert(tNear>0&&tFar>0,'both mobs on the line are hit: '+tNear+' '+tFar); assert(tFar>tNear,'the far mob is hit later than the near one');
  const dn=hn-near.hp, df=hf-far.hp; assert(dn>0&&Math.abs(dn-df)<1e-6,'same damage to each: '+dn+' '+df);
  for(let i=0;i<60;i++) R.update(1/30); assert.strictEqual(hn-near.hp,dn,'hit only once'); assert.strictEqual(G.rslugs.length,0,'the slug is gone once it leaves the field');
  R.render(); assert.deepStrictEqual(errs,[]);
});
await t('build 218: the slug breaks armor; armored and elite mobs take 1.5x with no kinetic resistance, a shield dome takes 2x',async()=>{
  const w=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['rail'])}), R=w.__rr;
  R.MAN.ai=false; R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.railT=1e9;
  const piv=R.defPos('rail'), plain=R.spawn('rock',piv.x,560,{vx:0}), tough=R.spawn('brute',piv.x,380,{vx:0});
  plain.res={k:1,b:1,e:1}; tough.res={k:0.5,b:1.5,e:0.7}; for(const e of [plain,tough]){ e.hp=e.maxhp=1e6; e.vet=0; }
  const dmg=R.railDmg(); R.railFire(0,1);
  for(let i=0;i<40;i++){ for(const e of [plain,tough]){ e.vx=e.vy=0; e.x=piv.x; } plain.y=560; tough.y=380; G.teachQ=[]; G.state='playing'; R.update(1/120); }
  const dp=1e6-plain.hp, dt=1e6-tough.hp;
  assert(Math.abs(dp-dmg)<1e-6,'plain mob takes the base damage: '+dp+' vs '+dmg);
  assert(Math.abs(dt-dmg*R.railHeavyX())<1e-6,'a Brute (half kinetic armor) takes the Armor Piercer bonus (2x at level 0 since build 265): '+dt+' vs '+dmg*R.railHeavyX());
  G.enemies.length=0; G.rslugs.length=0;
  const dr=R.spawn('shield',piv.x,420,{vx:0}); dr.hp=dr.maxhp=1e6; const b0=dr.bub; assert(b0>0,'the drone has a dome');
  R.railFire(0,1); for(let i=0;i<40;i++){ dr.vx=dr.vy=0; dr.x=piv.x; dr.y=420; G.teachQ=[]; G.state='playing'; R.update(1/120); }
  const db=b0-dr.bub; assert(Math.abs(db-dmg*R.RAIL_DOME)<1e-6||dr.bub<=0,'the dome takes 2x: '+db+' vs '+dmg*R.RAIL_DOME);
  R.render(); assert.deepStrictEqual(errs,[]);
});
console.log(n+' passed'); process.exit(0);
