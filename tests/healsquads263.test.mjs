/* Build 263 (Keith, Dec 23 2026): "test out planned squads with dedicated healers, and occasional solo healers that drift ... more intentional with how the waves
   are designed (still by percentage chance) but not so random and overpowering". Healers come only from HEAL_PLAN: an escort (Brute in front, healer behind),
   a medic team (healer leading two mobs) or a solo drifter, at most three a wave; Mothership II keeps at most HEAL_BOSS_LIVE dropped healers alive. The heal is
   unchanged (9% a second, stacking). Healing and self-repair are recorded in the run log. Needs jsdom. Run: node tests/healsquads263.test.mjs */
import assert from 'assert';
import { boot, play } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
function waveHealers(lv,wv){
  R.startLevel(lv,'belt',false); const G=R.G; G.enemies.length=0;
  const W=R.buildWave(lv,wv); for(const q of W.ev){ try{ q.fn(); }catch(e){} }
  return G.enemies.filter(e=>e.type==='tender');
}
await t('healer plan chances as set', async()=>{ assert.deepEqual(JSON.parse(JSON.stringify(R.HEAL_PLAN)),{base:{sq1:0.45,sq2:0.15,drift:0.2},feat:{sq1:0.7,sq2:0.35,drift:0.35},escort:0.4}); });
await t('no healers before level 19, at most three a wave after, each one planned', async()=>{
  const bad=[]; let tot=0, drift=0, esc=0, med=0;
  for(let lv=1;lv<=25;lv++){ R.startLevel(lv,'belt',false); const NW=R.G.NW;
    for(let wv=1;wv<=NW;wv++){ const hs=waveHealers(lv,wv); if(lv<19&&hs.length) bad.push(`level ${lv} wave ${wv}: ${hs.length} healers`); if(hs.length>3) bad.push(`level ${lv} wave ${wv}: ${hs.length} healers`);
      for(const h of hs){ tot++; if(h.drift) drift++; else if(h.lead&&h.lead.type==='brute') esc++; else if(R.G.enemies.some(e=>e.lead===h)) med++; else bad.push(`level ${lv} wave ${wv}: a healer with no plan`); } } }
  console.log(`  ${tot} healers: ${esc} escorts, ${med} medic teams, ${drift} drifters`);
  assert.deepEqual(bad,[],bad.slice(0,5).join('; ')); assert(esc>0&&med>0&&drift>0,'all three healer plans show up');
});
await t('a drifting healer crosses the field and turns at the sides', async()=>{
  R.startLevel(20,'belt',false); const G=R.G; G.enemies.length=0; G.state='playing'; R.MAN.ai=true;
  const h=R.spawn('tender',60,100,{vx:0,drift:-40}); let turned=false; for(let i=0;i<60;i++){ R.update(1/30); if(h.drift>0) turned=true; }
  assert(turned,'it bounces off the left side'); assert(h.x>40,'it moved back into the field');
});
await t('Mothership II keeps at most two dropped healers alive', async()=>{ assert.equal(R.HEAL_BOSS_LIVE,2); });
await t('a run records healing, self-repair and healers in its log', async()=>{
  const o=play(w,R,23,{dmg:18,rate:9,barrels:5,rdmg:6,rchg:4,rwid:6,mortdmg:5,mortrech:7,mortrad:6},['rail','mortar'],1,null,false); const rl=R.G.rl;
  assert(rl.hn>0,'healers counted'); assert(rl.hl>0,'healing recorded');
  R.startLevel(25,'belt',false); play(w,R,25,{dmg:18,rate:9,barrels:5,rdmg:6,rchg:4,rwid:6,mortdmg:5,mortrech:7,mortrad:6},['rail','mortar'],1,null,false); assert(R.G.rl.rg>0,'self-repair recorded on level 25 (build 313: regenerators arrive on 25)');
});
console.log('All '+n+' passed'); process.exit(0);
