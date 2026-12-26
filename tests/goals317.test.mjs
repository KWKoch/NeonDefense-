/* Build 317 (Keith, Dec 26 2026: "Move the level goals to the load out screen"): a normal level's three star goals show on the loadout screen that opens
   before the level, not on the Battle screen. Needs jsdom. Run: node tests/goals317.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const d=w.document;
R.P.gd='done'; R.P.intro=true; R.P.tut=Object.assign({},R.P.tut,{tour:1,run:1,grab:1,cmdrun:1,command:1}); R.P.world='belt';
R.P.prog={belt:{best:20,sel:12,perf:{},eclr:{},stars:{12:1}}}; R.P.wown={mortar:1}; R.P.en=50; R.P.sel=12;
await t('the Battle screen no longer lists the level goals', async()=>{
  R.UI.nav='battle'; R.UI.elite=false; R.renderArmory(); assert(!d.querySelector('#armory .goals'),'no goals on Battle');
});
await t('the loadout screen before a level shows its three goals, with earned stars lit', async()=>{
  assert(R.preOpen(12,false,false)); const pre=d.getElementById('pre'); assert(!pre.hidden);
  const g=pre.querySelectorAll('.goals .gl'); assert.equal(g.length,3); assert(/Clear the level/.test(g[0].textContent)); assert(g[0].classList.contains('on')&&!g[1].classList.contains('on'));
  R.preClose();
});
await t('elite and endless have no star goals on the loadout screen', async()=>{
  R.P.prog.belt.best=80; R.P.prog.belt.eclr={1:true}; assert(R.preOpen(1,true,false)); assert(!d.querySelector('#pre .goals')); R.preClose();
});
console.log('All '+n+' passed'); process.exit(0);
