/* Build 401 (Keith, Dec 30 2026: "reduce turret resistance I would suggest"; "Turret targets where the human is. Further reduce mortar single target priority
   and raise priority for such mobs as the egg sac"). Egg sacs take about 70% of turret damage; the mortar prefers spawners and scores lone non-spawners lower.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/mortar401.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:5}},gems:0,intro:1,wown:{mortar:1,laser:1}},o));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const mob=(R,x,y,hp)=>{ const e=R.spawn('rock',x,y,{}); e.vx=0; e.vy=0; e.hp=e.maxhp=hp||60; e.res={k:1,b:1,e:1}; return e; };
const shot=(R,G)=>{ G.amT=0; const n0=G.shells.length; R.autoMortar(1/30); return G.shells.length>n0?G.shells[G.shells.length-1]:null; };

const egg=(R,x,y)=>{ const e=R.spawn('egg',x,y,{}); e.vx=0; e.vy=0; e.hc=1e9; return e; };
await t('egg sacs take full turret damage at levels 21-24 (build 405; was about 70% in 401, 53% before)', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
  for(const n of [21,24]){ const G=play(w,n); G.mut=null; const e=R.spawn('egg',300,200,{}); const k=R.turK(e); assert(k>=1,'level '+n+' turret on an egg sac x'+k.toFixed(3)+' (build 405: biologicals take full turret damage)'); }
  assert.deepEqual(errs,[]); });
await t('the mortar shells an egg sac over a pair of small mobs and over a tougher lone mob', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,21); G.tools={mortar:true}; G.mort=2;
  const oz=R.ozY(300); const s0=egg(R,120,oz-260); const g=[mob(R,420,oz-200,20),mob(R,440,oz-195,20)]; mob(R,280,oz-240,200);
  const s=shot(R,G); assert(s,'fires'); assert(Math.hypot(s.tx-120,s.ty-s0.y)<60,'at the sac: '+JSON.stringify([s.tx,s.ty])); });
await t('a lone mob that spawns nothing scores lower than before, and a group still wins over it', async()=>{
  { const w0=await boot({'rave-rampart-v5':save({})}); assert(w0.__rr.MORT_LONE_K<1&&w0.__rr.MORT_SPAWN.egg>1); }
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={mortar:true}; G.mort=2;
  const oz=R.ozY(300); mob(R,100,oz-260,400); const g=[mob(R,420,oz-200),mob(R,440,oz-195),mob(R,430,oz-215)];
  const s=shot(R,G); assert(s&&Math.hypot(s.tx-430,s.ty-(oz-203))<60,'at the group'); assert.deepEqual(errs,[]); });
console.log('mortar401: '+n+' passed'); process.exit(0);
