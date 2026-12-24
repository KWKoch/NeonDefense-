/* Phase 3 of the balance plan (Dec 24 2026): each level's pressure on the base with the average player's gear from the power curve (mortar + rail),
   base health made endless so every wave plays out: base lost as a share of a normal base, which mobs did it, and the damage split. Target: about 50%.
   Args: <first> <last> <seeds> <lag|ai> [err] [react]. 'ai' = the game's AI turret; otherwise hand aim (lib handAim), e.g. 0.15 4.
   BIAS=3 favours turret damage and rate when buying (the way Keith spends). Run: BIAS=3 NDREPO=<repo> node tests/sim/level-pressure.mjs 1 25 3 0.15 4 */
import fs from 'fs';
const {REPO,boot,econ,play}=await import(process.env.NDREPO+'/tests/sim/lib.mjs');
const B=await boot(); const {w,R}=B, E=econ(R);
const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
const [,,a,b,seeds,lag,err,react]=process.argv;
const hand=lag==='ai'?null:{lag:+lag,err:+err,react:+(react||0.25)};
const su=R.startLevel; let mh=0; R.startLevel=function(...x){ const r=su.apply(this,x); mh=R.G.maxHp; R.G.hp=R.G.maxHp=1e9; return r; };
for(let n=+a;n<=+b;n++){ const bb=+(process.env.BIAS||1), g=E.loadoutFor(n,A.income||1.7,'rail',{dmg:bb,rate:bb}); let tot=0; const md={}, wd={};
  for(let s=1;s<=+seeds;s++){ play(w,R,n,g.lv,['mortar','rail'],s,Object.assign({},A,{hand}),false); tot+=(1e9-R.G.hp)/mh; const rl=R.G.rl||{}; for(const k in (rl.md||{})) md[k]=(md[k]||0)+rl.md[k]; for(const k in (rl.wd||{})) wd[k]=(wd[k]||0)+rl.wd[k]; }
  const mt=Object.values(md).reduce((x,y)=>x+y,0), wt=Object.values(wd).reduce((x,y)=>x+y,0)||1;
  console.log(`L${n} ${lag==='ai'?'ai':'hand lag '+lag+' err '+err} base lost ${Math.round(100*tot/+seeds)}% | from ${Object.entries(md).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k,v])=>k+' '+Math.round(100*v/Math.max(1,mt))+'%').join(', ')} | dmg ${Object.entries(wd).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+Math.round(100*v/wt)).join(' ')}`); }
process.exit(0);
