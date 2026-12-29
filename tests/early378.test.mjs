/* Build 378 (Keith, Dec 29 2026: "power check the early levels I think we can afford to up the threat and add more mobs", "After level three", "Build it",
   then "As approved"): levels 4-5 and 7-14 bring more mobs (8, 12 and 14 also tougher ones); each level pays what it paid before.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/early378.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {R}=B;
const want={4:[1.3,1],5:[1.3,1],7:[1.5,1],8:[1.25,1.15],9:[1.5,1],10:[1.3,1],11:[1.5,1],12:[1.25,1.15],14:[1.25,1.15]};
for(let n=1;n<=20;n++){ R.startLevel(n,'belt',false); const w=want[n]||[1,1]; assert.equal(R.upN(n),w[0],'count L'+n); assert.equal(R.upHp(n),w[1],'health L'+n); }
R.startLevel(7,'belt',true); assert.equal(R.upN(7),1,'elite unchanged');
console.log('PASS levels 4-5 and 7-14 bring more mobs as approved; 1-3, 6, 13, 15+ and elite unchanged'); process.exit(0);
