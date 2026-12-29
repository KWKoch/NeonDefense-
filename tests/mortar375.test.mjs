/* Build 375 (Keith, Dec 29 2026): "Let's give shield mobs shield a it more health (progressed with level etc) they are a bit weak rn. Also let's make sure
   that mortar only hits single targets at or below ozone unless no groups are avail".
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/mortar375.test.mjs */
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

await t('shield domes get more health, growing with level to full strength', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
  const at=n=>{ play(w,n); return R.bubUp(); };
  assert(Math.abs(at(8)-0.3)<1e-9,'0.3 of full on the level drones arrive (was stuck at 0.25)'); assert(Math.abs(at(30)-0.52)<1e-9,'+0.01 a level'); assert.equal(at(80),1,'full strength by 78');
  assert.equal(R.bubK(),0.25,'the old ease-in reads a quarter on every level, which is why it was replaced');
  const G=play(w,20); const d=R.spawn('shield',200,200,{}); assert(Math.abs(d.bubMax-Math.round(d.maxhp*4*0.42))<=1,'dome = health x 4 x 0.42 on level 20');
});
await t('the mortar shells a group, not a lone mob above the ozone, when a group is in reach', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={mortar:true}; G.mort=2;
  const oz=R.ozY(300); const lone=mob(R,100,oz-260,400); const g=[mob(R,420,oz-200),mob(R,440,oz-195),mob(R,430,oz-215)];
  const s=shot(R,G); assert(s,'fires'); assert(Math.hypot(s.tx-430,s.ty-(oz-203))<60,'at the group, not the tougher lone mob: '+JSON.stringify([s.tx,s.ty]));
});
await t('a lone mob at or below the ozone can still be shelled while a group is up the field', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={mortar:true}; G.mort=2;
  const oz=R.ozY(150); const low=mob(R,150,oz+10,400); const g=[mob(R,420,oz-300,20),mob(R,440,oz-295,20),mob(R,430,oz-315,20)];
  const s=shot(R,G); assert(s,'fires'); assert(Math.hypot(s.tx-150,s.ty-low.y)<60,'at the mob past the line: '+JSON.stringify([s.tx,s.ty]));
});
await t('with no group anywhere, a lone mob is shelled as before', async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; const G=play(w,12); G.tools={mortar:true}; G.mort=2;
  const oz=R.ozY(200); mob(R,200,oz-250,400); const s=shot(R,G); assert(s&&Math.abs(s.tx-200)<40,'fires at the lone mob'); assert.equal(R.MORT_GRP,3); assert.deepEqual(errs,[]);
});
console.log(n+' passed'); process.exit(0);
