/* Build 214: the cryo jet takes off from the gun, leaves the field, comes back level for a horizontal bombing run and drops the cloud.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cryojet214.test.mjs */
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
const pack=(R)=>{ for(let i=0;i<6;i++){ const e=R.spawn('rock',260+(i%3)*40,360+(i/3|0)*40,{cr:0}); e.vy=0; e.vx=0; e.hp=e.maxhp=1e6; } };


await t('the jet takes off upward from the gun, then makes a level run and drops the cloud on the target',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  G.cryoT=0; R.cryoFire(150,400); const b=G.cyb[0]; assert(b,'jet launched');
  assert.strictEqual(R.CY_FLY,2.2); assert.strictEqual(b.dur,2.2); assert.strictEqual(b.ex,600+70,'target on the left, so it comes back from the right');
  /* build 224: the jet sits on a pad, lifts straight up level (VTOL), then flies off on a slant */
  const h0=R.cyPath(b,0.02), h1=R.cyPath(b,R.CY_VT*0.9);
  assert(Math.abs(h0.x-b.sx)<1&&Math.abs(h1.x-b.sx)<1,'lifts straight up off the pad');
  assert(h1.y<b.sy-R.CY_HV*0.8&&h0.vt>0.5,'rises on its lift thrusters');
  const lvl=a=>{ const c=Math.cos(a), s2=Math.sin(a); return Math.abs(Math.atan2(-s2,Math.abs(c)))*180/Math.PI; };
  assert(lvl(h1.ang)<15,'nose is level at the top of the lift, not pointing up: '+lvl(h1.ang).toFixed(1));
  assert(Math.cos(h1.ang)>0.9,'nose turned toward the side it leaves by');
  for(const f of [0.4,0.7,0.95]){ const q=R.cyPath(b,R.CY_VT+(R.CY_TO-R.CY_VT)*f), a=Math.atan2(-q.dy,q.dx)*180/Math.PI; assert(q.dx>0&&a>8&&a<50,'flies off on a slant at '+f+': '+a.toFixed(1)+' deg'); }
  const pm=R.cyPath(b,R.CY_TO*0.95); assert(pm.y<b.sy-250,'climbs high on takeoff');
  assert(!R.cyPath(b,R.CY_TO+0.1).vis,'out of sight while it turns around');
  for(const u of [0.1,0.5,0.9]){ const q=R.cyPath(b,R.CY_TO+R.CY_GAP+u); assert(q.vis); assert.strictEqual(q.y,b.ty-R.CY_JET,'level run'); assert.strictEqual(q.dy,0); assert(q.dx<0,'flies right to left'); }
  let steps=0; while(G.cyb.length&&steps<200){ R.update(1/30); steps++; }
  assert(steps>=60,'delivery takes about 2.2 s, took '+(steps/30).toFixed(2)+' s');
  assert.strictEqual(G.cyc.length,1); assert(Math.abs(G.cyc[0].x-150)<1,'cloud dropped on the target');
  assert(G.cyj.length===1&&G.cyj[0].vy===0&&G.cyj[0].vx<0,'jet carries on level after the drop');
  R.render();
});
await t('the run comes from the far side for a target on the right too, and drawing has no errors',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  R.cryoFire(480,300); const b=G.cyb[0]; assert.strictEqual(b.ex,-70);
  for(let i=0;i<80;i++){ R.update(1/30); R.render(); }
  assert.deepStrictEqual(errs,[]);
});
console.log(n+' passed'); process.exit(0);
