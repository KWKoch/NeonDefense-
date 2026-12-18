/* Build 229: the laser is an emitter with a focusing bell; its beam leaves the bell mouth. Art only (lasFrom unchanged).
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/laser229.test.mjs */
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
const w = await boot({'rave-rampart-v5': save({})}); const R = w.__rr; const G = play(w, 3);
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
G.tools.laser = true;
const p = R.defPos('laser');
// idle: no target, tip sits LAS_LEN above the pivot, swaying
G.las = null; const q0 = R.lasTip();
ok(Math.abs(Math.hypot(q0.x - p.x, q0.y - (p.y - R.LAS_PIV)) - R.LAS_LEN) < 1e-6, 'idle tip is on the bell mouth');
// firing at a mob to the right and up: tip swings toward it
const e = R.spawn('rock', p.x + 150, p.y - 300, { cr: 0 }); e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e7;
G.las = { e: e, t: 1, man: true }; const q1 = R.lasTip();
const ang = Math.atan2(q1.x - p.x, (p.y - R.LAS_PIV) - q1.y), want = Math.atan2(e.x - p.x, (p.y - R.LAS_PIV) - e.y);
ok(Math.abs(ang - want) < 1e-6, 'firing tip points along the line to the target');
// the gameplay origin is unchanged (art only)
const src = w.document.documentElement.innerHTML;
ok(/function lasFrom\(\)\{ const p=defPos\('laser'\); return \{x:p\.x,y:p\.y-44\}; \}/.test(src), 'lasFrom (aim and range) unchanged');
// drawing in every state throws nothing
let err = '';
for (const st of ['fire', 'ready', 'charge']) { try { if (st === 'fire') G.las = { e: e, t: 2, man: true }; else { G.las = null; G.lasT = st === 'ready' ? 0 : 0.5; } for (let i = 0; i < 5; i++) R.update(1 / 60); } catch (x) { err += st + ': ' + x.message + ' '; } }
ok(!err, 'laser draws while firing, ready and charging ' + err);
console.log(fail ? fail + ' failed' : 'all laser art checks passed'); process.exit(fail ? 1 : 0);
