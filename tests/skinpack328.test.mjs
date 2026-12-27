/* Build 328 (Keith, Dec 27 2026: "Send a one time reward pack to players (me) with all the skins"): a free pack in Shop > Daily (and on the Battle screen)
   that unlocks every turret and round skin once per account. Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/skinpack328.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const w=await boot({}); const R=w.__rr;
await t('a brand-new player is not shown the pack until a first level is cleared', async()=>{
  assert(!R.skinPackReady(),'hidden before any clear'); assert.equal(R.skinPackHtml(),'');
  R.P.prog=R.P.prog||{}; R.P.prog[1]=Object.assign(R.P.prog[1]||{},{best:1});
});
await t('the pack is offered once and unlocks every turret and round skin, season and event ones included', async()=>{
  assert(R.skinPackReady(),'offered'); assert(/Skin pack/.test(R.skinPackHtml()));
  const all=R.allSkins(); assert(all.length>=25,'all skins listed: '+all.length); assert(all.some(([k,x])=>x.ss)&&all.some(([k,x])=>x.sw),'season and event skins too');
  assert(all.some(([k,x])=>!R.skinOwned(k,x.id)),'some locked before');
  assert(R.claimSkinPack()); for(const [k,x] of all) assert(R.skinOwned(k,x.id),'owns '+k+':'+x.id);
  assert(!R.skinPackReady(),'gone after'); assert.equal(R.skinPackHtml(),''); assert(!R.claimSkinPack(),'cannot claim twice'); assert(R.P.rdm.allsk1);
});
await t('the claim survives a reload of the save', async()=>{
  R.save(); const raw=w.localStorage.getItem('rave-rampart-v5')||Object.keys(w.localStorage).map(k=>w.localStorage.getItem(k)).find(v=>v&&v.indexOf('allsk1')>=0); assert(raw&&raw.indexOf('allsk1')>=0,'saved');
  const w2=await boot({'rave-rampart-v5':raw}); const R2=w2.__rr; assert(!R2.skinPackReady(),'not offered again'); for(const [k,x] of R2.allSkins()) assert(R2.skinOwned(k,x.id));
});
await t('build 333: tapping the Claim button itself claims the pack (it did nothing on 328-332)', async()=>{
  const w3=await boot({}); const R3=w3.__rr; R3.P.prog=R3.P.prog||{}; R3.P.prog.belt=Object.assign(R3.P.prog.belt||{},{best:3});
  assert(R3.skinPackReady(),'offered'); const a=w3.document.getElementById('armory'); a.hidden=false;
  const box=w3.document.createElement('div'); box.innerHTML=R3.skinPackHtml(); a.appendChild(box);
  const b=a.querySelector('[data-skpack]'); assert(b,'button there'); b.dispatchEvent(new w3.MouseEvent('click',{bubbles:true}));
  assert(R3.P.rdm&&R3.P.rdm.allsk1,'claimed by the tap'); for(const [k,x] of R3.allSkins()) assert(R3.skinOwned(k,x.id),'owns '+k+':'+x.id);
  assert.deepStrictEqual(errs,[]);
});
await t('build 333: a synced copy that lost the skins gets them back from the claim in the save vault', async()=>{
  const w4=await boot({}); const R4=w4.__rr; R4.P.prog=R4.P.prog||{}; R4.P.prog.belt=Object.assign(R4.P.prog.belt||{},{best:3}); assert(R4.claimSkinPack()); R4.save();
  const k=Object.keys(w4.localStorage).find(q=>(w4.localStorage.getItem(q)||'').indexOf('allsk1')>=0); const o=JSON.parse(w4.localStorage.getItem(k));
  o.skin={t:'std',r:'std',own:{t:{},r:{}}}; delete o.rdm;   /* the copy lost both the skins and the claim mark; only the vault remembers */
  const w5=await boot({[k]:JSON.stringify(o)}); const R5=w5.__rr; assert(R5.P.rdm&&R5.P.rdm.allsk1,'claim restored from the vault'); assert(!R5.skinPackReady(),'not offered again');
  for(const [q,x] of R5.allSkins()) assert(R5.skinOwned(q,x.id),'owns again '+q+':'+x.id);
});
console.log('All '+n+' passed'); process.exit(0);
