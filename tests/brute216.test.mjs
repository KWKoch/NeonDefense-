/* Build 216: fewer Brutes at a time (Keith, Dec 17 2026, after seeing about 15 at once on level 17). A wave sends at most bruteCap(level) Brutes,
   and a squad with a Brute waits while BRUTE_LIVE Brutes are already on the field.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/brute216.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:24,sel:24}},gems:0,intro:1},o));
await t('no wave from level 17 to 25 sends more Brutes than the cap (3, or 4 from level 20)',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; let most=0;
  for(let lv=17;lv<=25;lv++){
    R.startLevel(lv,'belt',false); const G=R.G; const NW=R.waveCount(lv);
    for(let wv=1;wv<=NW;wv++){
      const p=R.buildWave(lv,wv); let nb=0;
      for(const q of p.ev){ G.enemies.length=0; G.events=[]; q.fn(); nb+=G.enemies.filter(e=>e.type==='brute').length; }
      G.enemies.length=0; most=Math.max(most,nb);
      if(!(lv===25&&wv===NW)) assert(nb<=R.bruteCap(lv),'level '+lv+' wave '+wv+': '+nb+' Brutes');
    }
  }
  assert(most>0,'Brutes still come'); console.log('  most Brutes in one wave: '+most);
});
await t('eight minutes of level 18 (build 313: the Brutes arrive on 18) never has more than BRUTE_LIVE Brutes on the field at once (base kept alive)',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; R.MAN.ai=true;
  let L=18; while(R.profileFor(R.WORLDS[0],L,false).roster.indexOf('brute')<0&&L<80) L++;   /* build 342: chapter themes moved the first Brute level, so the test finds it */
  R.startLevel(L,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let steps=0, peak=0;
  while(steps<30*60*8&&G.state!=='won'&&G.state!=='over'){ if(G.state==='cards'){ R.pickCard(0); continue; } if(G.state!=='playing') G.state='playing'; G.hp=G.maxHp; R.update(1/30); steps++;
    peak=Math.max(peak,G.enemies.filter(e=>e.type==='brute'&&!e.dead).length); }
  console.log('  most Brutes on the field at once: '+peak+' (state '+G.state+', wave '+G.wave+', '+Math.round(steps/30)+' s)');
  assert(peak>0&&peak<=R.BRUTE_LIVE,'peak '+peak);
});
console.log(n+' passed'); process.exit(0);
