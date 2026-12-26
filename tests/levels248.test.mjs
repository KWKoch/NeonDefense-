/* Build 248: level 13 splitters at 75% health (pieces follow), twist health on levels 11, 12, 13 and 18 trimmed for a first-clear player, and the in-run ad box keeps a fixed size and pauses the run when the page is left.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/levels248.test.mjs */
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
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:13}}})}); const R=w.__rr;
const mk=(lvl,type)=>{ const G=play(w,lvl); G.hpS*=100; const e=R.spawn(type,200,100); return {G,e}; };   /* build 322: x100 health so rounding a small band (level 13 is 0.0366 now) can't swamp the ratio */
await t('level 13 splitter has 75% of its health', async()=>{
  const a=mk(13,'chunk').e.maxhp; const keep=R.LVMOB[13]; delete R.LVMOB[13]; const b=mk(13,'chunk').e.maxhp; R.LVMOB[13]=keep;
  const r=a/b; assert(r>0.72&&r<0.78,'ratio '+r);
});
await t('only the splitter on level 13 changes', async()=>{
  const a=mk(13,'dart').e.maxhp; const keep=R.LVMOB[13]; delete R.LVMOB[13]; const b=mk(13,'dart').e.maxhp; R.LVMOB[13]=keep; assert.equal(a,b);
  const c=mk(14,'chunk').e.maxhp; delete R.LVMOB[13]; const d=mk(14,'chunk').e.maxhp; R.LVMOB[13]=keep; assert.equal(c,d);
});
await t('elite level 13 is untouched', async()=>{
  R.startLevel(13,'belt',true); R.G.enemies.length=0; const a=R.spawn('chunk',200,100).maxhp; const keep=R.LVMOB[13]; delete R.LVMOB[13];
  R.startLevel(13,'belt',true); R.G.enemies.length=0; const b=R.spawn('chunk',200,100).maxhp; R.LVMOB[13]=keep; assert.equal(a,b);
});
await t('twist levels carry no extra health (build 254; was trimmed on 11, 12, 13 and 18 in 248)', async()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(R.MUTX.lvHp)),{7:0.7});
  const G=play(w,13); assert(Math.abs(G.mutHp-R.MUTX.armHp)<1e-9,'mutHp '+G.mutHp);
});
await t('in-run ad box has a fixed size', async()=>{
  const css=w.document.querySelector('style').textContent;
  assert(/#playad\{[^}]*height:66px; overflow:hidden/.test(css),'playad height'); assert(/#playad \.adb\{height:50px; overflow:hidden/.test(css),'adb height');
});
await t('leaving the page mid-run pauses it', async()=>{
  const G=play(w,13); Object.defineProperty(w.document,'hidden',{configurable:true,get:()=>true}); w.document.dispatchEvent(new w.Event('visibilitychange'));
  assert.notEqual(G.state,'playing','state '+G.state); Object.defineProperty(w.document,'hidden',{configurable:true,get:()=>false});
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
