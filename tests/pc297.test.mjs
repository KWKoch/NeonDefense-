/* Build 297 (Keith, Dec 25 2026): "on pc the click to start the level seems to run from the click. Also we need to determine if browser is being played on a pc,
   and if so give mouse control tutorial". The pointer the player actually uses decides the tips (mouse: Click, touch: Tap), and the field ignores presses
   for a quarter second after play starts or resumes. Needs jsdom (npm i jsdom). Run: node tests/pc297.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
async function boot(coarse){
  const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):/create(Linear|Radial)Gradient|createPattern/.test(k)?()=>({addColorStop:noop}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):noop,set:()=>true});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=q=>({matches:coarse&&/pointer:\s*coarse/.test(q),addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
  await new Promise(r=>setTimeout(r,200)); assert(dom.window.__rr,'game loaded: '+errs.join(' | ')); return dom.window;
}
const press=(w,el,type)=>{ const e=new w.Event('pointerdown',{bubbles:true}); Object.defineProperty(e,'pointerType',{value:type}); el.dispatchEvent(e); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot(true), R=w.__rr, d=w.document;
await t('before any press a phone gets touch tips',()=>{ assert.equal(R.AIM.touch,true); assert.equal(R.tapWord('Tap Battle to start.'),'Tap Battle to start.'); });
await t('a mouse press switches to mouse tips: Tap reads Click, and the aiming tip says click',()=>{ press(w,d.body,'mouse'); assert.equal(R.AIM.touch,false);
  assert.equal(R.tapWord('Tap Battle to start.'),'Click Battle to start.'); assert.equal(R.tapWord('Tap it when it glows.'),'Click it when it glows.'); assert(/^Move the mouse/.test(R.aimTip())); });
await t('a touch press switches back',()=>{ press(w,d.body,'touch'); assert.equal(R.AIM.touch,true); assert(/Drag, or tap/.test(R.aimTip())); });
await t('a PC with a fine pointer gets mouse tips before any press',async()=>{ const w2=await boot(false); assert.equal(w2.__rr.AIM.touch,false); });
await t('the field ignores presses for a quarter second after play starts',async()=>{ R.startLevel(1,'belt',false); const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  await sleep(60); const now=w.performance.now(); assert(R.inHold>now,'hold set when play starts'); assert(R.inHold-now<=260,'only a quarter second'); await sleep(300); assert(R.inHold<w.performance.now(),'hold over'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
