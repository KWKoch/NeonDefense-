/* Build 395 (Keith, Dec 30 2026: "The burn graphics on larger targets looks wonky. Need to make it more realistic without changing the feel").
   Small mobs (r 20 or less) draw exactly the build 305 flames. Big mobs keep their flames close to their own size, wear small flames across the body,
   and still draw without errors in both looks. Loads the real game page in jsdom (no cloud). Run: node tests/burn395.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {R}=B;
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('ok',name); };
function rec(e,old,vec){ const log=[]; let tx=0,ty=0;
  const g=new Proxy({},{ get(o,k){ if(k in o) return o[k]; return (...a)=>{ if(k==='translate'){ tx+=a[0]; ty+=a[1]; } log.push([k,a.map(v=>typeof v==='number'?Math.round(v*100)/100:v)]); return {addColorStop(){}}; }; }, set(o,k,v){ log.push(['set',k,v]); return true; } });
  R.BURN_LOOK.old=old?1:0; R.vecSet(vec,false); R.onCtx(g,()=>R.drawBurn(e)); R.BURN_LOOK.old=0; return log; }
const mob=(r,ph)=>({x:200,y:300,r,ph,ign:{dps:1,until:R.G.time+99,acc:0}});
const tops=log=>log.filter(c=>c[0]==='quadraticCurveTo').map(c=>c[1][3]);
t('the mob counts as burning',()=>assert(R.ignBurning(mob(10,1))));
t('small mobs (r 10 to 20) draw exactly the build 305 flames, both looks',()=>{ for(const vec of [true,false]) for(const r of [10,13,19,20]){
  assert.deepEqual(JSON.stringify(rec(mob(r,0.7),false,vec)),JSON.stringify(rec(mob(r,0.7),true,vec)),'r '+r+' vec '+vec); } });
t('a boss (r 56) keeps its flames near its own size, the old ones stood far taller',()=>{ for(const vec of [true,false]){
  const nw=Math.min(...tops(rec(mob(56,1.3),false,vec))), od=Math.min(...tops(rec(mob(56,1.3),true,vec)));
  assert(-nw<=56*1.75,'new flame top '+(-nw)); assert(-od>56*2.2,'old flame top '+(-od)); } });
t('big mobs show flames across the body, not only on the rim',()=>{ for(const r of [28,30,56]){ const ys=rec(mob(r,2.1),false,false).filter(c=>c[0]==='moveTo').map(c=>c[1][1]);
  assert(ys.some(y=>y>-r*0.2),'r '+r+' has a flame low on the body'); } });
t('the Mothership burns on its flat saucer: every flame starts on the hull, none floats above it',()=>{ for(const vec of [true,false]){
  const e=Object.assign(mob(56,1.1),{type:'boss'}), sh=R.burnShape(e,56); let top=1e9; for(const v of sh.P.top) if(v===v) top=Math.min(top,v*sh.S);
  const lg=rec(e,false,vec), ys=lg.filter((c,i)=>c[0]==='moveTo'&&lg[i+1]&&lg[i+1][0]==='quadraticCurveTo').map(c=>c[1][1]); assert(ys.length>8); for(const y of ys) assert(y>=top-1,'flame base '+y+' above hull top '+top); } });
t('flames never read NaN',()=>{ for(const r of [10,24,30,56,80]) for(const vec of [true,false]) assert(!/NaN|Infinity/.test(JSON.stringify(rec(mob(r,0.3),false,vec))),'r '+r); });
R.vecSet(true,false); console.log('PASS burn395 ('+n+' checks)'); process.exit(0);
