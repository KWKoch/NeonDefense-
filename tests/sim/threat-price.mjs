/* Phase 3 of the Neon Defense balance plan (Keith, Dec 24 2026: "Start Phase 3"). Threat prices measured in play: each mob and each planned squad is put
   on the field alone, held above the ozone, and the average player's loadout at a reference level (mortar + rail, gear from the economy model) kills it
   with the game's own AI. Its price is the damage the loadout had to deal, healing and self-repair included, in meteors (a meteor = 2 points, as in
   the wave builder). Time to kill is printed beside it. A lone squad gets the whole loadout's fire, so it dies before a healer or a dome does much:
   these prices are the effort to break a squad's health; what healing and domes add in real waves is measured per level by level-budget.mjs.
   Run: node tests/sim/threat-price.mjs [level=20] [runs=4]   Needs jsdom. */
import fs from 'fs';
import { REPO, boot, econ } from './lib.mjs';
export const SQUADS={
  rock:[['rock',0,0]], dart:[['dart',0,0]], 'dart raid (3)':[['dart',-26,0],['dart',0,0],['dart',26,0]], 'swarmer pack (5)':[['swarm',-22,0],['swarm',0,0],['swarm',22,0],['swarm',-22,-13],['swarm',0,-13]],
  phantom:[['phantom',0,0]], leech:[['leech',0,0]], chunk:[['chunk',0,0]], regen:[['regen',0,0]], tender:[['tender',0,0]],
  egg:[['egg',0,0]], shield:[['shield',0,0]], brute:[['brute',0,0]],
  'escort (brute, healer behind)':[['brute',0,0],['tender',0,-52,true]],
  'medic team (healer, 2 splitters)':[['tender',0,0],['chunk',-36,34,true],['chunk',36,34,true]],
  'screen (drone, 2 splitters)':[['shield',0,0],['chunk',-32,-46,true],['chunk',32,-46,true]],
  'regen with healer':[['regen',0,0],['tender',0,-48,true]]
};
export async function prices(level=20, runs=4){
  const B=await boot(); if(!B) return null; const {w,R}=B, E=econ(R);
  const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average, g=E.loadoutFor(level,A.income||1.7,'rail'), lo=['mortar','rail'];
  const one=(name,seed)=>{ let s=seed*9301+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
    R.MAN.ai=true; R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done'; P.prog={belt:{best:60,sel:level,perf:{},eclr:{},stars:{}}}; P.world='belt';
    P.lv=Object.assign({},g.lv); P.wown={}; for(const x of lo) P.wown[x]=1; for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of lo) R.toggleEquip(x);
    R.startLevel(level,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9;
    const X=w.innerWidth?Math.min(300,w.innerWidth/2):200, Y0=120; let lead=null; const mine=[];
    for(const [k,ax,ay,f] of SQUADS[name]){ const e=f&&lead?R.spawn(k,X+ax,lead.y+ay,{vx:0,lead,ax,ay}):R.spawn(k,X+ax,Y0+ay,{vx:0}); if(!lead) lead=e; mine.push(e); }
    const hp0=mine.reduce((a,e)=>a+e.maxhp+(e.bubMax||0),0); let t=0; const HOLD=300;
    while(t<90&&G.enemies.some(e=>!e.dead&&e.type!=='orb')){ for(const e of G.enemies){ if(e.y>HOLD) e.y=HOLD; if(!e.lead){ e.vx=0; } } if(G.state!=='playing') G.state='playing'; R.update(1/30); t+=1/30; }
    const rl=G.rl||{}; let dealt=0; for(const k in (rl.wd||{})) dealt+=rl.wd[k];
    return {dealt,hp0,healed:(rl.hl||0)+(rl.rg||0),t,alive:G.enemies.some(e=>!e.dead&&e.type!=='orb'),hpS:G.hpS}; };
  const out={level,gear:g.lv,loadout:lo,squads:{}};
  for(const name in SQUADS){ let d=0,h=0,tt=0,al=0,hp=0; for(let s=1;s<=runs;s++){ const r=one(name,s); d+=r.dealt; h+=r.healed; tt+=r.t; al+=r.alive?1:0; hp+=r.hp0; } out.squads[name]={dealt:d/runs,hp:hp/runs,healed:h/runs,t:tt/runs,alive:al}; }
  const rock=out.squads.rock.dealt||1; for(const name in out.squads){ const q=out.squads[name]; q.price=+(2*q.dealt/rock).toFixed(1); }
  return out;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const [lv='20',runs='4']=process.argv.slice(2); const o=await prices(+lv,+runs); if(!o){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
  console.log(`Level ${o.level}, ${o.loadout.join('+')} gear ${JSON.stringify(o.gear)}`);
  for(const n in o.squads){ const q=o.squads[n]; console.log(`${n}: price ${q.price} | time to kill ${q.t.toFixed(1)} s | healing and self-repair ${Math.round(100*q.healed/Math.max(1,q.dealt))}% of damage${q.alive?' | NOT killed in 90 s in '+q.alive+' runs':''}`); }
  if(process.argv.includes('--write')) fs.writeFileSync(REPO+'/tests/sim/threat-prices.json',JSON.stringify(o,null,1)+'\n');
  process.exit(0);
}
