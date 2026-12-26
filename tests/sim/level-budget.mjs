/* Level threat budgets (Phase 3 of the balance plan, Dec 24 2026; rebuilt for the 80-level world in build 313, Keith, Dec 26 2026: "Make sure we are
   balancing by power rating and level threat budget"). Each level's threat is every mob its waves plan, priced with the measured threat prices
   (threat-prices.json: the effort to break each mob's health, per point of health, with the average player's gear), times the measured Brood and infested
   multipliers (brood-prices.json: regrowth and heat weakness), times a factor for the level's Brood mechanics (MECHF, a first guess until real runs).
   Its budget = K x CHK (the chapter's aim) x the average player's power rating going into the level (power-curve.json) x a sawtooth (SAW): each chapter's breather (x1) is light,
   its soft wall (x5) and boss level (x0) are peaks. Boss waves are left out (bosses are timed on their own, bosstime). K is the level-wide constant,
   calibrated where the sims say a level plays right (K below). band = the health band (LVBAL) that puts the level's threat on its budget.
   Run: node tests/sim/level-budget.mjs [--write] [--elite]   writes tests/sim/level-budgets.json (or elite-budgets.json). Needs jsdom. No game change. */
import fs from 'fs';
import { REPO, boot } from './lib.mjs';
export const SAWP={1:0.86,2:0.93,3:0.97,4:1,5:1.12,6:0.96,7:1,8:1.03,9:1.06,0:1.1};
export const SAW=n=>n<=5?1:SAWP[n%10];
/* chapters 1-3 aim at about 3 first-try wins in 4; from chapter 4 the plan (Dec 26 2026, approved with "execute the whole thing") aims at about two tries a
   level, which the sims put at about 1.35 times the threat (levels 27, 44 and 63: the band for half the first tries is 1.3 to 1.4 times the band for 3 in 4) */
export const CHK=n=>n>30?1.35:1;
/* the power an elite player brings to elite n: elite chapter c opens at about normal level 30+10(c-1), so elite n is played at about normal 30+n; past
   elite 50 the player is beyond normal 80 and keeps growing on elite pay (4% a level, an assumption until real runs). K for elite (Ke) also absorbs the
   second base defense slot that elite players have. */
export const ELITE_POW=(n,curve)=>n<=50?curve[30+n].average:curve[80].average*Math.pow(1.04,n-50);
export const MECHF={molt:1.12,food:1.06,harvest:0.95,shadow:1.05,sun:1};
export async function threats(opts={}){
  const B=await boot(); if(!B) return null; const {w,R}=B;
  const TP=JSON.parse(fs.readFileSync(REPO+'/tests/sim/threat-prices.json','utf8')).squads, BP=JSON.parse(fs.readFileSync(REPO+'/tests/sim/brood-prices.json','utf8')).mult;
  const per=k=>TP[k]?TP[k].price/Math.max(1e-9,TP[k].hp):null;
  const perHp={rock:per('rock'),dart:per('dart'),swarm:per('swarmer pack (5)'),phantom:per('phantom'),leech:per('leech'),chunk:per('chunk'),regen:per('regen'),tender:per('tender'),egg:per('egg'),shield:per('shield'),brute:per('brute')};
  perHp.invader=perHp.rock*1.1; perHp.small=perHp.rock; perHp.hatch=perHp.swarm;
  const el=!!opts.elite, lv={};
  for(let n=opts.from||1;n<=(opts.to||R.LEVELS);n++){
    R.P=R.newP(); R.P.prog={belt:{best:80,sel:n,perf:{},eclr:{},stars:{}}}; R.startLevel(n,'belt',el); const G=R.G; let raw=0; const by={};
    for(let wv=1;wv<=G.NW;wv++){ G.enemies.length=0; G.wave=wv; let W0; try{ W0=R.buildWave(n,wv); }catch(e){ continue; } for(const q of W0.ev){ try{ q.fn(); }catch(e){} }
      for(const e of G.enemies){ if(e.type==='boss'||e.type==='orb'||e.host) continue; const m=e.brood?((BP[e.type]||{}).b||1):e.inf?((BP[e.type]||{}).i||1):1;
        const t=(e.maxhp+(e.bubMax||0))*(perHp[e.type]||perHp.rock)*m; raw+=t; const key=(e.brood?R.BRD_INFO[e.brood].n:e.type)+(e.inf?'*':''); by[key]=(by[key]||0)+t; } }
    G.enemies.length=0;
    let mf=1; for(const k of (R.BMECH[n]||[])) mf*=MECHF[k]||1; if(n>=51) mf*=MECHF.sun;
    lv[n]={threat:raw*mf,band:el?R.ELITE_TRIM[n-1]:G.band,mf:+mf.toFixed(3),top:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+' '+Math.round(100*v/raw)+'%').join(', ')};
  }
  return {lv,R};
}
if(import.meta.url===`file://${process.argv[1]}`){
  const el=process.argv.includes('--elite'), o=await threats({elite:el}); if(!o){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
  const curve=JSON.parse(fs.readFileSync(REPO+'/tests/sim/power-curve.json','utf8')).levels, cal=JSON.parse(fs.readFileSync(REPO+'/tests/sim/budget-k.json','utf8'));
  const K=el?cal.Ke:cal.K, out={about:'Level threat (priced mobs, Brood multipliers, mechanics) against budget = K x average power x sawtooth; band = the health band that puts threat on budget.',K,levels:{}};
  for(const n in o.lv){ const r=o.lv[n], power=el?ELITE_POW(+n,curve):curve[n].average, budget=K*(el?1:CHK(+n))*power*SAW(+n); r.power=power; r.saw=SAW(+n); r.budget=+budget.toFixed(1); r.threat=+r.threat.toFixed(1); r.off=+(r.threat/budget-1).toFixed(2); r.fit=+(r.band*budget/r.threat).toPrecision(3); out.levels[n]=r;
    console.log(`L${n} power ${power} threat ${r.threat} budget ${r.budget} off ${Math.round(100*r.off)}% band ${r.band} -> ${r.fit} | ${r.top}`); }
  if(process.argv.includes('--write')){ fs.writeFileSync(REPO+'/tests/sim/'+(el?'elite':'level')+'-budgets.json',JSON.stringify(out,null,1)+'\n'); console.log('wrote'); }
  process.exit(0);
}
