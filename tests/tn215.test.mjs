/* Build 215: the tier 2 bonus skills open only once level 23 is reached (level 22 cleared), and the Hot Barrel card is pulled.
   Build 309 (Keith, Dec 26 2026: "leave T2 and T3 for the second world"): they now open once a second world is unlocked.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/tn215.test.mjs */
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
const node=(R,w,id)=>R.TREE[w].nodes.find(x=>x.id===id);
await t('bonus skills stay shut before level 31 (build 313; was world 2), even at level 25 with the lines maxed',async()=>{
  const w=await boot({'rave-rampart-v5':save({prog:{belt:{best:25,sel:25}},lv:{dmg:40,rate:40,barrels:10,cydps:40,cyrech:40,cyrad:40}})}), R=w.__rr;
  assert.strictEqual(R.TN_LV,23);
  for(const [wp,id] of [['turret','pt'],['turret','tx'],['cryo','px']]){ const st=R.tnState(node(R,wp,id)); const r=st.req.find(q=>/Reach level 31/.test(q.txt)); assert(r&&!r.got,wp+' '+id+' shows the level 31 lock (build 313)'); assert(!st.open,wp+' '+id+' is shut'); }
  assert(!R.buyTn('turret','pt'),'cannot buy');
});
await t('they open once level 31 is reached (build 313; was a second world)',async()=>{
  const w=await boot({'rave-rampart-v5':save({prog:{belt:{best:31,sel:31}},lv:{dmg:40,rate:40,barrels:10}})}), R=w.__rr;
  const st=R.tnState(node(R,'turret','pt')); assert(st.req.find(q=>/Reach level 31/.test(q.txt)).got); assert(st.open,'open: '+JSON.stringify(st.req));
});
await t('the Hot Barrel card is never offered',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; R.startLevel(12,'belt',false);
  assert(!R.eligible(R.CARDS.find(c=>c.id==='hbar')));
  for(let i=0;i<40;i++){ const off=R.offerCards(); assert(!off.some(c=>c.id==='hbar')); }
});
console.log(n+' passed'); process.exit(0);
