/* Build 270: account controls live in Settings (the gear): signed-in email, Sign out, Delete account, Privacy Policy, Reset progress.
   The Arsenal no longer shows them. Needs jsdom (npm i jsdom). Run: node tests/settings270.test.mjs */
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
const gear=()=>{ R.toArmory(); R.renderArmory(); const g=d.getElementById('gearBtn'); g.click(); if(!d.getElementById('orb')) g.click(); return d.getElementById('orb'); };
let acts=[]; w.RRcloud={enabled:true,user:{email:'tester@example.com'},status:'',action:a=>acts.push(a)};
await t('Settings shows the account: email, Sign out, Delete account, Privacy Policy',()=>{ const o=gear(); assert(/Settings/.test(o.querySelector('h2').textContent));
  assert(/tester@example\.com/.test(o.textContent)); assert(o.querySelector('[data-acct="out"]')&&o.querySelector('[data-acct="del"]')); assert(/Privacy Policy/.test(o.innerHTML));
  for(const x of ['Sound','Display','Help','Account']) assert([...o.querySelectorAll('.osec')].some(e=>e.textContent===x),x); });
await t('Sign out from Settings calls the cloud and closes Settings',()=>{ const o=gear(); o.querySelector('[data-acct="out"]').click(); assert.deepEqual(acts,['out']); assert(!d.getElementById('orb')); });
await t('Reset progress asks first, then erases',()=>{ R.P.gems=77; let o=gear(); const r=o.querySelector('[data-act="reset"]'); assert(r,'Reset progress in Settings'); r.click();
  o=d.getElementById('orb'); assert(o.querySelector('[data-act="reset2"]')&&o.querySelector('[data-act="cancel"]')); o.querySelector('[data-act="cancel"]').click(); assert(d.getElementById('orb').querySelector('[data-act="reset"]'));
  d.getElementById('orb').querySelector('[data-act="reset"]').click(); d.getElementById('orb').querySelector('[data-act="reset2"]').click(); assert.equal(R.P.gems||0,0,'progress erased'); });
await t('Arsenal no longer shows account or reset controls',()=>{ R.toArmory(); R.UI.nav='arsenal'; R.renderArmory(); const c=d.getElementById('content'); assert(!c.querySelector('[data-acct]')&&!c.querySelector('[data-act="reset"]')&&!/Signed in as/.test(c.textContent)); });
await t('Replay tutorials still works from Settings',()=>{ const o=gear(); assert(o.querySelector('[data-tut]')); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
