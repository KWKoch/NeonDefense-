/* Build 379 (Keith, Dec 29 2026): "the in run cards don't explain if there's a required weapon to have the card present". Every card that needs a base
   defense names it on its own line. Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cards379.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {w,R}=B;
const N=id=>{ const c=R.CARDBY[id]; return R.cardNeeds(c,c.txt?c.txt(1):'').join(' + '); };
assert.equal(N('mhot'),'Mortar + Laser'); assert.equal(N('amig'),'Laser'); assert.equal(N('lpow'),'Laser'); assert.equal(N('rcold'),'Railgun + Cryo');
assert.equal(N('dmg'),''); assert.equal(N('rico'),''); assert.equal(N('ozsh'),'');
for(const c of R.CARDS){ if(c.unlock||!c.txt) continue; const t=c.txt(1); if(/^Needs /.test(t)) assert(R.cardNeeds(c,t).length,c.id+' names its partner'); if(c.w!=='turret'&&c.w!=='base') assert(R.cardNeeds(c,t).length,c.id+' names its weapon'); }
R.startLevel(10,'belt',false); const G=R.G; G.offer=['mhot','lpow','dmg'].map(k=>R.CARDBY[k]); R.renderCards();
const pk=[...w.document.querySelectorAll('#shop .pk')]; assert.equal(pk.length,3);
assert.equal(pk[0].querySelector('.pneed').textContent,'Needs Mortar + Laser'); assert(!/^Needs/.test(pk[0].querySelector('.pd').textContent),'the old opening moved to the line');
assert.equal(pk[1].querySelector('.pneed').textContent,'Needs Laser'); assert(!pk[2].querySelector('.pneed'),'a turret card needs nothing');
console.log('PASS every weapon card names the weapons it needs; turret and base cards none'); process.exit(0);
