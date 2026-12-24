/* Phase 3 of the balance plan (Dec 24 2026): each level's pressure on the base with the average player's gear from the power curve (mortar + rail),
   base health made endless so every wave plays out: base lost as a share of a normal base, and which mobs did it. Target: about 50%.
   Run: NDREPO=<repo> node tests/sim/level-pressure.mjs <first> <last> <seeds>. Needs jsdom. */
import fs from 'fs';
const {REPO,boot,econ,play}=await import(process.env.NDREPO+'/tests/sim/lib.mjs');
const B=await boot(); const {w,R}=B, E=econ(R);
const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
const [,,a,b,seeds]=process.argv;
const su=R.startLevel; let mh=0; R.startLevel=function(...x){ const r=su.apply(this,x); mh=R.G.maxHp; R.G.hp=R.G.maxHp=1e9; return r; };
for(let n=+a;n<=+b;n++){ const g=E.loadoutFor(n,A.income||1.7,'rail'); let tot=0; const md={};
  for(let s=1;s<=+seeds;s++){ play(w,R,n,g.lv,['mortar','rail'],s,A,false); tot+=(1e9-R.G.hp)/mh; const rl=R.G.rl||{}; for(const k in (rl.md||{})) md[k]=(md[k]||0)+rl.md[k]; }
  const mt=Object.values(md).reduce((x,y)=>x+y,0); console.log(`L${n} base lost ${Math.round(100*tot/+seeds)}% | from ${Object.entries(md).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k,v])=>k+' '+Math.round(100*v/Math.max(1,mt))+'%').join(', ')}`); }
process.exit(0);
