/* Build 264, Phase 1 of the balance plan (Keith, Dec 23 2026: picked "A, C, A", then "Start Phase 1"). The short upgrade lines of the weapons in play get twice
   the steps at half the gain each; a long line's price climbs per two steps; every line's cap follows the world (world 1 = the base length); a save from before
   carries the long lines over once at double the level, so each upgrade keeps its power.
   Build 309 (Keith, Dec 26 2026: "double the weapons progression steps"): every smooth line doubled again (STEP2), so these lines now have four times
   their old steps and the power lines twice; the checks below follow that. Needs jsdom. Run: node tests/longlines264.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const U=id=>R.UPS.find(u=>u.id===id);
const OLD={rate:12,lret:8,lramp:6,cyrech:8,cyrad:6,cyfrz:6,rchg:8,rwid:6,mortrech:8,mortrad:6};
await t('the ten short lines have four times the steps, power lines twice (build 309); Extra Barrels unchanged', async()=>{
  for(const id in OLD) assert.equal(U(id).max,OLD[id]*4,id);   /* build 309: doubled again */
  for(const id of ['dmg','ldps','cydps','rdmg','mortdmg']) assert.equal(U(id).max,50,id); assert.equal(U('barrels').max,2);
});
await t('four new steps give what one old step gave, and the top is the same', async()=>{
  const ST=R.ST; const old={lret:l=>0.05*l,lramp:l=>2+0.25*l,mortrad:l=>(64+l*8)*1.25};
  for(const id in old) for(const l of [0,2,6]) assert(Math.abs(ST[id](4*l)-old[id](l))<1e-9,id+' '+l);
  assert(Math.abs(ST.rate(48)-0.36*Math.pow(R.RATE_STEP||0.96,12))<1e-9,'Rapid Fire top follows RATE_STEP (build 309 rate cut)');
});
await t('a long line costs about what the old step at a quarter of its level did, so it takes longer to fill', async()=>{
  const old=(u,l)=>Math.max(3,Math.round(15*Math.pow(1.35,l)));
  assert.equal(R.upCost(U('rwid'),0),old(U('rwid'),0)); assert.equal(R.upCost(U('rwid'),20),old(U('rwid'),5));
  let a=0,b=0; for(let l=0;l<6;l++) a+=old(null,l); for(let l=0;l<24;l++) b+=R.upCost(U('rwid'),l); assert(b>3.6*a,'total '+a+' -> '+b);
});
await t('caps rise by chapter of the best level reached (build 313): base length to 30, 1.5x from 31, 2x from 51, 2.5x from 71', async()=>{
  R.applyCaps('belt',0); assert.equal(U('rwid').max,24); assert.equal(U('dmg').max,50);
  R.applyCaps('belt',30); assert.equal(U('dmg').max,50);
  R.applyCaps('belt',31); assert.equal(U('rwid').max,36); assert.equal(U('dmg').max,75); assert.equal(U('barrels').max,2,'Extra Barrels keeps its own cap');
  R.applyCaps('belt',51); assert.equal(U('dmg').max,100); R.applyCaps('belt',71); assert.equal(U('dmg').max,125);
  R.applyCaps('belt',0); assert.equal(U('rwid').max,24);
});
await t('an old save carries the long lines over at double the level, then every doubled line again (build 309), once', async()=>{
  const save=JSON.stringify({lv:{dmg:18,rate:9,rwid:6,rchg:4,mortrad:6,mortrech:7,rdmg:6},gems:0});
  R.hydrate(save); assert.deepEqual([R.P.lv.dmg,R.P.lv.rate,R.P.lv.rwid,R.P.lv.rchg,R.P.lv.mortrad,R.P.lv.mortrech,R.P.lv.rdmg],[36,36,24,16,24,28,12]); assert.equal(R.P.lvx,3);
  R.hydrate(JSON.stringify(R.P)); assert.equal(R.P.lv.rwid,24,'not doubled again');
  assert(Math.abs(R.ST.rwid(R.P.lv.rwid)-3.2)<1e-9,'Armor Piercer at the top (3.2x since build 265)');
});
console.log('All '+n+' passed'); process.exit(0);
