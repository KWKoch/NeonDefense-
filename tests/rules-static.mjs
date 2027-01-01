/* Keith's no-twist rule, checked straight from index.html with no packages, so bump.sh can refuse to make a build that breaks it.
   See GAME-RULES.md. Run: node tests/rules-static.mjs */
import fs from 'fs';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const s=fs.readFileSync(REPO+'/index.html','utf8'); const bad=[];
const obj=(name)=>{ const m=s.match(new RegExp('const '+name+'=(\\{[^;\\n]*\\});')); if(!m){ bad.push(name+' not found in index.html'); return null; }
  try{ return Function('return '+m[1])(); }catch(e){ bad.push(name+' could not be read: '+e.message); return null; } };
/* Jan 1 2027, Keith: "remove all 4, but we are going to utilize warp as a mob mechanic" (build 424). Dec 31 2026 he had removed Ionized, Hardened and
   Bunkered (build 406). Neon has no level twists: no twist names, no twist effects, no twist that cuts weapon damage. */
for(const name of ['MUTS','MUTX','MUTRES']){ const o=obj(name); if(o&&Object.keys(o).length) bad.push(name+' is not empty ('+Object.keys(o).join(', ')+'); Neon has no level twists (build 424)'); }
{ const mk=s.match(/const MUTK=\[([^\]]*)\]/); if(mk&&mk[1].trim()) bad.push('MUTK lists twists ('+mk[1]+'); Neon has no level twists (build 424)'); }
if(/const MUT_ROLL=/.test(s)) bad.push('MUT_ROLL is back: a level could roll a twist (removed in build 424)');
if(bad.length){ console.log('GAME RULE BROKEN (see GAME-RULES.md):\n- '+bad.join('\n- ')); process.exit(1); }
console.log('No-twist rule OK'); process.exit(0);
