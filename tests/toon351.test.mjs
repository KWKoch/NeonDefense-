/* build 351 (Keith, Dec 28 2026: "let's go ahead and give the weapons turret and skins the artwork makeover that the mobs have. Let's just go full in with
   the design style"): with the cartoon switch on, the turret, every skin, the base weapons, the rounds and the shell are drawn through toonCtx (ink outlines,
   cel shading); geo keeps its art ("Actually the geo mobs fit the vibe. Leave em"); the switch off draws the classic art untouched. Needs jsdom. Run: node tests/toon351.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let pass=0; const ok=(c,m)=>{ assert.ok(c,m); pass++; };
const B0=await boot(); if(!B0){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B0;
/* a canvas that records what is drawn */
const rec=()=>{ const sv=[]; const st={lineWidth:1,globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'#000',strokeStyle:'#000',shadowBlur:0}, log=[];
  const g=new Proxy({},{get:(t,k)=>{ if(k==='log') return log; if(k==='__toon'||k==='then') return undefined; if(k in st) return st[k]; if(k==='createLinearGradient'||k==='createRadialGradient') return (...a)=>{ const q={stops:[],addColorStop(o,c){ this.stops.push([o,c]); }}; return q; };
      if(k==='measureText') return ()=>({width:10}); if(k==='save') return ()=>{ sv.push(Object.assign({},st)); }; if(k==='restore') return ()=>{ const q=sv.pop(); if(q) Object.assign(st,q); }; if(k==='getTransform') return ()=>({a:1,d:1}); return (...a)=>{ log.push([k,st.strokeStyle,st.lineWidth,st.fillStyle]); }; },
    set:(t,k,v)=>{ st[k]=v; return true; }}); return g; };
const T=R.TOON;
ok(T.on===true,'cartoon look is on by default');
for(const k of ['rock','small','chunk']) ok(R.toonKey(k,{})===null,'geo '+k+' keeps its art (Keith: "Actually the geo mobs fit the vibe. Leave em")');
ok(R.toonKey('invader',{brood:'shard'})===null,'the ice shard keeps its art');
/* the wrapper */
{ const g=rec(), t=R.toonCtx(g,'255,196,0',true); ok(t.__toon===true&&R.toonCtx(t,'1,2,3')===t,'wraps once');
  t.fillStyle='rgba(14,10,34,.92)'; t.beginPath(); t.rect(0,0,5,5); t.fill(); const f=g.log.find(x=>x[0]==='fill'); ok(f&&f[3]!=='rgba(14,10,34,.92)'&&Math.max(...R.tcParse(f[3]).slice(0,3))>140,'a weapon\'s dark metal fill becomes a light cartoon tone: '+(f&&f[3]));
  g.log.length=0; t.strokeStyle='#ffc400'; t.lineWidth=1.6; t.stroke(); const s2=g.log.filter(x=>x[0]==='stroke'); ok(s2.length===2&&s2[0][1]==='#1d1b2e'&&s2[0][2]>s2[1][2],'a solid neon line gets a thicker ink line under it');
  g.log.length=0; t.globalCompositeOperation='lighter'; t.stroke(); ok(g.log.filter(x=>x[0]==='stroke').length===1,'a glow gets no ink'); t.globalCompositeOperation='source-over';
  g.log.length=0; t.save(); t.clip(); t.stroke(); t.restore(); ok(g.log.filter(x=>x[0]==='stroke').length===1,'a rim inside a clipped shape gets no ink'); }
{ const g=rec(), t=R.toonCtx(g,'200,100,50'); t.fillStyle='rgba(3,4,10,.95)'; t.fill(); ok(g.log.find(x=>x[0]==='fill')[3]==='rgba(3,4,10,.95)','a skin keeps its dark details (eyes, coal)');
  const q=t.createLinearGradient(0,-10,0,10); q.addColorStop(0,'rgb(200,180,160)'); q.addColorStop(.5,'rgb(90,70,50)'); q.addColorStop(1,'rgb(20,10,5)'); t.fillStyle=q; t.fill();
  const real=g.log.filter(x=>x[0]==='fill').pop()[3]; ok(real&&real.stops&&real.stops.length===4&&real.stops[1][0]===real.stops[2][0],'shaded metal becomes two hard cel bands');
  g.log.length=0; t.strokeStyle='rgba(0,0,0,.8)'; t.lineWidth=1; ok(t.strokeStyle==='rgba(0,0,0,.8)','reads back what the painter set');
  t.beginPath(); t.moveTo(0,0); t.lineTo(5,0); t.lineTo(5,5); t.closePath(); t.fillStyle='#ff8800'; t.fill(); t.beginPath(); t.moveTo(0,0); t.lineTo(5,0); t.lineTo(5,5); t.closePath(); t.stroke();
  const L=g.log.map(x=>x[0]).filter(k=>k==='fill'||k==='stroke'); ok(L.join()==='fill,stroke,fill','an ink outline on the shape just filled is filled over, so thin parts keep their colour: '+L.join());
  g.log.length=0; t.beginPath(); t.moveTo(9,9); t.lineTo(12,12); t.stroke(); ok(g.log.filter(x=>x[0]==='fill').length===0,'a separate ink line is never filled'); }
