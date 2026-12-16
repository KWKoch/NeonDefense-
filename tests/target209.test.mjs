/* Builds 209-210: Cold Snap and Power Surge are pulled, and the cryo gun and mortar don't aim at mobs another cryo or mortar shot already covers, unless nothing else is a target.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/target209.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; G.tools.mortar=true; G.shells.length=0; G.cyb=[]; G.cyc=[]; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const pack=(R,x,y)=>{ const a=[]; for(let i=0;i<5;i++){ const e=R.spawn('rock',x+(i%3)*30,y+(i/3|0)*30,{cr:0}); e.vy=0; e.vx=0; e.hp=e.maxhp=1e6; a.push(e); } return a; };

await t('Cold Snap and Power Surge are never offered',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; play(w,12);
  for(const id of ['cold','surge']) assert(!R.eligible(R.CARDS.find(c=>c.id===id)),id);
});
await t('the cryo gun skips a pack the mortar is already shelling and goes for the other pack',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  const A=pack(R,120,300), B=pack(R,420,300);
  G.shells.push({sx:200,sy:900,tx:150,ty:315,t:0,dur:1,x:200,y:900});
  assert(A.every(e=>R.aoeClaimed().has(e)),'pack A is claimed by the shell');
  const p=R.cryoAim(); assert(p&&p.x>350,'cryo aims at pack B, got '+JSON.stringify(p));
});
await t('the cryo gun still fires at a claimed pack when it is the only target',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  pack(R,120,300); G.shells.push({sx:200,sy:900,tx:150,ty:315,t:0,dur:1,x:200,y:900});
  const p=R.cryoAim(); assert(p&&p.x<250,'cryo falls back to the only pack');
});
await t('the mortar skips a pack sitting in a cryo cloud while another pack is open',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  pack(R,120,300); pack(R,420,300); G.mort=3; G.amT=0;
  G.cyc.push({x:150,y:315,R:120,t:0,dur:3,hit:new Set(),mist:[],fl:0});
  R.autoMortar(0.3); assert(G.shells.length===1,'a shell went out'); assert(G.shells[0].tx>350,'shell aimed at the open pack, got x='+G.shells[0].tx);
});
await t('a second mortar shell does not follow the first onto the same pack',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  pack(R,120,300); pack(R,420,300); G.mort=3;
  G.amT=0; R.autoMortar(0.3); G.amT=0; R.autoMortar(0.3);
  assert(G.shells.length===2); assert(Math.abs(G.shells[0].tx-G.shells[1].tx)>150,'the two shells went to different packs');
  assert.deepStrictEqual(errs,[]);
});
console.log(n+' passed');
