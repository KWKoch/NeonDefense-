/* Build 245 targeting: proximity first, then the weapon's damage type; area weapons favor groups; the mortar won't drop two shells on one spot.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/target245.test.mjs */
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
const w=await boot({}); const R=w.__rr;
const mob=(G,type,x,y,hp)=>{ const e=R.spawn(type,x,y,{cr:0}); e.vx=0; e.vy=0; e.hp=e.maxhp=hp||40; return e; };
await t('within proximity range the laser takes the mob weakest to energy',()=>{
  const G=play(w,5); G.enemies.length=0; const oz=R.ozY(200);
  const a=mob(G,'rock',150,oz-200), b=mob(G,'invader',260,oz-230); a.res={k:1,b:1,e:0.5}; b.res={k:1,b:1,e:1.5};
  assert.equal(R.focusMob(),a,'rock is closest'); assert.equal(R.typeFocus('e'),b,'invader is 30 px further up but weak to energy');
  const c=mob(G,'invader',300,oz-400); c.res={k:1,b:1,e:1.8}; assert.equal(R.typeFocus('e'),b,'a mob far up the field does not beat proximity');
});
await t('the mortar does not drop a second shell on a spot a shell is already headed to',()=>{
  const G=play(w,5); G.tools.mortar=true; G.enemies.length=0; G.shells=[]; const oz=R.ozY(200);
  for(let i=0;i<4;i++) mob(G,'rock',180+i*12,oz-240+(i%2)*10,6);
  G.mort=2; G.amT=0; R.autoMortar(0.3); assert.equal(G.shells.length,1,'first shell fired');
  G.amT=0; R.autoMortar(0.3); assert.equal(G.shells.length,1,'second shell held back');
  mob(G,'rock',60,oz-300,6); mob(G,'rock',72,oz-292,6); G.amT=0; R.autoMortar(0.3);
  if(G.shells.length>1){ const [s1,s2]=G.shells; assert(Math.hypot(s1.tx-s2.tx,s1.ty-s2.ty)>40,'second shell goes elsewhere'); }
});
await t('the cryo picks a group near the line over a lone mob further up',()=>{
  const G=play(w,5); G.enemies.length=0; G.cyb=[]; G.cyc=[]; const oz=R.ozY(200);
  const lone=mob(G,'rock',80,oz-300,40); for(let i=0;i<5;i++) mob(G,'rock',260+i*10,oz-310+(i%2)*8,40);
  const p=R.cryoAim(); assert(p&&p.x>200,'aims at the group '+JSON.stringify(p));
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