/* every painter draws with no errors, both looks */
const turret=g=>R.paintStock(g,{t:1.2,hot:0,recoil:0,n:1,k:1,ang:0});
for(const on of [true,false]){ T.on=on; const tag=on?' (cartoon)':' (classic)';
  { const g=rec(); turret(g); ok(g.log.length>20,'stock turret draws'+tag); if(on) ok(g.log.some(x=>x[0]==='stroke'&&x[1]==='#1d1b2e'),'stock turret is inked'); else ok(!g.log.some(x=>x[1]==='#1d1b2e'),'classic stock turret has no ink'); }
  let n=0; for(const sk of R.SKT) if(sk.look){ const g=rec(); R.paintTurret(g,{id:'sk_'+sk.id,rgb:R.hexRgb(sk.color),look:sk.look,r:sk.r||0,t:1.2,hot:0,recoil:0,over:0,n:1,sh:0,flash:0,a1:false,a2:false,c1:0}); if(g.log.length>10) n++; if(on) assert(g.log.some(x=>x[1]==='#1d1b2e'),sk.id+' is inked'); }
  ok(n===R.SKT.filter(s=>s.look).length,'every turret skin draws'+tag+' ('+n+')');
  for(const wk of Object.keys(R.WART_DRAW)){ const g=rec(), c=R.WCOL[wk]||'#00f0ff', x=on?R.toonCtx(g,c,true):g; R.onCtx(x,()=>{ R.neon(c,7,1.6); x.fillStyle=R.DEF_FILL; R.WART_DRAW[wk](c,1.2,9); }); assert(g.log.length>5,wk); if(on) assert(g.log.some(q=>q[1]==='#1d1b2e'),wk+' is inked'); } ok(true,'every base weapon draws'+tag);
  for(const sk of R.SKR){ const g=rec(); R.drawRound(g,sk.st,sk.color,1.2,sk.id); assert(g.log.length>0,sk.id); } ok(true,'every round skin draws'+tag);
  { const g=rec(); R.onCtx(g,()=>R.drawShell({x:0,y:0})); ok(g.log.length>0,'mortar shell draws'+tag); }
}
T.on=true;
{ /* Keith, Dec 28 2026: "The toxic round skin looks like sperm. Fix it": a capsule of bubbling acid, no wriggling tail */
  const sk=R.SKR.find(x=>x.id==='toxic'); for(const on of [true,false]){ T.on=on; R.VEC.on=true; const g=rec(); R.drawRound(g,sk.st,sk.color,0.7,'toxic');
    const n=k=>g.log.filter(x=>x[0]===k).length; ok(n('lineTo')<=6&&n('arc')>=6,'toxic round is a bubbling capsule, not a wriggle ('+n('lineTo')+' lines, '+n('arc')+' arcs)'); }
  T.on=true; }
console.log('toon351: '+pass+' passed'); process.exit(0);
