/* Build 215: latchers latch on just above the ozone line and heal by what they drain from the base.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/latcher215.test.mjs */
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
await t('a latcher latches just above the ozone line, not at the turret, and never counts as through',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,16);
  const e=R.spawn('leech',300,200,{vx:0}); e.hp=e.maxhp=1e6;
  for(let i=0;i<300&&!e.latched;i++) R.update(1/30);
  assert(e.latched,'latched'); assert(Math.abs(e.y-(R.ozY(e.x)-R.LCH_UP))<0.01,'at ozone: y '+e.y+' oz '+R.ozY(e.x));
  for(let i=0;i<60;i++) R.update(1/30); assert(!e.oz,'stays above the line'); assert(e.y<R.ozY(e.x));
  R.render(); assert.deepStrictEqual(errs,[]);
});
await t('a latched latcher heals by what it drains, up to full health',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,16);
  const e=R.spawn('leech',300,200,{vx:0}); e.hp=e.maxhp=1e6;   /* build 309: level 16's lower band let the turret kill it before it latched */ for(let i=0;i<300&&!e.latched;i++) R.update(1/30); assert(e.latched);
  e.maxhp=1000; e.hp=500; e.res={k:0,b:0,e:0}; G.hp=G.maxHp=1e6;   /* the turret's hits do nothing here, so only the drain changes its health */ const hp0=G.hp, h0=e.hp;
  for(let i=0;i<30;i++) R.update(1/30);
  const drained=hp0-G.hp, healed=e.hp-h0; assert(drained>0,'drains the base'); assert(Math.abs(healed-drained)<1e-6,'heals '+healed+' for '+drained+' drained');
  e.hp=e.maxhp; for(let i=0;i<30;i++) R.update(1/30); assert.strictEqual(e.hp,e.maxhp,'no overheal');
});
console.log(n+' passed'); process.exit(0);
