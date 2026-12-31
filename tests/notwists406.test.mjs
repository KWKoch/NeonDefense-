/* Build 406 (Keith, Dec 31 2026: "Remove ionized bunkered and hardened. They are the biggest issue. Our uniqueness will come from mob types, volume, and health pool"):
   the three damage twists are gone from normal and elite levels, and every other level keeps the twist it had in build 405.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/notwists406.test.mjs */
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
const w=await boot({}); const R=w.__rr;
const GONE=['ionized','hardened','bunkered'];
/* build 405's twists with the removed ones taken out (an elite level that also had Warp or Swift keeps that one) */
const EXP={"n": {"6": "swift", "7": "dense", "8": "dense", "11": "warp", "12": "warp", "13": "armored", "18": "armored", "21": "dense", "22": "swift", "34": "warp", "35": "swift", "37": "swift", "39": "dense", "45": "armored", "51": "warp", "53": "dense", "57": "warp", "58": "warp", "62": "dense", "68": "swift", "72": "swift", "73": "swift", "77": "swift", "79": "warp"}, "e": {"5": "warp", "6": "armored", "7": "dense", "8": "warp", "13": "dense", "15": "swift", "16": "swift", "17": "swift+warp", "18": "swift+warp", "19": "swift", "21": "warp+swift", "22": "swift", "23": "warp+swift", "24": "swift", "25": "swift+warp", "26": "swift", "27": "swift", "28": "warp", "29": "dense+warp", "31": "swift", "32": "dense+swift", "33": "warp+swift", "34": "warp", "35": "warp+swift", "36": "dense+swift", "37": "swift", "38": "armored+swift", "39": "warp", "41": "warp+swift", "42": "warp", "43": "warp", "44": "swift+warp", "45": "swift", "46": "swift+warp", "47": "swift+warp", "48": "warp", "49": "warp", "51": "dense+swift", "52": "swift+warp", "53": "armored+warp", "54": "warp", "55": "swift", "56": "dense+swift", "57": "warp", "58": "dense+warp", "59": "warp", "61": "warp+swift", "62": "warp", "63": "warp", "64": "swift+warp", "65": "warp", "66": "warp+swift", "67": "swift+warp", "68": "swift+warp", "69": "dense+swift", "71": "swift", "72": "swift+warp", "73": "warp+swift", "74": "swift", "75": "swift+warp", "76": "swift", "77": "dense+swift", "78": "warp", "79": "swift"}};
await t('no level, normal or elite, rolls Ionized, Hardened or Bunkered, and the others keep their twist',()=>{
  for(const e of [0,1]) for(let lv=1;lv<=80;lv++){ const p=R.profileFor(R.WORLDS[0],lv,!!e);
    const got=[p.mut,p.mut2].filter(Boolean); for(const g of got) assert(GONE.indexOf(g)<0,(e?'elite ':'level ')+lv+' has '+g);
    assert.equal(got.join('+'),EXP[e?'e':'n'][lv]||'',(e?'elite ':'level ')+lv+' twist changed'); }
});
await t('no twist cuts weapon damage: level 24 (was Ionized) mobs take full energy damage',()=>{
  assert.deepEqual(Object.keys(R.MUTRES),[]);
  for(const k of GONE) assert(!R.MUTS||!R.MUTS[k],k+' still listed');
  R.startLevel(24,'belt',false); const G=R.G; assert(!G.prof.mut,'level 24 has no twist now');
  const a=R.spawn('dart',200,200,{}); const r=R.mutRes?R.mutRes({k:1,b:1,e:1}):{k:1,b:1,e:1}; assert.deepEqual(r,{k:1,b:1,e:1}); assert(a.res.e>0);
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
