/* Build 232: menu upgrade prices follow each base defense's own progress since it was bought (Keith: "By weapon progress").
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/wprice232.test.mjs */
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
const U = (R, id) => R.UPS.find(u => u.id === id);
await t('base defense prices follow levels cleared since the weapon was bought; turret follows overall progress', async () => {
  const w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 18, sel: 18 } } }) }), R = w.__rr, P = R.P; P.ce = { pow: 1e6, tmp: 1e6, rch: 1e6, cap: 1e6, frt: 0 };
  const st = R.upStage(); assert.strictEqual(st, 19);
  const old = id => R.upCost(U(R, id), 0, st);
  const turret0 = R.upCost(U(R, 'dmg'), 0); assert.strictEqual(turret0, old('dmg'), 'turret unchanged');
  const lasBefore = R.upCost(U(R, 'ldps'), 0); assert.strictEqual(R.wStage('laser'), 1, 'unbought laser sits at stage 1');
  assert(R.buyWeapon('laser'), 'bought laser'); assert.strictEqual(P.wst.laser, 19, 'stamped at purchase');
  const lasNow = R.upCost(U(R, 'ldps'), 0); assert.strictEqual(lasNow, R.upCost(U(R, 'ldps'), 0, 1), 'laser priced at stage 1 right after buying');
  P.prog.belt.best = 23; assert.strictEqual(R.wStage('laser'), 6, '5 new levels cleared later'); assert.strictEqual(R.upCost(U(R, 'ldps'), 0), R.upCost(U(R, 'ldps'), 0, 6));
  P.lv.dmg = 12; assert.strictEqual(R.upCost(U(R, 'ldps'), 0), R.upCost(U(R, 'ldps'), 0, 6), 'turret buys never move laser prices');
  console.log('INFO stage19 turret Hard Hitter lv0', turret0, '| laser Focus Lens lv0 old', old('ldps'), 'new at purchase', lasNow, 'new 5 levels later', R.upCost(U(R, 'ldps'), 0, 6), 'old 5 levels later', R.upCost(U(R, 'ldps'), 0, 24), '| lv10 old', R.upCost(U(R, 'ldps'), 10, 19), 'new', R.upCost(U(R, 'ldps'), 10, 1));
  delete P.wst; P.prog.belt.best = 23; assert.strictEqual(R.wStage('laser'), 1, 'a weapon owned before 232 starts its clock now'); assert.strictEqual(P.wst.laser, 24);
});
process.exit(0);
