/* Build 322 (Keith, Dec 26 2026: "Cost of low step upgrades needs to match the commiserate steps cost in other lines so pierce level two needs to be in the
   fourities or fifties? Third step should be hundred or multi hundred?", then "Build option 2"): a short line (8 steps or fewer) prices each step at the
   same share of the way through its weapon's damage line. Loads the real game page in jsdom. Needs jsdom (npm i jsdom). Run: node tests/prices322.test.mjs */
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
const w=await boot({}); const R=w.__rr; const U=id=>R.UPS.find(u=>u.id===id), line=(id,k)=>{ const u=U(id), c=[]; for(let l=0;l<(k||u.max0||u.max);l++) c.push(R.upCost(u,l)); return c; };
await t('Pierce and Extra Barrels cost what the turret damage line costs at the same share of the way', async()=>{
  /* build 353 (Keith, Dec 28 2026: "Raise the turret upgrade costs"): every turret line costs 1.5x (TURRET_PRICE); was [37,89,234,569] and [89,569] */
  assert.deepEqual(line('pierce'),[55,134,350,854]); assert.deepEqual(line('barrels'),[134,854]);
  const d=line('dmg'); assert.equal(line('pierce')[1],d[Math.round(d.length/2)-1],'step 2 of 4 = halfway up the damage line');
});
await t('every short base defense line follows its own damage line; the long lines and the base shield keep their own prices', async()=>{
  assert.deepEqual(line('mortmax'),[50,123,321]); assert.deepEqual(line('mrad'),[28,44,78,123,193,304]); assert.deepEqual(line('cfk'),[78,304]);
  for(const u of R.UPS){ const m=u.max0||u.max; if(u.ty==='pow'||m>8) continue; const pw=R.UPS.find(x=>x.tab===u.tab&&x.ty==='pow'); if(!pw) continue;
    const c=line(u.id), p=line(pw.id); assert.equal(c[m-1],p[(pw.max0||pw.max)-1],u.id+' tops out with its damage line'); for(let i=1;i<m;i++) assert(c[i]>c[i-1],u.id+' climbs'); }
  assert.deepEqual(line('armor',3),[15,20,27],'base shield unchanged'); assert.deepEqual(line('rate',3),[23,24,25],'long lines keep their curve (x1.5 on the turret since build 353)');
});
await t('past its base length (lines grow in later chapters) a short line keeps climbing with the damage line', async()=>{
  const u=U('pierce'); assert(R.upCost(u,4)>R.upCost(u,3)&&R.upCost(u,5)>R.upCost(u,4));
});
console.log('All '+n+' passed'); process.exit(0);
