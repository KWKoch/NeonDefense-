/* Phase 3 of the Neon Defense balance plan (Keith, Dec 24 2026: "Start Phase 3"). Each level's threat, priced with the measured threat prices
   (threat-price.mjs: the effort to break each mob's health, per point of its health) over every mob its waves plan, plus what healing and self-repair
   give back in play (measured with the average player's gear, a few runs per level). Each level's budget = BUDGET_K x the target power curve
   (power-curve.json) x a sawtooth that climbs toward 5, 10, 15, 20 and 25 with a lighter level after each. BUDGET_K is set so levels 18 and 19, the two
   levels tuned to the band against Keith's real gear, sit on budget. Boss waves are left out (a boss is priced on its own later).
   Dec 24 2026 finding: these budgets price mob health only; they do not yet predict which levels play hard (the sim's AI turret leaks Phantoms
   and Darts that a player steering by hand stops), so they are not used to change any level until the sim is checked against real runs.
   Run: node tests/sim/level-budget.mjs [--write]   writes tests/sim/level-budgets.json. Needs jsdom. No game change. */
import fs from 'fs';
import { REPO, boot, play, econ } from './lib.mjs';
import { prices } from './threat-price.mjs';
export const SAW=n=>n<=5?1:[1.12,0.9,0.95,1,1.05][n%5];   /* n%5: 0 = levels 10, 15, 20, 25 (peak); 1 = the level after (breather) */
const pr=await prices(20,3); if(!pr){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
const S=pr.squads, perHp={rock:S.rock.price/S.rock.hp,dart:S.dart.price/S.dart.hp,swarm:S['swarmer pack (5)'].price/S['swarmer pack (5)'].hp,phantom:S.phantom.price/S.phantom.hp,
  leech:S.leech.price/S.leech.hp,chunk:S.chunk.price/S.chunk.hp,regen:S.regen.price/S.regen.hp,tender:S.tender.price/S.tender.hp,egg:S.egg.price/S.egg.hp,shield:S.shield.price/S.shield.hp,brute:S.brute.price/S.brute.hp};
perHp.invader=perHp.rock*1.1; perHp.small=perHp.rock; perHp.hatch=perHp.swarm;   /* invaders come in formations and are priced like meteors with their energy weakness; not measured alone */
const B=await boot(); const {w,R}=B, E=econ(R);
const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
const curve=JSON.parse(fs.readFileSync(REPO+'/tests/sim/power-curve.json','utf8')).levels;
const lv={}; 
for(let n=1;n<=25;n++){ R.startLevel(n,'belt',false); const G=R.G; let raw=0; const by={};
  for(let wv=1;wv<=G.NW;wv++){ G.enemies.length=0; let W0; try{ W0=R.buildWave(n,wv); }catch(e){ continue; } for(const q of W0.ev){ try{ q.fn(); }catch(e){} }
    for(const e of G.enemies){ if(e.type==='boss'||e.type==='orb') continue; const t=(e.maxhp+(e.bubMax||0))*(perHp[e.type]||perHp.rock); raw+=t; by[e.type]=(by[e.type]||0)+t; } }
  G.enemies.length=0;
  let give=0; if(n>=19||[22,23,24].includes(n)){ const g=E.loadoutFor(n,A.income||1.7,'rail'); let hl=0,dl=0; for(let s=1;s<=3;s++){ play(w,R,n,g.lv,['mortar','rail'],s,A,false); const rl=R.G.rl||{}; hl+=(rl.hl||0)+(rl.rg||0); for(const k in (rl.wd||{})) dl+=rl.wd[k]; } give=dl>0?hl/dl:0; }
  lv[n]={threat:Math.round(raw*(1+give)),give:+give.toFixed(2),power:curve[n].average,saw:SAW(n),top:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+' '+Math.round(100*v/raw)+'%').join(', ')}; }
const K=(lv[18].threat/(lv[18].power*lv[18].saw)+lv[19].threat/(lv[19].power*lv[19].saw))/2;
for(const n in lv){ const r=lv[n]; r.budget=Math.round(K*r.power*r.saw); r.off=+(r.threat/r.budget-1).toFixed(2); }
const out={about:'Phase 3 level budgets: threat (priced mobs, healing and self-repair included) against budget = K x average power x sawtooth. off = threat / budget - 1.',K:+K.toFixed(1),prices:Object.fromEntries(Object.entries(S).map(([k,q])=>[k,q.price])),levels:lv};
for(const n in lv){ const r=lv[n]; console.log(`L${n} threat ${r.threat} budget ${r.budget} off ${Math.round(100*r.off)}% | give ${Math.round(100*r.give)}% | ${r.top}`); }
if(process.argv.includes('--write')){ fs.writeFileSync(REPO+'/tests/sim/level-budgets.json',JSON.stringify(out,null,1)+'\n'); console.log('wrote tests/sim/level-budgets.json'); }
process.exit(0);
