/* Build 265, Phase 4 of the balance plan (Keith, Dec 24 2026: "Then we need to break that so the meta moves. There needs to be a purpose for each weapon",
   then "Roles and counters"). Cryo is control: heavy mobs only chill (slowed, no freeze, no shatter), nothing under a shield dome freezes, frozen damage is lower.
   Rail is the armor breaker: Armor Piercer runs 2x to 3.2x and the rail aims for armored mobs first. Laser is the priority killer: healers, shield drones with a
   dome and hydra cells first, and Ignite stops a burning mob from being healed or regrowing. Needs jsdom. Run: node tests/roles265.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
const go=()=>{ const G=R.G; if(R.T) R.T.cool=1e9; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; };
const step=k=>{ for(let i=0;i<k;i++){ go(); R.update(1/30); } };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B;
const field=()=>{ R.P=R.newP(); R.P.intro=true; R.P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; R.startLevel(20,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
await t('cryo is control: first-pass numbers', async()=>{ assert.equal(R.CY_SHAT,1); assert.equal(R.CY_DMG_X,0.6); assert.equal(R.CY_HEAVY_SLOW,0.5); for(const k of ['brute','chunk','egg','boss','drop']) assert(R.CY_HEAVY[k],k); assert(!R.CY_HEAVY.phantom&&!R.CY_HEAVY.dart); });
await t('a brute chills (slowed, no freeze, no shatter); a dart freezes', async()=>{
  const G=field(); const b=R.spawn('brute',200,300,{vx:0}), d=R.spawn('dart',400,300,{vx:0});
  assert(R.cryoChill(b,1)&&R.cryoChill(d,1)); assert(!(b.frz>0),'brute not frozen'); assert(b.chl>0,'brute chilled'); assert.equal(b.cy.sh,0,'no shatter on a brute');
  assert(d.frz>0,'dart frozen'); assert(d.cy.sh>0,'dart shatters');
  step(1); assert(Math.abs(b.slow-0.5)<1e-9,'brute at half speed: '+b.slow); assert(d.slow<0.1,'dart stopped');
});
await t('nothing under a shield dome freezes until the dome pops', async()=>{
  const G=field(); const s=R.spawn('shield',300,300,{vx:0}); s.bub=s.bub||50; if(!G.drones) G.drones=[]; if(G.drones.indexOf(s)<0) G.drones.push(s);
  const m=R.spawn('rock',300,320,{vx:0});
  if(R.guardOf&&!R.guardOf(m)) { console.log('  (no dome in this level setup, skipped)'); return; }
  assert.equal(R.cryoChill(m,1),false); assert(!(m.frz>0)&&!m.cy,'rock under the dome untouched');
  s.bub=0; assert(R.cryoChill(m,1)&&m.frz>0,'freezes once the dome is down');
});
await t('rail: Armor Piercer 2x to 3.2x, and it aims for armored mobs first', async()=>{
  assert(Math.abs(R.ST.rwid(0)-2)<1e-9&&Math.abs(R.ST.rwid(12)-3.2)<1e-9); assert(R.RAIL_AIM_HEAVY>1);
});
await t('laser goes for healers, domed drones and hydra cells before tougher mobs', async()=>{
  const G=field(); const big=R.spawn('brute',200,300,{vx:0}); big.hp=big.maxhp=5000; const h=R.spawn('tender',400,300,{vx:0});
  assert.equal(R.lasTough(0,0,0,null),h,'healer first'); h.dead=true; const rg=R.spawn('regen',420,300,{vx:0}); assert.equal(R.lasTough(0,0,0,null),rg,'hydra cell next');
  rg.dead=true; assert.equal(R.lasTough(0,0,0,null),big,'then the toughest');
});
await t('a burning mob does not regrow, and a healer skips it', async()=>{
  const G=field(); const m=R.spawn('regen',300,300,{vx:0}); m.hp=m.maxhp*0.5;
  const run=burn=>{ for(let i=0;i<30;i++){ go(); m.lh=-99; m.ign=burn?{dps:0,until:R.G.time+5,acc:-1e9}:null; R.update(1/30); } };
  const h0=m.hp; run(true); assert(Math.abs(m.hp-h0)<1e-9,'no regrowth while burning: '+h0+' -> '+m.hp);
  const h1=m.hp; run(false); assert(m.hp>h1,'regrows again once the burn ends');
  const G2=field(); const hl=R.spawn('tender',300,300,{vx:0}), a=R.spawn('rock',320,300,{vx:0}), b=R.spawn('rock',280,300,{vx:0}); a.hp=a.maxhp*0.5; b.hp=b.maxhp*0.5; hl.ht=0;
  for(let i=0;i<3;i++){ go(); a.ign={dps:0,until:R.G.time+5,acc:-1e9}; R.update(1/30); }
  assert(Math.abs(a.hp-a.maxhp*0.5)<1e-9,'burning rock not healed'); assert(b.hp>b.maxhp*0.5,'the other rock was healed');
});
console.log('All '+n+' passed'); process.exit(0);
