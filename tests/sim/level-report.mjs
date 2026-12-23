/* Level report (build 263, Keith, Dec 23 2026: "Please make twist effect and squad design primary design considerations").
   Before any win rate is trusted, this reads each level's own settings and measures what its twist and squads do in play:
   the level's featured mob and twists, healers per wave, how much of the damage dealt the healers and self-repairing mobs gave back, which mobs hit the base, and then the win rate
   with a given gear. Any level where healing gives back more than FLAG of the damage dealt is flagged.
   Win rates come from the game's own AI steering the turret, which Keith steers by hand, so check them against his real runs
   (Run log pull workflow) before tuning a level from them.
   Threat line first (no play): each level's planned mob threat against the average player's power from the economy model. Seeds 0 = threat lines only.
   Run: node tests/sim/level-report.mjs [first] [last] [seeds] [loadout] [gear json]   e.g. node tests/sim/level-report.mjs 18 25 10 rail,mortar
   Gear defaults to the average player's real gear for that level (tests/sim/players.json), else the highest level it has. Needs jsdom. */
import fs from 'fs';
import { REPO, boot, play, econ } from './lib.mjs';
const FLAG=0.2;
const [a='1',b='25',seeds='10',loArg,gearArg]=process.argv.slice(2);
const B=await boot(); if(!B){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const E=econ(R);
/* Threat price (Phase 0 of the balance plan): every mob the level's waves plan, as effective health against the average loadout's damage mix
   (turret 55% and rail 15% kinetic, mortar 30% blast). Healing and self-repair are not in this number; the play line below measures them. */
const MIX={k:0.7,b:0.3,e:0};
function threatOf(n){ R.startLevel(n,'belt',false); const G=R.G; let tot=0; const by={};
  for(let wv=1;wv<=G.NW;wv++){ G.enemies.length=0; let W0; try{ W0=R.buildWave(n,wv); }catch(e){ continue; } for(const q of W0.ev){ try{ q.fn(); }catch(e){} }
    for(const e of G.enemies){ const r=e.res||{}, m=MIX.k*(r.k||1)+MIX.b*(r.b||1)+MIX.e*(r.e||1), t=(e.hp+(e.bub||0))/Math.max(0.1,m); tot+=t; by[e.type]=(by[e.type]||0)+t; } }
  G.enemies.length=0; return {tot,by}; }
const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
const gearFor=n=>{ if(gearArg) return JSON.parse(gearArg); const ks=Object.keys(A.gear||{}).map(Number).sort((x,y)=>x-y); const k=A.gear[n]?n:ks.filter(x=>x<=n).pop()||ks[0]; return A.gear[k].lv; };
const loFor=n=>{ if(loArg) return loArg.split(','); const ks=Object.keys(A.gear||{}).map(Number).sort((x,y)=>x-y); const k=A.gear[n]?n:ks.filter(x=>x<=n).pop()||ks[0]; return A.gear[k].lo; };
for(let n=+a;n<=+b;n++){
  { const T=threatOf(n), lo=E.loadoutFor(n,A.income||1.7,'rail'), pw=E.power(lo.lv,lo.own), top=Object.entries(T.by).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k,v])=>k+' '+Math.round(100*v/T.tot)+'%').join(', ');
    console.log(`L${n} threat ${Math.round(T.tot)} | average player power ${pw} | threat per power ${(T.tot/Math.max(1,pw)).toFixed(0)} | most threat from ${top}`); }
  if(+seeds<=0) continue;
  R.startLevel(n,'belt',false); const p=R.G.prof||{}, NW=R.G.NW;
  let healed=0,regrown=0,dealt=0,healers=0,waves=0; const out=[], md={};
  for(let s=1;s<=+seeds;s++){ const o=play(w,R,n,gearFor(n),loFor(n),s,A,false); out.push(o); const rl=R.G.rl||{};
    healed+=rl.hl||0; regrown+=rl.rg||0; for(const k in (rl.md||{})) md[k]=(md[k]||0)+rl.md[k]; for(const k in (rl.wd||{})) dealt+=rl.wd[k]; healers+=rl.hn||0; waves+=o.wave; }
  const wins=out.filter(o=>o.won), share=dealt>0?healed/dealt:0, rshare=dealt>0?regrown/dealt:0, mt=Object.values(md).reduce((x,y)=>x+y,0), top=Object.entries(md).sort((x,y)=>y[1]-x[1]).slice(0,2).map(([k,v])=>k+' '+Math.round(100*v/mt)+'%').join(', ');
  console.log(`L${n} ${p.name||''} | featured ${p.feat||'-'} | twists ${[p.mut,p.mut2].filter(Boolean).join('+')||'none'} | healers/wave ${(healers/Math.max(1,waves)).toFixed(2)} | healing gives back ${Math.round(share*100)}% of damage dealt${share>FLAG?'  <-- FLAG':''} | self-repair ${Math.round(rshare*100)}%${rshare>FLAG?'  <-- FLAG':''} | base hit by ${top||'nothing'} | ${loFor(n).join('+')} wins ${wins.length}/${out.length}${wins.length?' base '+Math.round(wins.reduce((t,o)=>t+o.hp,0)/wins.length)+'%':''}${out.length>wins.length?' | losses end at waves '+out.filter(o=>!o.won).map(o=>o.wave).join(',')+' of '+NW:''}`);
}
process.exit(0);
