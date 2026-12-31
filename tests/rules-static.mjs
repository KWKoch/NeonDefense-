/* Keith's twist rules, checked straight from index.html with no packages, so bump.sh can refuse to make a build that breaks them.
   See GAME-RULES.md. Run: node tests/rules-static.mjs */
import fs from 'fs';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const s=fs.readFileSync(REPO+'/index.html','utf8'); const bad=[];
const obj=(name)=>{ const m=s.match(new RegExp('const '+name+'=(\\{[^;\\n]*\\});')); if(!m){ bad.push(name+' not found in index.html'); return null; }
  try{ return Function('return '+m[1])(); }catch(e){ bad.push(name+' could not be read: '+e.message); return null; } };
const X=obj('MUTX'), M=obj('MUTRES');
/* Dec 20 2026, Keith: "soften all the twists". These are the softened twist strengths (build 244). A twist may be softer, never stronger. */
const CEIL={swiftSp:1.125, armHp:1.15, armCnt:1, denseCnt:1.1, warpP:0.25};
/* Dec 31 2026, Keith: "Remove ionized bunkered and hardened." No twist may cut a weapon's damage (build 406). */
const GONE=['ionized','hardened','bunkered'];
if(X){ for(const k in CEIL) if(+X[k]>CEIL[k]+1e-9) bad.push(`twist ${k} is ${X[k]}, above the softened ${CEIL[k]}`);
  for(const n in (X.lvHp||{})) if(+X.lvHp[n]>1+1e-9) bad.push(`level ${n} puts x${X.lvHp[n]} extra health on its twist (twist levels get their challenge from LVBAL, never from the twist)`); }
if(M&&Object.keys(M).length) bad.push('a twist cuts weapon damage ('+Object.keys(M).join(', ')+'); Ionized, Hardened and Bunkered were removed in build 406');
{ const mk=s.match(/const MUTK=\[([^\]]*)\]/); if(mk) for(const g of GONE) if(mk[1].indexOf("'"+g+"'")>=0) bad.push('twist '+g+' is back in MUTK (removed in build 406)'); }
if(bad.length){ console.log('GAME RULE BROKEN (see GAME-RULES.md):\n- '+bad.join('\n- ')); process.exit(1); }
console.log('Twist rules OK'); process.exit(0);
