/* Build 304 (Keith, Dec 25 2026: "Also take a look at turret skin designs. The lines are beyond basic and distract from the theme. If you can't give
   better art, then use minimalist hints at the themes"): every turret skin has its own clean painter with a few theme hints, in both art looks, and
   skins stay drawing only. Needs jsdom (npm i jsdom). Run: node tests/skins304.test.mjs */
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
const w=dom.window, R=w.__rr; assert(R,'game loaded: '+errs.join(' | '));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const hex=h=>{ const v=parseInt(h.slice(1),16); return ((v>>16)&255)+','+((v>>8)&255)+','+(v&255); };
const g=new Proxy({},{get:(t,k)=>k==='stroke'?()=>{strokes++;}:k==='fill'?()=>{fills++;}:/create(Linear|Radial)Gradient/.test(k)?()=>({addColorStop:noop}):noop,set:()=>true});
const skins=R.SKT.filter(s=>s.look);
await t('every turret skin has its own new painter',()=>{ for(const s of skins) assert(R.skpOf(s.id),'painter for '+s.name); });
await t('every skin paints in classic and Vector art, at 1, 2 and 3 barrels',()=>{ for(const on of [false,true]){ R.vecSet(on,true); for(const s of skins) for(const nb of [1,2,3]){ const s0=strokes, f0=fills;
  R.paintTurret(g,{id:'sk_'+s.id,rgb:hex(s.color),look:s.look,r:s.r||0,t:1.7,hot:.5,recoil:.5,over:0,n:nb,sh:1,flash:0,a1:false,a2:false,c1:0}); assert(strokes>s0&&fills>f0,s.name+' drew'); } } R.vecSet(false,true); });
await t('skins are drawing only: no skin changes fire rate, damage or hit size',()=>{ for(const s of R.SKT) for(const k of ['dmg','rate','hit','r2','size','spd']) assert(!(k in s),s.name+' has '+k); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
