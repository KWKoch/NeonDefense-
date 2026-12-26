/* Build 313 (Keith, Dec 26 2026: "Make sure we are balancing by power rating and level threat budget"). How much harder a Brood creature or an infested Reaver
   is to break than the Reaver whose engine mob it rides, per point of health: each mob is held above the ozone alone, at level LV (Brood traits on, no level
   mechanics), and the average player's loadout at that level kills it with the game's AI, once with each second weapon (rail, laser, cryo) beside the mortar.
   mult = (seconds to kill per point of starting health, Brood or infested) / (the same for the plain Reaver), each mob at HPX times its health. Regrowth raises it; heat weakness lowers it
   for laser players. Run: node tests/sim/brood-price.mjs [level=41] [runs=3] [--write]   writes tests/sim/brood-prices.json. Needs jsdom. */
import fs from 'fs';
import { REPO, boot, econ } from './lib.mjs';
const HPX=25;   /* each mob carries 25 times its health so the kill takes long enough for regrowth and resistances to show */
const TYPES=['rock','swarm','invader','dart','egg','leech','tender','brute','shield','phantom','chunk','regen'];
export async function broodPrices(level=41, runs=3){
  const B=await boot(); if(!B) return null; const {w,R}=B, E=econ(R);
  const A=JSON.parse(fs.readFileSync(REPO+'/tests/sim/players.json','utf8')).average;
  const one=(type,fac,w2,seed)=>{ let s=seed*9301+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
    const g=E.loadoutFor(level,A.income||1.7,w2,A.bias||null), lo=['mortar',w2];
    R.MAN.ai=true; R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done'; P.prog={belt:{best:level,sel:level,perf:{},eclr:{},stars:{}}}; P.world='belt'; P.slot2=1;
    P.lv=Object.assign({},g.lv); P.wown={}; for(const x of lo) P.wown[x]=1; for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of lo) R.toggleEquip(x);
    R.startLevel(level,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9;
    const e=R.spawn(type,200,120,Object.assign({vx:0,cr:0,brood:fac==='b',inf:fac==='i'?1:0},type==='invader'?{form:{ox:200,oy:120,dir:1,vx:0,slow:1,n0:1,rush:1,bt:0},col:0,row:0}:{})); e.hp=e.maxhp=e.maxhp*HPX; const hp0=e.maxhp+(e.bubMax||0); let t=0;
    while(t<240&&G.enemies.some(x=>!x.dead&&x.type!=='orb')){ for(const x of G.enemies){ if(x.y>300) x.y=300; x.vx=0; } if(G.state!=='playing') G.state='playing'; R.update(1/30); t+=1/30; }
    const rl=G.rl||{}; let dealt=0; for(const k in (rl.wd||{})) dealt+=rl.wd[k]; return {per:t/Math.max(1,hp0),t}; };   /* effort = seconds to kill per point of health */
  const out={level,runs,mult:{}};
  for(const type of TYPES){ const row={}; for(const fac of ['','b','i']){ if(fac==='b'&&!R.BRD[type]) continue; let a=0,n=0; for(const w2 of ['rail','laser','cryo']) for(let s=1;s<=runs;s++){ a+=one(type,fac,w2,s).per; n++; } row[fac||'r']=a/n; }
    out.mult[type]={b:row.b?+(row.b/row.r).toFixed(2):null,i:+(row.i/row.r).toFixed(2)}; }
  return out;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const [lv='41',runs='3']=process.argv.slice(2).filter(a=>!a.startsWith('--')); const o=await broodPrices(+lv,+runs); if(!o){ console.log('jsdom is not installed (npm i jsdom)'); process.exit(0); }
  for(const k in o.mult) console.log(k,'brood x'+o.mult[k].b,'infested x'+o.mult[k].i);
  if(process.argv.includes('--write')) fs.writeFileSync(REPO+'/tests/sim/brood-prices.json',JSON.stringify(o,null,1)+'\n');
  process.exit(0);
}
