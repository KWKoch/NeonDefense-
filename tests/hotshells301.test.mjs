/* Build 301 (Keith, Dec 25 2026: "Check last run, just had a group of invincible meteor mobs"). His level 16 run (build 300, laser + mortar)
   picked Hot Shells. Its mortar hits set mobs burning for NaN damage (the hit's damage was never passed in), the burn turned their health into NaN,
   and a mob with NaN health can never drop to zero, so every Meteor the mortar splashed became unkillable.
   This checks that Hot Shells burns for real damage and that a burning group still dies.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/hotshells301.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('Hot Shells: a mortar hit sets a Meteor burning for real damage, and its health stays a number',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,16); G.boost=Object.assign({},G.boost,{mhot:1});
  const m=R.spawn('rock',200,150,{vy:0},true); m.vy=0; const hp0=m.hp;
  R.hurt(m,1,'b',false,0,'mortar');
  assert(m.ign,'the shell set it burning'); assert(Number.isFinite(m.ign.dps)&&m.ign.dps>0,'burn damage is a real number: '+m.ign.dps);
  for(let i=0;i<30;i++) R.update(1/30);
  assert(Number.isFinite(m.hp),'health stays a number: '+m.hp); assert(m.hp<hp0||m.dead,'the burn did damage');
  assert.deepStrictEqual(errs,[]);
});
await t('Hot Shells: a group of Meteors splashed by the mortar can still be killed',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,16); G.boost=Object.assign({},G.boost,{mhot:1});
  const g=[]; for(let k=0;k<5;k++){ const m=R.spawn('rock',150+k*40,150,{},true); m.vy=0; g.push(m); }
  for(let s=0;s<40&&g.some(m=>!m.dead);s++){ for(const m of g) R.hurt(m,Math.max(1,m.maxhp*0.2),'b',false,0,'mortar'); R.update(1/30); }
  for(const m of g){ assert(Number.isFinite(m.hp)||m.dead,'health is a number: '+m.hp); assert(m.dead,'every Meteor in the group died (hp '+m.hp+' of '+m.maxhp+')'); }
  assert.deepStrictEqual(errs,[]);
});
console.log(n+' passed'); process.exit(0);
