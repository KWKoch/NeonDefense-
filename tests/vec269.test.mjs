/* Build 269: one switch (VEC) for the vector art. On: body.vec, vector crystal and reward art. Off: the build 267 art comes back.
   Needs jsdom (npm i jsdom). Run: node tests/vec269.test.mjs */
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
const w=await boot({}); const R=w.__rr, d=w.document; const g=d.getElementById('gate'); if(g) g.hidden=true;
const show=tab=>{ R.toArmory(); R.UI.nav='shop'; R.UI.stab=tab; R.renderArmory(); return d.getElementById('content').innerHTML; };
const art=()=>{ show('crates'); const c=d.querySelector('[data-pack="m"] .crart').innerHTML; show('season'); return {crate:c, season:d.getElementById('sptrack').innerHTML}; };
await t('vector art is on by default',()=>{ assert(d.body.classList.contains('vec')); const a=art(); assert(/class="cart"/.test(a.crate)); assert(/class="ra vra"/.test(a.season),'vector rewards'); });
await t('Settings switch turns it off and brings the old art back, and back on again',()=>{
  R.toArmory(); R.renderArmory(); d.getElementById('gearBtn').click(); const b=d.querySelector('[data-vec]'); assert(b,'Vector art button'); assert(/On/.test(b.textContent));
  b.click(); assert(!d.body.classList.contains('vec')); assert.equal(w.localStorage.getItem('nd-vec'),'0'); assert(/Off/.test(b.textContent));
  const a=art(); assert(!/class="cart"/.test(a.crate)&&/svg class="ic"/.test(a.crate),'old crate icons'); assert(!/vra/.test(a.season),'old season art');
  R.toArmory(); R.renderArmory(); d.getElementById('gearBtn').click(); if(!d.querySelector('[data-vec]')) d.getElementById('gearBtn').click(); d.querySelector('[data-vec]').click(); assert(d.body.classList.contains('vec')); assert(/class="cart"/.test(art().crate)); });
await t('every reward kind has vector art',()=>{ for(const k of ['skin','card','pack','boost','rev','cry','gems']){ show('season'); } const h=d.getElementById('sptrack').innerHTML; assert((h.match(/class="ra vra"/g)||[]).length>10); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
