/* Phase 0 of the Neon Defense balance plan (Keith, Dec 23 2026: "Start Phase 0"). Locks every level's toughness as it is today, so nothing moves by
   accident while the per-level multipliers are folded into one curve (Phase 5). For each Belt level, normal and elite: the mob health scale (G.hpS),
   the wave count, the mob speed scale and the level's budget scale (G.bm). A change that is meant to move a level rewrites the lock on purpose:
   node tests/toughness-lock.test.mjs --write   (then commit tests/sim/toughness-lock.json with the change and say why).
   Needs jsdom. Run: node tests/toughness-lock.test.mjs */
import fs from 'fs'; import assert from 'assert';
import { REPO, boot } from './sim/lib.mjs';
const FILE=REPO+'/tests/sim/toughness-lock.json';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {R}=B; const now={};
for(let n=1;n<=25;n++) for(const el of [false,true]){ R.startLevel(n,'belt',el); const G=R.G;
  now[(el?'elite ':'')+n]={hpS:+G.hpS.toFixed(4),waves:G.NW,speed:+G.spS.toFixed(4),bm:+(G.bm||0).toFixed(4)}; }
if(process.argv.includes('--write')){ fs.writeFileSync(FILE,JSON.stringify(now,null,1)+'\n'); console.log('wrote',FILE); process.exit(0); }
const lock=JSON.parse(fs.readFileSync(FILE,'utf8')), moved=[];
for(const k of Object.keys(lock)) for(const f of ['hpS','waves','speed','bm']){ const a=lock[k][f], b=(now[k]||{})[f]; if(Math.abs(a-b)>Math.max(1e-3,Math.abs(a)*1e-4)) moved.push(`level ${k} ${f} ${a} -> ${b}`); }
assert.deepEqual(moved,[],'Level toughness moved: '+moved.slice(0,8).join('; ')+'. If that was meant, rewrite the lock with --write and say why in the commit.');
console.log('All 1 passed ('+Object.keys(lock).length+' level settings locked)'); process.exit(0);
