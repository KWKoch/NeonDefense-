/* Build 271: every menu fits one screen. Arsenal on one screen with skins moved to the Shop; long lists are tile grids with a sheet.
   Needs jsdom (npm i jsdom). Run: node tests/fit271.test.mjs */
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
await t('Arsenal: one row of weapons, no Skins tab, fitted screen',()=>{ R.toArmory(); R.UI.nav='arsenal'; R.renderArmory(); const c=d.getElementById('content');
  assert(c.classList.contains('fit')); assert(c.querySelector('.ars .wpns')); assert(!c.querySelector('[data-tab="skins"]')); assert(c.querySelector('.ars .tree svg')); assert(!/The turret is always with you/.test(c.textContent)); });
await t('Shop has a Skins tab with a tile per skin; a tile opens Buy/Equip; buying still works',()=>{ R.P.gems=500*R.GEMX; show('skins'); assert.equal(d.querySelectorAll('.sktile2').length,R.SKT.concat(R.SKR).filter(x=>!(x.ss>R.seasonNo())&&(!x.sw||x.sw===R.seasonNo())).length);   /* build 284: a seasonal shop or endless skin shows only in its season */   /* build 279: a season's pass skins show once it has started */
  d.querySelector('[data-gs="s:t:ember"]').click(); const b=d.querySelector('.gsheet [data-skin="buy:t:ember"]'); assert(b,'Buy in the sheet'); b.click(); assert.equal(R.P.skin.t,'ember'); assert.equal(R.P.gems,500*R.GEMX-120*R.GEMX);   /* build 301: gem prices x GEMX */
  d.querySelector('.gsx').click(); assert(!d.querySelector('.gsheet')); });
await t('Bestiary is a tile grid; a tile opens the mob card',()=>{ R.toArmory(); R.UI.nav='codex'; R.UI.cx='mobs'; R.UI.gs=''; R.renderArmory(); assert(d.querySelectorAll('.ggrid [data-gs^="m:"]').length>=15);
  d.querySelector('[data-gs="m:rock"]').click(); assert(d.querySelector('.gsheet .card')); d.querySelector('[data-gs="m:rock"]').click(); assert(!d.querySelector('.gsheet'),'tap again closes'); });
await t('Record has Overview and By mob',()=>{ R.UI.cx='record'; R.UI.rv='sum'; R.renderArmory(); assert(d.querySelector('[data-rv="mob"]')&&d.querySelector('.rgrid')); d.querySelector('[data-rv="mob"]').click(); assert(!d.querySelector('.rgrid')); R.UI.rv='sum'; });
await t('Shop cards are tiles; a tile opens Unlock',()=>{ R.P.gems=500; show('cards'); const tl=d.querySelector('[data-gs^="c:"]'); tl.click(); assert(d.querySelector('.gsheet [data-cu]')); R.UI.gs=''; });
await t('Battle screen is fitted',()=>{ R.toArmory(); R.UI.nav='battle'; R.renderArmory(); assert(d.getElementById('content').classList.contains('fit')); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
