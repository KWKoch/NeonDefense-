/* Build 249: simulated ads with real-ad timing on the testing build (ads.js ADS_SIMULATED): rotating test banners in the run and the menus, and a test rewarded ad
   (15 s, close after 5 s, closing early gives no reward). Off anywhere but the testing hosts.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/simads249.test.mjs */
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
const ivs=[];
const w=await boot({'neon-defense-v1':save({prog:{belt:{best:21,sel:5}}})}); const R=w.__rr, d=w.document;
const si=w.setInterval; w.setInterval=(f,ms)=>{ ivs.push(ms); return si(f,ms); };
await t('test ads are on for the testing build', async()=>{ assert.equal(w.Ads.sim,true); assert.equal(w.Ads.name,'sim'); assert.equal(w.Ads.SIM_BANNER_S,60); assert.equal(w.Ads.SIM_REWARD_S,15); assert.equal(w.Ads.SIM_SKIP_S,5); });
const realNow0=w.Date.now.bind(w.Date); let off0=0; w.Date.now=()=>realNow0()+off0;
await t('the in-run box shows a test ad that stays up at least 60 s (build 252)', async()=>{
  ivs.length=0; play(w,5); const pa=d.getElementById('playad'); assert(!pa.hidden,'shown'); const ad=pa.querySelector('.simad'); assert(ad,'creative'); assert(/Test ad/.test(ad.textContent));
  assert(ivs.includes(1000),'60 s clock checked every second '+ivs.join(','));
  const name=ad.querySelector('b').textContent; off0+=30000; play(w,6); assert.equal(pa.querySelector('.simad b').textContent,name,'same ad at the next level when it has had under 60 s');
  off0+=31000; play(w,7); assert.notEqual(pa.querySelector('.simad b').textContent,name,'a new ad once it has had 60 s');
  const n2=pa.querySelector('.simad b').textContent; off0+=57000; await sleep(1200); assert.equal(pa.querySelector('.simad b').textContent,n2,'no swap before 60 s');
  off0+=4000; await sleep(1200); assert.notEqual(pa.querySelector('.simad b').textContent,n2,'swaps on its own after 60 s');
});
await t('the menu banner keeps its ad through tab changes until it has had 60 s', async()=>{
  play(w,5); R.toArmory(); R.UI.nav='arsenal'; R.renderArmory(); const box=()=>d.querySelector('#adban .adb'); assert(box(),'menu ad'); const name=box().querySelector('.simad b').textContent;
  off0+=20000; R.UI.nav='shop'; R.renderArmory(); assert.equal(box().querySelector('.simad b').textContent,name,'same ad after a quick tab change');
  off0+=41000; await sleep(1200); assert.notEqual(box().querySelector('.simad b').textContent,name,'new ad after 60 s');
});
w.Date.now=realNow0;
await t('tapping a test banner pauses the run', async()=>{ const G=play(w,5); d.querySelector('#playad .simad').click(); assert.equal(G.state,'paused'); });
await t('VIP holders see no banner (build 365: was the season pass)', async()=>{ R.P.vip=Date.now()+86400000; play(w,5); assert(d.getElementById('playad').hidden); R.P.vip=0; });
const realNow=w.Date.now.bind(w.Date); let off=0; w.Date.now=()=>realNow()+off;
const lose=()=>{ const G=play(w,5); G.hp=0; R.gameOver(); G.revived=false; return G; };
await t('closing the test rewarded ad early gives no revive', async()=>{
  const G=lose(); assert.equal(G.state,'over'); d.querySelector('[data-o="revive"]').click(); await sleep(1500);
  const el=d.getElementById('simrw'); assert(el,'ad shown'); assert(w.Ads.busy); const x=el.querySelector('.rw-x'); assert(x.hidden,'no close at first');
  off+=6000; await sleep(300); assert(!x.hidden,'close after 5 s'); x.click(); el.querySelector('.rw-ask .no').click();
  assert(!d.getElementById('simrw')); assert.equal(G.state,'over','no revive'); assert(!w.Ads.busy);
});
await t('watching the whole test rewarded ad revives', async()=>{
  const G=R.G; d.querySelector('[data-o="revive"]').click(); await sleep(1500); const el=d.getElementById('simrw'); assert(el);
  off+=16000; await sleep(300); assert(/Reward earned/.test(el.textContent)); el.querySelector('.rw-x').click(); assert.equal(G.state,'playing','revived');
});
w.Date.now=realNow;
await t('off anywhere but the testing hosts', async()=>{
  const o=new JSDOM('<!doctype html><body><script>'+fs.readFileSync(REPO+'/ads.js','utf8')+'</script>',{runScripts:'dangerously',url:'https://games.example.com/'});
  assert.notEqual(o.window.Ads.sim,true); assert.equal(o.window.Ads.name,'h5');
});
await t('store bundles refuse simulated ads', async()=>{ const b=fs.readFileSync(REPO+'/build.mjs','utf8'); assert(/ADS_SIMULATED\/\.test\(ads\)\) throw/.test(b)); assert(/must\(s,'<script src="ads\.js"><\/script>/.test(b),'store builds swap ads.js out'); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
