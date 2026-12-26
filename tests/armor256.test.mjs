/* Build 256: Armor Piercer replaces Wide Bore on the railgun; no widening for the railgun anywhere; Stun Slug card replaces Wide Slug. Same line id (rwid): each level raises the bonus vs armored, elite and boss mobs (1.5x to 2.4x); the slug width is fixed.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/armor256.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], rects=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k==='fillRect') return (x,y,ww,h)=>rects.push({x,y,w:ww,h,f:st.fillStyle}); if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:5}}})}); const R=w.__rr;
const u=R.UPS.find(x=>x.id==='rwid');
await t('the line is Armor Piercer, not Wide Bore', async()=>{ assert.equal(u.name,'Armor Piercer'); assert.equal(u.max,24);   /* build 264: twice the steps; build 309: twice again */ assert(/x vs armored, elite and boss mobs/.test(u.txt(0)),u.txt(0)); });
await t('bonus goes from 2x to 3.2x (build 265, was 1.5x to 2.4x)', async()=>{ assert(Math.abs(R.ST.rwid(0)-2)<1e-9); assert(Math.abs(R.ST.rwid(24)-3.2)<1e-9); });
await t('levels raise the armored hit, not the slug width', async()=>{
  const w0=(R.P.lv.rwid=0, R.railW()), h0=R.railHeavyX(); R.P.lv.rwid=24; const w6=R.railW(), h6=R.railHeavyX(); R.P.lv.rwid=0;
  assert.equal(w0,w6,'width unchanged'); assert(h6>h0+0.8,'bonus '+h0+' -> '+h6);
});
await t('a brute takes the Armor Piercer bonus from the slug', async()=>{
  const w2=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['rail'])}), R2=w2.__rr; R2.P.lv.rwid=24;
  R2.MAN.ai=false; R2.startLevel(3,'belt',false); const G=R2.G; G.teachQ=[]; const o=w2.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.railT=1e9;
  const piv=R2.defPos('rail'), tough=R2.spawn('brute',piv.x,380,{vx:0}); tough.res={k:0.5,b:1.5,e:0.7}; tough.hp=tough.maxhp=1e6; tough.vet=0;
  const dmg=R2.railDmg(); R2.railFire(0,1);
  for(let i=0;i<40;i++){ tough.vx=tough.vy=0; tough.x=piv.x; tough.y=380; G.teachQ=[]; G.state='playing'; R2.update(1/120); }
  const dt=1e6-tough.hp; assert(Math.abs(dt-dmg*3.2)<1e-6,'took '+dt+' vs '+dmg*3.2);   /* build 265: 3.2x at max */
});
await t('no widening for the railgun anywhere: fixed slug, no Wide Slug card, Gauss Cannon only hits harder', async()=>{
  assert.equal(R.railW(),15); R.P.lv.rwid=24; assert.equal(R.railW(),15); R.P.lv.rwid=0;
  assert(!R.CARDBY.rwide,'Wide Slug card gone'); assert(!/wide/i.test(R.CARDBY.rult.txt(1)),R.CARDBY.rult.txt(1));
  assert(!R.CARDS.some(c=>c.w==='rail'&&/width|wider/i.test(c.txt?c.txt(1):c.desc||'')),'no rail card mentions width');
});
await t('Stun Slug card replaces it: an occasional stun on slug hits', async()=>{
  const c=R.CARDBY.rstun; assert(c&&c.w==='rail'&&c.max===3); assert(/12% chance per mob hit to stun it for 1 s/.test(c.txt(1)),c.txt(1)); assert(/28%/.test(c.txt(3)));
  const w2=await boot({'rave-rampart-v5':save({}),'nd_loadout_v1':JSON.stringify(['rail'])}), R2=w2.__rr;
  R2.MAN.ai=false; R2.startLevel(3,'belt',false); const G=R2.G; G.teachQ=[]; const o=w2.document.getElementById('teachov'); if(o) o.remove();
  G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.railT=1e9; G.boost=G.boost||{};
  assert(R2.eligible(R2.CARDBY.rstun),'offered with the railgun equipped'); R2.applyCard(R2.CARDBY.rstun); R2.applyCard(R2.CARDBY.rstun); R2.applyCard(R2.CARDBY.rstun); R2.RSTUN_P[3]=100;
  const piv=R2.defPos('rail'), m=R2.spawn('rock',piv.x,420,{vx:0}); m.hp=m.maxhp=1e6;
  R2.railFire(0,1); for(let i=0;i<20;i++){ m.x=piv.x; G.teachQ=[]; G.state='playing'; R2.update(1/120); }
  assert(m.frz>0.5,'stunned '+m.frz); R2.RSTUN_P[3]=28;
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
