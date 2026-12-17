/* Build 225 (Keith, Dec 17 2026: elite 5 opened with most of the screen full of mobs): every level opens light, elite levels and normal levels 4 to 8
   send fewer, tougher mobs with the same total health, and a level keeps its total weight.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/density225.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:25,sel:25}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
/* mobs on screen after 30 s if nothing is ever killed */
function crowd(w,lvl,elite,secs){
  const R=w.__rr; R.startLevel(lvl,'belt',elite); const G=R.G; let at=0;
  for(let i=0;i<secs*30;i++){
    G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); if(G.state!=='playing'&&G.state!=='over') G.state='playing'; G.pickQ=0;
    for(const e of G.enemies) if(!e.dead) e.hp=e.maxhp=1e9;
    G.hp=G.maxHp=1e9; R.update(1/30);
  }
  return G.enemies.filter(e=>!e.dead&&e.y>-R.TOPX&&e.y<R.ozY(e.x)+10).length;
}

const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;

await t('the first three waves of every level open light and a level keeps its total weight',async()=>{
  for(let lv=2;lv<=25;lv++){ const NW=R.waveCount(lv), boss=R.isBoss(lv), last=boss?NW-1:NW; let sum=0;
    for(let k=1;k<=last;k++) sum+=R.openRamp(lv,k,NW);
    assert(Math.abs(sum-last)<1e-9,'level '+lv+' total weight '+sum+' vs '+last);
    assert(R.openRamp(lv,1,NW)<R.openRamp(lv,2,NW)&&R.openRamp(lv,2,NW)<R.openRamp(lv,3,NW)&&R.openRamp(lv,3,NW)<1,'level '+lv+' ramps up');
  }
  assert.strictEqual(R.openRamp(1,1,R.waveCount(1)),1,'level 1 keeps its own start');
});

await t('elite levels send fewer, tougher bodies than before',async()=>{
  R.startLevel(5,'belt',true); assert(R.mobnG(5)<R.mobn(5)*0.7,'elite 5 counts fewer bodies');
  R.startLevel(5,'belt',false); assert(R.mobnG(5)<R.mobn(5)&&R.mobnG(12)===R.mobn(12),'normal 4 to 8 trimmed, later levels unchanged');
});

await t('no level fills the screen in its first 30 seconds',async()=>{
  for(const [lv,el,max] of [[5,true,30],[7,true,35],[6,false,40],[7,false,45]]){ const c=crowd(w,lv,el,30); assert(c<=max,(el?'elite ':'normal ')+lv+': '+c+' mobs on screen at 30 s'); }
});
assert(!errs.length,errs.join(' | '));
console.log(n+' passed'); process.exit(0);
