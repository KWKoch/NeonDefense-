/* Build 202: a Splitter breaks into asteroids (build 271: two medium rocks, each breaking into two small ones) in its own colour, each with a tenth of its health and a health bar that shows from the start.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/splitter202.test.mjs */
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

/* build 433 (Keith, Jan 1 2027: "The laser's still not being shut off for a full half second in between targets") */
const run=(R,G,frames,each)=>{ for(let f=0;f<frames;f++){ for(let i=0;i<Math.max(1,G.speed||1);i++) R.update(1/60); each(f); } };
async function gapAfterKill(speed){
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,25);
  G.speed=speed; G.tools.laser=true; G.las=null; G.las2=null; G.lasOH=false; G.lasH=0; G.maxHp=G.hp=1e9;
  const mk=(x,y)=>{ const e=R.spawn('rock',x,y,{cr:0}); e.vx=0; e.vy=0; e.hp=e.maxhp=1e7; e.res={k:1,b:1,e:1}; return e; };
  const A=mk(150,300), B=mk(470,330); A.hp=A.maxhp=2e7; G.las=R.lasNew(A);
  const keep=()=>{ G.enemies=G.enemies.filter(e=>e===A||e===B||e.type==='orb'); G.pickQ=0; if(G.state!=='playing') G.state='playing'; G.events=[]; };
  let lastOn=-1, kill=-1, next=-1, f0=0;
  run(R,G,60*20,f=>{ keep(); const b=G.las; if(kill<0&&b&&b.on&&b.e===A){ lastOn=f; if(!f0) f0=f; if(f-f0>30){ R.killEnemy(A,true,'laser'); kill=f; } }
    if(kill>=0&&next<0&&b&&b.on&&b.e!==A) next=f; });
  assert(kill>=0,'the laser fired on the first mob'); assert(next>=0,'the laser fired on the next mob');
  return (next-lastOn-1)/60;   /* real seconds with the beam off */
}
await t('the main beam is off at least 0.5 real seconds between targets at 1x',async()=>{ const g=await gapAfterKill(1); assert(g>=0.5-1/60,'off '+g.toFixed(3)+' s'); });
await t('the main beam is off at least 0.5 real seconds between targets at 2x and 3x',async()=>{ for(const s of [2,3]){ const g=await gapAfterKill(s); assert(g>=0.5-1/60,s+'x off '+g.toFixed(3)+' s'); } });
await t('a switch to a new target mid-beam keeps the beam off 0.5 real seconds',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,25); G.speed=1; G.tools.laser=true; G.las=null; G.lasOH=false; G.lasH=0; G.maxHp=G.hp=1e9;
  const mk=(x,y)=>{ const e=R.spawn('rock',x,y,{cr:0}); e.vx=0; e.vy=0; e.hp=e.maxhp=1e8; e.res={k:1,b:1,e:1}; return e; };
  const A=mk(150,300), C=mk(420,320); const keep=()=>{ G.enemies=G.enemies.filter(e=>e===A||e===C); G.pickQ=0; G.events=[]; if(G.state!=='playing') G.state='playing'; };
  G.las=R.lasNew(A); let lastOn=-1, sw=-1, next=-1;
  run(R,G,60*15,f=>{ keep(); const b=G.las; if(sw<0&&b&&b.on&&b.e===A){ lastOn=f; if(f>200){ G.las=R.lasNew(C); sw=f; } } else if(sw>=0&&next<0&&b&&b.on&&b.e===C) next=f; });
  assert(sw>=0&&next>=0,'switched and fired'); const g=(next-lastOn-1)/60; assert(g>=0.5-1/60,'off '+g.toFixed(3)+' s');
});
console.log(n+' passed'); process.exit(0);
