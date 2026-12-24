/* Phase 2 of the Neon Defense balance plan (Keith, Dec 24 2026: "Start Phase 2"). The target power curve in tests/sim/power-curve.json must match what the
   economy gives today, so a price, drop or line-length change that moves it is seen and the curve is rewritten on purpose
   (node tests/sim/power-curve.mjs --write, committed with that change). Needs jsdom. Run: node tests/powercurve.test.mjs */
import fs from 'fs'; import assert from 'assert';
import { REPO } from './sim/lib.mjs';
import { curve } from './sim/power-curve.mjs';
const c=await curve(); if(!c){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const saved=JSON.parse(fs.readFileSync(REPO+'/tests/sim/power-curve.json','utf8')), moved=[];
for(const n in saved.levels) for(const k of ['average','careful']){ const a=saved.levels[n][k], b=(c.levels[n]||{})[k]; if(Math.abs(a-b)>Math.max(1,a*0.02)) moved.push(`level ${n} ${k} ${a} -> ${b}`); }
assert.deepEqual(moved,[],'The power curve moved: '+moved.slice(0,6).join('; ')+'. If that was meant, rewrite it with node tests/sim/power-curve.mjs --write.');
for(let n=2;n<=25;n++) assert(c.levels[n].average>=c.levels[n-1].average,'the curve never drops, level '+n);
console.log('All 1 passed (25 levels)'); process.exit(0);
