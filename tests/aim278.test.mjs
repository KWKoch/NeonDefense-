/* Build 278 (Keith, Dec 24 2026): the aiming tutorial shows the turret SLIDING to the press, as in a run ("turret shouldn't turn, the turret should slide").
   Phones label both ways (drag, or tap a spot); a mouse is shown clicking a spot. Needs jsdom (npm i jsdom). Run: node tests/aim278.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
function recCtx(){ const calls=[], st={}; const api={ translate(x,y){ calls.push(['T',x,y]); }, rotate(a){ calls.push(['R',a]); }, fillText(t){ calls.push(['X',t]); },
    measureText(){ return {width:10}; }, createLinearGradient(){ return {addColorStop:noop}; }, createRadialGradient(){ return {addColorStop:noop}; }, getImageData(){ return {data:new Uint8ClampedArray(4)}; } };
  return { calls, ctx:new Proxy(api,{get:(t,k)=>k in t?t[k]:(k in st?st[k]:noop),set:(t,k,v)=>{ st[k]=v; return true; }}) }; }
async function boot(coarse){
  const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>recCtx().ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=q=>({matches:coarse&&/pointer:\s*coarse/.test(q),addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
  await new Promise(r=>setTimeout(r,200)); assert(dom.window.__rr,'game loaded: '+errs.join(' | ')); return dom.window;
}
/* where the demo puts the turret: dTurret translates to (x, 127) before drawing it */
const frame=(R,t)=>{ const r=recCtx(); R.DEMO.steer(r.ctx,t); const tr=r.calls.find(c=>c[0]==='T'&&c[2]===127); return { x:tr&&tr[1], labels:r.calls.filter(c=>c[0]==='X').map(c=>c[1]), rot:r.calls.filter(c=>c[0]==='R') }; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const ph=await boot(true), web=await boot(false);
await t('phone: the tip names both ways to aim, and the field hint matches',()=>{ assert.equal(ph.__rr.AIM.touch,true); assert(/Drag, or tap a spot/.test(ph.__rr.aimTip())); });
await t('web: a mouse is told to move it (build 298)',()=>{ assert.equal(web.__rr.AIM.touch,false); assert(/^Move the mouse to slide/.test(web.__rr.aimTip())); });
await t('the turret slides: it moves sideways over the loop and stays on the ground line',()=>{
  for(const w of [ph,web]){ const xs=[]; for(let k=0;k<40;k++){ const f=frame(w.__rr,k*0.2); assert(typeof f.x==='number','turret drawn at '+k); xs.push(f.x); }
    assert(Math.max(...xs)-Math.min(...xs)>120,'slides across the field: '+Math.min(...xs)+'..'+Math.max(...xs)); } });
await t('the turret never turns (no aiming angle)',()=>{ for(const w of [ph,web]) for(let k=0;k<20;k++){ const r=recCtx(); w.__rr.DEMO.steer(r.ctx,k*0.4);
  const i=r.calls.findIndex(c=>c[0]==='T'&&c[2]===127); const after=r.calls.slice(i+1,i+8).filter(c=>c[0]==='R'&&Math.abs(c[1])>1e-6); assert.equal(after.length,0,'turret rotated at t='+k*0.4); } });
await t('phone shows DRAG then TAP; web shows MOVE (build 298)',()=>{ const a=frame(ph.__rr,1).labels, b=frame(ph.__rr,6).labels, c=frame(web.__rr,1).labels;
  assert(a.includes('DRAG')&&a.includes('or TAP'),a.join()); assert(b.includes('TAP')&&b.includes('or DRAG'),b.join()); assert(c.includes('MOVE')&&!c.includes('DRAG')&&!c.includes('CLICK'),c.join()); });
await t('a tap: the turret glides to the tapped spot and holds there',()=>{ const R=ph.__rr; assert(Math.abs(frame(R,4.1+1.4).x-70)<1,'holds at the first tap'); assert(Math.abs(frame(R,4.1+2.7).x-230)<1,'holds at the second tap'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
