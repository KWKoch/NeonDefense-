/* Build 203: Strike Wing, Hot Barrel and Piercing Rounds are single picks, offered at most once per run.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cards203.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},cu:Object.fromEntries(["ajet","apush","rico","hull","ozsh","apr","gsl","exe","mburn","recho","larc","cyperm","evo:laser","evo:cryo","evo:rail","evo:mortar","lprism","cyblizz","rult","mortnap"].map(k=>[k,1])),prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));   /* build 234: every gem-locked card unlocked for these tests */
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const ONE=['pierce','apush'];   /* build 213 pulled Strike Wing (ajet), build 215 pulled Hot Barrel (hbar), build 352 pulled Slow Bubble (abub) */

await t('Strike Wing, Hot Barrel and Piercing Rounds are each a single pick, and pierce is back in the pool',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr; play(w,12);
  for(const id of ONE){ const c=R.CARDS.find(x=>x.id===id); assert.strictEqual(c.max,1,id); assert(R.eligible(c),id+' can be offered'); }
  for(const id of ['ajet','hbar','abub','mortcap']) assert(!R.eligible(R.CARDS.find(x=>x.id===id)),id+' card is pulled (builds 213, 215, 352)');
});
await t('once taken, none of them is ever offered again, and no offer repeats a card',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr;
  for(let run=0;run<40;run++){ const G=play(w,12); const took=new Set();
    for(let k=0;k<30;k++){ const off=R.offerCards(); assert.strictEqual(new Set(off.map(c=>c.id)).size,off.length,'no duplicate in one offer');
      for(const c of off) assert(!took.has(c.id),c.id+' offered again after it was taken');
      const pick=off.find(c=>ONE.includes(c.id))||off[0]; if(!pick) break; G.offer=off; R.applyCard(pick); if(ONE.includes(pick.id)) took.add(pick.id); }
    for(const id of ONE) assert(G.boost[id]===undefined||G.boost[id]<=1,id+' stacked to '+G.boost[id]); }
});
await t('Piercing Rounds lets turret bullets pass through one more mob',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  G.enemies.length=0; G.events=[]; G.nextT=1e9; R.spawn('rock',300,200,{});
  const shot=()=>{ G.bullets.length=0; R.fire(); const b=G.bullets.find(x=>x.pierce!==undefined); return b?b.pierce:null; };
  const a=shot(); R.applyCard(R.CARDS.find(c=>c.id==='pierce')); const b=shot();
  assert(a!==null&&b===a+1,'pierce '+a+' -> '+b);
});
await t('with Piercing Rounds, the first mob takes full damage and the next one half (build 206)',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  G.enemies.length=0; G.events=[]; G.nextT=1e9; G.bullets.length=0; R.applyCard(R.CARDS.find(c=>c.id==='pierce'));
  const a=R.spawn('rock',300,300,{}), b=R.spawn('rock',300,250,{}); for(const e of [a,b]){ e.vy=0; e.vx=0; e.hp=e.maxhp=1e6; e.res={k:1,b:1,e:1}; }
  R.fire(); const bl=G.bullets.find(x=>x.pc); assert(bl,'bullet carries the Piercing Rounds mark'); const D=bl.dmg;
  G.bullets=[bl]; bl.x=300; bl.y=330; bl.vx=0; bl.vy=-900; bl.crit=0;
  for(let s=0;s<10;s++) R.update(1/60);
  const la=1e6-a.hp, lb=1e6-b.hp; assert(la>0&&lb>0,'both hit '+la+' '+lb); assert(Math.abs(lb/la-0.5)<0.02,'second mob took '+(lb/la).toFixed(3)+' of the first');
});
console.log(n+' passed'); process.exit(0);
