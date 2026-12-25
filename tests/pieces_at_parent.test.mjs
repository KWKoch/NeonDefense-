/* Build BNUM (Keith, Dec 25 2026: "make sure that splitter asteroids spawn from the point of the mob, they seem to port in above at the top of the screen,
   or some of them do. Just make sure physics is being respected"). On a tall phone the field reaches TOPX above the screen top; pieces, Magma fragments
   and Carrier cargo must appear where their parent broke, never shifted up, and keep the parent's velocity.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/pieces_at_parent.test.mjs */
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const W_EDGE=600;   /* past the right edge: forces a turn and a drop */
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };


await t('Splitter pieces appear where it broke, even high up on a tall phone, and carry its velocity',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14); R.TOPX=300;
  const s=R.spawn('chunk',300,-40,{},true); s.vx=20; s.vy=30; assert.strictEqual(s.y,-40);
  R.killEnemy(s,true,'turret'); const mids=G.enemies.filter(e=>e.brk);
  assert.strictEqual(mids.length,2); for(const m of mids){ assert.strictEqual(m.y,-40,'medium rock at the break, not shifted up: '+m.y); assert(m.vy>=30,'keeps the rock falling: '+m.vy); }
  assert(mids.some(m=>m.vx>20)&&mids.some(m=>m.vx<20),'spread around the rock\'s own sideways speed');
  mids[0].vy=50; R.killEnemy(mids[0],true,'turret'); const sm=G.enemies.filter(e=>e.type==='small'&&!e.brk&&!e.dead);
  assert.strictEqual(sm.length,2); for(const k of sm){ assert.strictEqual(k.y,mids[0].y); assert(k.vy>50,'small rocks fall faster than the medium one: '+k.vy); }
  R.TOPX=0; assert.deepStrictEqual(errs,[]);
});
await t('elite Magma fragments and Carrier cargo also appear where their parent broke',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14); R.TOPX=300; G.elite=true;
  const r=R.spawn('rock',200,-30,{},true); R.killEnemy(r,true,'turret'); const fr=G.enemies.filter(e=>e.type==='small');
  assert.strictEqual(fr.length,2); for(const f of fr) assert.strictEqual(f.y,-30,'fragment at the break: '+f.y);
  G.elite=false; G.enemies.length=0;
  const c=R.spawn('drop',300,-50,{carry:'swarm'},true); R.killEnemy(c,true,'turret'); const cg=G.enemies.filter(e=>e.type==='swarm');
  assert(cg.length>0,'cargo dropped'); for(const q of cg) assert.strictEqual(q.y,-50,'cargo at the Carrier: '+q.y);
  R.TOPX=0; assert.deepStrictEqual(errs,[]);
});
await t('wave mobs still enter from the top of a tall field',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14); R.TOPX=300;
  const m=R.spawn('rock',200,-40,{}); assert.strictEqual(m.y,-340); R.TOPX=0;
});
console.log(n+' passed'); process.exit(0);
