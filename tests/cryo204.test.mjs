/* Build 204: the cryo cloud is drifting mist with an uneven edge, different every time, and the shatter tick flashes blue-white.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cryo204.test.mjs */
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

await t('each cloud is a lopsided heap of drifting puffs, and no two clouds match',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  R.cryoHit(300,380); R.cryoHit(300,380); const [a,b]=G.cyc;
  assert(a.mist.length>=16&&b.mist.length>=16);
  const shape=c=>c.mist.map(q=>Math.round(q.x)+','+Math.round(q.y)).join(';'); assert.notStrictEqual(shape(a),shape(b));
  const cx=c=>c.mist.reduce((s,q)=>s+q.x,0)/c.mist.length, cy=c=>c.mist.reduce((s,q)=>s+q.y,0)/c.mist.length;
  assert(Math.hypot(cx(a),cy(a))>1||Math.hypot(cx(b),cy(b))>1,'puffs bunch off centre, not in a ring');
  const x0=a.mist.map(q=>q.x); for(let s=0;s<30;s++) R.update(1/30); assert(a.mist.some((q,i)=>Math.abs(q.x-x0[i])>1),'puffs drift');
});
await t('the cloud draws through its whole life with no errors',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12);
  rects=[]; R.cryoHit(300,380); for(let s=0;s<10;s++){ R.update(1/30); R.render(); }
  assert.deepStrictEqual(errs,[]);
});
await t('when the ice breaks, the mob flares blue-white and the cloud around it lights up',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,12); pack(R);
  R.cryoHit(300,380); for(let s=0;s<6;s++) R.update(1/30);
  assert(G.enemies.some(e=>e.cy)); for(const e of G.enemies) if(e.cy) e.cy.t=0.001;
  R.update(1/30); assert(G.cyf.length>0,'shatter bloom'); assert(G.cyc[0].fl>0.8,'cloud flash '+G.cyc[0].fl);
  for(let s=0;s<30;s++){ R.update(1/30); R.render(); } assert.strictEqual(G.cyf.length,0,'bloom fades'); assert(G.cyc[0].fl===0||G.cyc.length===0);
  assert.deepStrictEqual(errs,[]);
});
console.log(n+' passed'); process.exit(0);
