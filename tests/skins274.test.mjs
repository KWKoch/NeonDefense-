/* Build 274: vector skins. Every turret skin has its own vector painter and every round skin (but Standard) its own shape, on the shared VEC switch.
   Rounds stay inside the old bolt's footprint, the old art draws when Vector art is off, and prices, names and hits are unchanged.
   Needs jsdom (npm i jsdom). Run: node tests/skins274.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[];
/* a canvas context that records every path point after the current transform */
function recCtx(){
  let m=[1,0,0,1,0,0]; const stack=[], pts=[], ops=[]; const st={};
  const tp=(x,y)=>{ pts.push([m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5]]); };
  const mul=(a,b,c,d,e,f)=>{ m=[m[0]*a+m[2]*b, m[1]*a+m[3]*b, m[0]*c+m[2]*d, m[1]*c+m[3]*d, m[0]*e+m[2]*f+m[4], m[1]*e+m[3]*f+m[5]]; };
  const api={ save(){ stack.push(m.slice()); }, restore(){ m=stack.pop()||[1,0,0,1,0,0]; }, translate(x,y){ mul(1,0,0,1,x,y); }, scale(a,b){ mul(a,0,0,b,0,0); },
    rotate(a){ const c=Math.cos(a), s=Math.sin(a); mul(c,s,-s,c,0,0); }, setTransform(a,b,c,d,e,f){ m=[a,b,c,d,e,f]; },
    moveTo(x,y){ ops.push('M'); tp(x,y); }, lineTo(x,y){ ops.push('L'); tp(x,y); }, quadraticCurveTo(a,b,x,y){ ops.push('Q'); tp(a,b); tp(x,y); },
    arc(x,y,r){ ops.push('A'+r.toFixed(1)); tp(x-r,y-r); tp(x+r,y+r); }, ellipse(x,y,rx,ry){ ops.push('E'); tp(x-rx,y-ry); tp(x+rx,y+ry); }, rect(x,y,w,h){ tp(x,y); tp(x+w,y+h); },
    fillRect(x,y,w,h){ ops.push('R'); }, beginPath(){ ops.push('B'); }, stroke(){ ops.push('S'); }, fill(){ ops.push('F'); },
    measureText(){ return {width:10}; }, createLinearGradient(){ return {addColorStop:noop}; }, createRadialGradient(){ return {addColorStop:noop}; }, setLineDash:noop, getImageData(){ return {data:new Uint8ClampedArray(4)}; } };
  const ctx=new Proxy(api,{get:(t,k)=>k in t?t[k]:(k in st?st[k]:noop),set:(t,k,v)=>{ st[k]=v; return true; }});
  return {ctx,pts,ops,reset(){ pts.length=0; ops.length=0; m=[1,0,0,1,0,0]; }};
}
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const s=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(s)) errs.push(s); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  w.HTMLCanvasElement.prototype.getContext=()=>recCtx().ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
}});
await new Promise(r=>setTimeout(r,200));
const w=dom.window, R=w.__rr; assert(R,'game loaded: '+errs.join(' | '));
R.TOON.on=false;   /* build 351: these checks are for the vector and classic looks; the cartoon look (on by default) wins over both and has its own test, tests/toon351.test.mjs */
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const hex=h=>{ const v=parseInt(h.slice(1),16); return (v>>16&255)+','+(v>>8&255)+','+(v&255); };
const turret=(id,rec)=>{ const sk=R.SKT.find(x=>x.id===id); rec.reset(); R.paintTurret(rec.ctx,{id:'sk_'+id,rgb:hex(sk.color),look:sk.look,r:sk.r||0,t:1.3,hot:0,recoil:0,over:0,n:3,sh:1,flash:0}); return rec.ops.join(''); };
const round=(id,rec)=>{ const sk=R.SKR.find(x=>x.id===id); rec.reset(); R.drawRound(rec.ctx,sk.st,sk.color,1.3,id); return rec.ops.join(''); };

await t('prices, names and the skin lists are unchanged',()=>{
  assert.deepEqual(R.SKT.map(x=>x.id+':'+x.price/R.GEMX),['std:0','ember:120','glacier:120','volt:250','phantom:250','bastion:250','solar:400','reaper:400','s1nova:0','s2aurora:0','dracula:250','frank:250','mummy:250','vipgold:0','w2snowman:0','wingmate:0']);   /* build 365: the Gold Commander, lifetime VIP only (Keith approved the VIP plan), never sold */   /* build 308: Pulsar and Krampus removed (Keith) */   /* build 279: season 2 and 3 pass skins, never sold; build 283: classic monsters; build 284: winter shop Krampus and endless Snowman */
  assert.deepEqual(R.SKR.map(x=>x.id+':'+x.price/R.GEMX),['std:0','crimson:60','toxic:60','violet:60','plasma:120','comet:120','star:200','prism:200','s2frost:0','s3spark:0','bat:120','galv:120','scarab:120','w2coal:250','w2snow:0']   /* build 279: season 2 and 3 pass round skins, never sold; build 283: monster rounds; build 284: winter Coal and Snowball */); });
await t('every turret skin with a look has its own vector painter, and each one draws differently',()=>{
  assert(R.VEC.on,'vector art on by default'); const rec=recCtx(), seen=new Set();
  for(const sk of R.SKT.filter(x=>x.look)){ assert(R.SKV[sk.id],'vector painter for '+sk.id); const o=turret(sk.id,rec); assert(rec.pts.length>40,sk.id+' draws'); assert(!seen.has(o),sk.id+' looks like another skin'); seen.add(o);
    for(const [x,y] of rec.pts) assert(Math.abs(x)<=50&&y>=-56&&y<=56,sk.id+' stays inside the turret area ('+x.toFixed(1)+','+y.toFixed(1)+')'); } });
await t('every round skin but Standard has its own shape, inside the old bolt footprint',()=>{
  const rec=recCtx(), seen=new Set();
  for(const sk of R.SKR.filter(x=>x.id!=='std')){ assert(R.RV[sk.id],'shape for '+sk.id); const o=round(sk.id,rec); assert(rec.pts.length>3,sk.id+' draws'); assert(!seen.has(o),sk.id+' looks like another round'); seen.add(o);
    for(const [x,y] of rec.pts) assert(Math.abs(x)<=10&&y>=-11&&y<=30,sk.id+' stays small ('+x.toFixed(1)+','+y.toFixed(1)+')'); } });
await t('Vector art off brings back the old painters and the old rounds',()=>{
  const rec=recCtx(); const on=turret('ember',rec), ron=round('star',rec);
  R.vecSet(false); const off=turret('ember',rec), roff=round('star',rec); R.vecSet(true);
  assert.notEqual(on,off); assert.notEqual(ron,roff); assert.equal(turret('ember',rec),on); });
await t('a round hits exactly as before (drawing only)',()=>{
  R.startLevel(1,'belt',false); const G=R.G; G.enemies.length=0; G.bullets.length=0;
  const hit=sk=>{ R.skinP().r=sk; G.enemies.length=0; G.bullets.length=0; const e=R.spawn('rock',100,100,{cr:0}); e.hp=e.maxhp=1e6; e.vx=0; e.vy=0; G.bullets.push({x:100,y:110,vx:0,vy:-1,dmg:5,pierce:0,hits:[]}); R.updateBullets(0.001); return G.bullets[0].hits.length+':'+Math.round(1e6-e.hp); };
  const a=hit('std'); assert(/^1:/.test(a),'std round hits '+a); assert.equal(hit('prism'),a); assert.equal(hit('plasma'),a); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
