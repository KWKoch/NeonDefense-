/* Build 252: a test interstitial after every fifth win (build 276: before the win screen, not when leaving it); never after a loss, never for season pass holders.
   Loads the real game page in jsdom (no cloud) with the real ads.js. Needs jsdom (npm i jsdom). Run: node tests/inter252.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','<script>'+fs.readFileSync(REPO+"/ads.js","utf8")+'</script>');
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
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:5}}})}); const R=w.__rr, d=w.document;
const realNow=w.Date.now.bind(w.Date); let off=0; w.Date.now=()=>realNow()+off;
const winOnce=()=>{ const G=play(w,5); R.win(); assert.equal(G.state,'won'); return G; };
const leave=o=>{ const b=d.querySelector('[data-o="'+o+'"]'); assert(b,'button '+o); b.click(); };
await t('no ad for the first four wins', async()=>{ R.P.adw=0; for(let i=0;i<4;i++){ winOnce(); leave('armory'); assert(!d.getElementById('simrw'),'win '+(i+1)); assert.equal(R.G.state,'armory'); } });
await t('a loss does not count', async()=>{ const G=play(w,5); G.hp=0; R.gameOver(); assert.equal(G.state,'over'); assert.equal(R.P.adw,4); });
await t('build 323: the fifth win shows a victory card first; Continue plays the full-screen ad; the results (with the rewarded Double) open after it closes', async()=>{
  winOnce(); assert(!d.getElementById('simrw'),'no ad on the last shot'); const ov0=d.getElementById('overlay'); assert(!ov0.hidden&&/clear/i.test(ov0.textContent),'victory card first');
  assert(!d.querySelector('#overlay .dbl'),'no rewarded button on the victory card'); leave('vcont'); const el=d.getElementById('simrw'); assert(el&&el.classList.contains('inter'),'ad shown at the win'); assert(/Test ad/.test(el.textContent));
  const ov=d.getElementById('overlay'); assert(ov.hidden||!d.querySelector('#overlay .dbl'),'results wait for the ad'); assert.equal(R.G.state,'won');
  const x=el.querySelector('.rw-x'); assert(x.hidden,'no close at first'); off+=6000; await sleep(300); assert(!x.hidden,'close after 5 s'); x.click();
  assert(!d.getElementById('simrw')); assert(!ov.hidden,'results open after the ad'); assert(d.querySelector('#overlay .dbl'),'the rewarded bonus button is on the results');
  leave('next'); assert(!d.getElementById('simrw'),'no ad when leaving the results'); assert.equal(R.G.state,'playing','next level started'); assert.equal(R.G.n,6);
});
await t('build 276: leaving any win screen never shows a full-screen ad', async()=>{ R.P.adw=4; winOnce(); leave('vcont'); const el=d.getElementById('simrw'); off+=6000; await sleep(300); el.querySelector('.rw-x').click(); leave('armory'); assert(!d.getElementById('simrw')); R.P.adw=5; });
await t('the sixth win shows none', async()=>{ winOnce(); leave('armory'); assert(!d.getElementById('simrw')); });
await t('VIP holders never see one (build 365: ad-free moved from the season pass to VIP)', async()=>{ R.P.vip=Date.now()+86400000; R.P.adw=4; winOnce(); leave('armory'); assert(!d.getElementById('simrw')); assert.equal(R.P.adw,4,'not counted'); R.P.vip=0; });
assert.deepEqual(errs,[]); await t('build 323: the last kill plays a victory moment on the field before the win (longer on a boss level)', async()=>{
  R.P.adw=0; for(const [lv,boss] of [[6,false],[10,true]]){ const G=play(w,lv); G.wave=G.NW; G.events=[]; G.nextT=null; R.update(1/30); assert.equal(G.state,'playing','held on the field'); assert(G.vic>0,'victory moment');
    const t0=G.vic; assert(boss?t0>=2.5:t0<2.5); for(let i=0;i<Math.ceil(t0*30)+3&&G.state==='playing';i++) R.update(1/30); assert.equal(G.state,'won','then the win'); leave('armory'); }
});
console.log('All '+n+' passed'); process.exit(0);
