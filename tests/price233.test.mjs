/* Build 233: each upgrade level is priced at the crystal income of the game level where that much power is needed (Keith, Dec 19 2026).
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/price233.test.mjs */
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
await t('prices follow each upgrade level, not progress or other purchases', async () => {
  const w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 18, sel: 18 } } }) }), R = w.__rr, P = R.P;
  for (const id of ['dmg', 'ldps', 'mortdmg', 'rchg']) { const u = U(R, id); let prev = 0; for (let lv = 0; lv < u.max; lv++) { const c = R.upCost(u, lv); assert(c >= prev, id + ' never gets cheaper ' + lv); prev = c; } }
  const a = R.upCost(U(R, 'ldps'), 5); P.prog.belt.best = 24; assert.strictEqual(R.upCost(U(R, 'ldps'), 5), a, 'clearing levels does not move prices');
  P.lv.dmg = 20; assert.strictEqual(R.upCost(U(R, 'ldps'), 5), a, 'turret buys do not move laser prices');
  assert.strictEqual(R.upNeedLv(U(R, 'dmg'), 0), 1); assert.strictEqual(R.upNeedLv(U(R, 'dmg'), 24), 25); assert.strictEqual(R.upNeedLv(U(R, 'ldps'), 0), 4); assert.strictEqual(R.upNeedLv(U(R, 'ldps'), 24), 25);
  P.prog.belt.best = 18; const rows = [];
  for (const [id, lvs] of [['dmg', [0, 6, 12, 18, 24]], ['rate', [0, 3, 6, 9, 11]], ['ldps', [0, 6, 12, 18, 24]], ['lret', [0, 2, 4, 7]], ['mortdmg', [0, 12, 24]]]) {
    const u = U(R, id); rows.push(u.name + ' (' + u.tab + ', max ' + u.max + '): ' + lvs.map(lv => 'lv' + (lv + 1) + '@L' + R.upNeedLv(u, lv) + ' ' + R.upCostOld(u, lv, 19) + '->' + R.upCost(u, lv)).join(', '));
  }
  console.log('INFO\n' + rows.join('\n'));
});
process.exit(0);
