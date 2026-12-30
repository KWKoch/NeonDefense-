/* Build 380 (Keith, Dec 30 2026, after build 379's "Needs Mortar + Laser" lines): "This is the opposite of what I asked for. I don't want the required
   weapon shown". No in-run card shows the weapons it needs, and the pool only offers a weapon's cards when that weapon is in the run.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/cards380.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {w,R}=B;
R.startLevel(10,'belt',false); const G=R.G;
const ids=R.CARDS.filter(c=>!c.unlock&&c.txt).map(c=>c.id);
for(let i=0;i<ids.length;i+=3){ G.offer=ids.slice(i,i+3).map(k=>R.CARDBY[k]); R.renderCards();
  for(const b of w.document.querySelectorAll('#shop .pk')){ assert(!b.querySelector('.pneed'),'no needs line'); assert(!/\bNeeds\b/.test(b.textContent),'no "Needs" text: '+b.textContent);
    assert(!/needs/i.test(b.getAttribute('aria-label')||''),'no needs in the spoken label'); } }
const have=new Set(Object.keys(G.tools).filter(k=>G.tools[k]));
for(const c of R.CARDS){ if(c.unlock||c.w==='turret'||c.w==='base') continue; if(!have.has(c.w)) assert(!R.eligible(c),c.id+' offered without its weapon'); }
const W=['mortar','laser','cryo','rail','saw','chain','field'], key={Mortar:'mortar',Laser:'laser',Cryo:'cryo',Railgun:'rail',Saw:'saw',Chain:'chain',Field:'field'};
let n=0; for(const c of R.CARDS){ if(c.unlock||!c.txt) continue; const need=R.cardNeeds(c,c.txt(1)); if(!need.length) continue;
  for(const k of W) G.tools[k]=true; if(!R.eligible(c)) continue; n++;
  for(const nm of need){ const k=key[nm]; assert(k,c.id+' needs '+nm); G.tools[k]=false; assert(!R.eligible(c),c.id+' offered without '+nm); G.tools[k]=true; } }
assert(n>=10,'checked '+n+' weapon cards');
console.log('PASS no card shows a required weapon; every weapon, ammo and combo card ('+n+' checked) leaves the pool when a weapon it needs is not in the loadout'); process.exit(0);
