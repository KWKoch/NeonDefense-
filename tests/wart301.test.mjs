/* Build 302 (Keith, Dec 25 2026: "Also let's replace the icons for the weapons in the menu with actual artwork"): the Arsenal tabs, the loadout chips and
   the loadout screen show each weapon drawn the way the battle draws it, on small live canvases. Needs jsdom (npm i jsdom). Run: node tests/wart301.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], strokes=0, fills=0;
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  const ctx=new Proxy({},{get:(t,k)=>k==='stroke'?()=>{strokes++;}:k==='fill'?()=>{fills++;}:k==='measureText'?()=>({width:10}):/create(Linear|Radial)Gradient|createPattern/.test(k)?()=>({addColorStop:noop}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):noop,set:()=>true});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
await new Promise(r=>setTimeout(r,200));
const w=dom.window, R=w.__rr, d=w.document; assert(R,'game loaded: '+errs.join(' | '));
R.TOON.on=false;   /* build 351: these checks are for the vector and classic looks; the cartoon look (on by default) wins over both and has its own test, tests/toon351.test.mjs */
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const paint=cv=>{ const s0=strokes; R.wArtPaint(cv,1.2); assert(cv.isConnected,'painter fell back to the old icon for '+cv.dataset.wart); assert(strokes>s0,cv.dataset.wart+' drew nothing'); };
await t('every weapon has battle artwork that draws, the turret too',()=>{ for(const wp of ['turret','mortar','laser','cryo','rail','saw','chain','field','mine']){ const div=d.createElement('div'); div.innerHTML=R.wArt(wp,20); d.body.appendChild(div);
  const cv=div.querySelector('canvas.wart'); assert(cv,'art for '+wp); paint(cv); div.remove(); } });
await t('the Arsenal weapon tabs show the artwork, not the old icons',()=>{ R.UI.nav='arsenal'; R.renderArmory(); const tabs=[...d.querySelectorAll('.wpns .wpn[data-tab]')]; assert(tabs.length>=3,'tabs');
  for(const b of tabs){ if(b.dataset.tab==='command'||b.dataset.tab==='skins') continue; assert(b.querySelector('canvas.wart'),'artwork on the '+b.dataset.tab+' tab'); assert(!b.querySelector('svg.ic'),'no old icon on '+b.dataset.tab); } });
await t('both art looks draw: classic and Vector',()=>{ for(const on of [false,true]){ R.vecSet(on,true); const div=d.createElement('div'); div.innerHTML=R.wArt('turret',20)+R.wArt('mortar',20); d.body.appendChild(div); div.querySelectorAll('canvas').forEach(paint); div.remove(); } R.vecSet(false,true); });
await t('Vector art on draws outlines with no fills; classic draws the battle look with its fills',()=>{ const run=on=>{ R.vecSet(on,true); const div=d.createElement('div'); div.innerHTML=R.wArt('mortar',20)+R.wArt('laser',20); d.body.appendChild(div); const f0=fills; div.querySelectorAll('canvas').forEach(paint); div.remove(); return fills-f0; };
  assert(run(false)>0,'classic fills'); assert.equal(run(true),0,'vector draws no fills'); R.vecSet(false,true); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
