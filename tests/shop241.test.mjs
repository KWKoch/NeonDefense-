/* Build 241: the Shop has one tab per category, and the season pass is a sideways track with a picture for every reward.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/shop241.test.mjs */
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
await t('every category has its own tab',()=>{ const h=show('daily'); for(const k of ['daily','season','cards','boosts','crates','gems']) assert(h.includes('data-stab="'+k+'"'),k); assert(/Daily bonus/.test(h))   /* build 360: the daily bonus replaced the chest */; assert(!/sptrack|data-pack=|data-cu=/.test(h),'daily shows only daily'); });
await t('each tab shows its own section',()=>{
  assert(/id="sptrack"/.test(show('season')));
  assert(/data-gs="c:/.test(show('cards'))&&!/sptrack/.test(show('cards')));   /* build 271: card tiles; the Unlock button sits in the tile's sheet */
  d.querySelector('[data-gs^="c:"]').click(); assert(d.querySelector('.gsheet [data-cu]'),'tile opens its card'); R.UI.gs='';
  assert(/data-pack=/.test(show('crates')));
  assert(/Boosts and rewards/.test(show('boosts')));
  assert(/Gem bundles/.test(show('gems')));
});
await t('tapping a tab switches to it',()=>{ show('daily'); d.querySelector('[data-stab="season"]').click(); assert.equal(R.UI.stab,'season'); assert(d.getElementById('sptrack')); });
await t('the season track has 30 tiers with art on every reward',()=>{ const s=R.ssCur(); s.pts=700; s.cf=0; s.cp=0; show('season'); const tr=d.getElementById('sptrack');
  assert.equal(tr.querySelectorAll('.spcol').length,30); assert.equal(tr.querySelectorAll('.sprw').length,60);
  for(const b of tr.querySelectorAll('.sprw')) assert(b.querySelector('svg.ra'),'art on '+b.dataset.tier);
  assert.equal(tr.querySelectorAll('.sprw.open').length,7,'7 free tiers open'); assert(tr.querySelector('.spcol.next .spn').textContent==='8');
  assert(/Nova skin/.test(tr.innerHTML)&&/Orbital Lance/.test(tr.innerHTML));
});
await t('claiming from the track still works',()=>{ show('season'); const b=d.querySelector('.sprw.open'); const t0=b.dataset.tier; b.click(); assert(d.querySelector('[data-tier="'+t0+'"]').classList.contains('got')); });
await t('the season tab shows a dot when a tier is ready',()=>{ const s=R.ssCur(); s.pts=700; s.cf=0; const h=show('daily'); assert(/data-stab="season"[^>]*>.*?<span class="sl">Pass<\/span><i class="dot"/.test(h)); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
