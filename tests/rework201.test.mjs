/* Build 201 rework: gem-bought skins replace the commander screen, the Mothership arms and fires as soon as it is on screen, and shield drones spread out
   instead of stacking. Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/rework201.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('skins sit in the Shop (build 271, Keith: "Move skins to the shop"), not the Arsenal, and cost gems',async()=>{
  const w=await boot({'rave-rampart-v5':save({gems:300})}), R=w.__rr;
  R.toArmory(); R.UI.nav='arsenal'; R.renderArmory();
  assert(!w.document.querySelector('[data-tab="skins"]')&&!w.document.querySelector('[data-tab="command"]'),'no Skins or Command tab in the Arsenal');
  R.UI.nav='shop'; R.renderArmory(); w.document.querySelector('[data-stab="skins"]').click();
  const seen=x=>!(x.ss>R.seasonNo()); assert.strictEqual(w.document.querySelectorAll('.sktile2').length,R.SKT.filter(seen).length+R.SKR.filter(seen).length);   /* build 279: a season's skins show once it starts */   /* build 271: skin tiles in the Shop */
  assert(R.SKT.every(s=>s.id==='std'||s.ss?s.price===0:s.price>0)&&R.SKR.every(s=>s.id==='std'||s.ss?s.price===0:s.price>0));
});
await t('buying spends gems, equips the skin, refuses when short, and equip needs ownership',async()=>{
  const w=await boot({'rave-rampart-v5':save({gems:300})}), R=w.__rr, P=()=>R.P;
  const g0=P().gems; R.skinAct('buy:t:ember'); assert.strictEqual(P().gems,g0-120); assert.strictEqual(P().skin.t,'ember');
  R.skinAct('buy:r:plasma'); assert.strictEqual(P().gems,g0-240); assert.strictEqual(P().skin.r,'plasma');
  R.skinAct('buy:t:solar'); assert(!P().skin.own.t.solar,'not enough gems'); assert.strictEqual(P().gems,g0-240);
  R.skinAct('eq:t:volt'); assert.strictEqual(P().skin.t,'ember','cannot equip what you do not own');
  R.skinAct('eq:t:std'); assert.strictEqual(P().skin.t,'std'); R.skinAct('buy:t:ember'); assert.strictEqual(P().gems,g0-240,'buying an owned skin costs nothing');
});
await t('skins survive a reload',async()=>{
  const sk={own:{t:{ember:1},r:{comet:1}},t:'ember',r:'comet'};
  const w=await boot({'rave-rampart-v5':save({skin:sk})}), R=w.__rr;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(R.P.skin)),sk);
});
await t('levels play and draw with every turret skin and every round skin',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
  R.SKR.forEach((r,i)=>{ const T=R.SKT[i%R.SKT.length]; R.P.skin={own:{t:{[T.id]:1},r:{[r.id]:1}},t:T.id,r:r.id}; const G=play(w,3);
    for(let s=0;s<120;s++){ if(G.state==='cards') R.pickCard(0); if(G.state!=='playing') G.state='playing'; R.update(1/30); R.render(); } });
  assert.deepStrictEqual(errs,[]);
});
await t('the Mothership arms as soon as it is on screen and fires orbs before a mid build kills it',async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{dmg:12,rate:7}})}), R=w.__rr; R.MAN.ai=true; const G=play(w,10);
  G.enemies.length=0; G.events=[]; G.nextT=1e9; R.spawn('boss',300,-120-R.TOPX,{});
  const b=G.enemies.find(e=>e.type==='boss'); assert(b,'boss spawned');
  const seen=new Set(); let orbs=0, armedAt=null;
  for(let s=0;s<30*20&&!b.dead;s++){ if(G.state!=='playing') G.state='playing'; R.update(1/30);
    if(b.armed&&armedAt===null) armedAt=s/30; for(const e of G.enemies) if(e.type==='orb'&&e.mo===1&&!seen.has(e)){ seen.add(e); orbs++; } }
  assert(armedAt!==null&&armedAt<4,'armed within 4 s of spawning: '+armedAt); assert(orbs>0,'fired orbs');
});
await t('shield drones spread out instead of stacking on one spot',async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{dmg:6}})}), R=w.__rr; const G=play(w,21);
  G.enemies.length=0; G.events=[]; G.nextT=1e9;
  [300,300,300].forEach((x,i)=>R.spawn('shield',x,-30-i*40,{vx:0}));
  for(let i=0;i<14;i++) R.spawn(['rock','chunk','dart','brute'][i%4],40+((i*97)%520),-60-(i*37%300),{vx:0});
  for(let s=0;s<30*9;s++){ if(G.state!=='playing') G.state='playing'; R.update(1/30); }
  const ds=G.enemies.filter(e=>e.type==='shield'&&!e.dead); console.log(ds.map(e=>e.x.toFixed(0)+'/'+e.y.toFixed(0)+' lead '+!!e.lead+' hold '+e.hold).join(' , ')); assert(ds.length>=2,'drones alive');
  let mn=1e9; for(let a=0;a<ds.length;a++) for(let c=a+1;c<ds.length;c++) mn=Math.min(mn,Math.hypot(ds[a].x-ds[c].x,ds[a].y-ds[c].y)); assert(mn>=R.BUB_R,'drones that started in one spot end at least a dome apart: '+mn.toFixed(0));
});
console.log(n+' passed');
process.exit(0);
