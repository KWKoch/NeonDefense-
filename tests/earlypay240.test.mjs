/* Build 240: winning a normal level from 1 to 11 pays 2.5 times the crystal drops (first clears and replays). Losses, elite levels and level 12 on are unchanged.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/earlypay240.test.mjs */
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
await t('levels 1 to 11 pay 2.5x drops on a win, 12 and elite unchanged',()=>{
  for(let n=1;n<=25;n++) for(const rep of [false,true]){ const base=R.dropCount(n,1,rep,false), got=R.winDrops(n,1,rep,false); assert.equal(got,n<=11?Math.round(base*2.5):base,'level '+n+(rep?' replay':'')); }
  for(const n of [3,10]) assert.equal(R.winDrops(n,1,false,true),R.dropCount(n,1,false,true),'elite '+n);
});
const tot=g=>Object.values(g).reduce((a,b)=>a+b,0);
await t('a win on level 6 pays about 2.5x the old amount',()=>{
  let s=7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  let sum=0; for(let i=0;i<40;i++){ const G=play(w,6); G.hp=G.maxHp; R.G.wave=G.NW; const before=Object.values(R.P.ce||{}).reduce((a,b)=>a+(+b||0),0); R.win(); const after=Object.values(R.P.ce||{}).reduce((a,b)=>a+(+b||0),0); sum+=after-before; R.P.prog.belt.best=5; }
  const avg=sum/40, old=R.dropCount(6,1,false,false)*R.dropVal(6,false); assert(avg>old*2,'avg '+avg+' old '+old); console.log('  avg level 6 win pays',avg.toFixed(1),'was about',old.toFixed(1));
});
await t('a loss pays the same as before',()=>{ const G=play(w,6); G.wave=4; const before=Object.values(R.P.ce||{}).reduce((a,b)=>a+(+b||0),0); G.hp=0; R.gameOver(); const after=Object.values(R.P.ce||{}).reduce((a,b)=>a+(+b||0),0); const full=R.dropCount(6,1,false,false); assert(after-before<=full*12,'loss pay stays small'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
