/* Turret bonus skills (build 211): Last Line, Vampire Shot and Elite Hunter keep the old node ids so owned skills carry over, and they no longer scale stats.
   Run: node tests/turret_talents.test.mjs */
import fs from 'fs'; import assert from 'assert';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const a=src.indexOf('const TREE={'), b=src.indexOf('const TNSTAT=');
const TREE=new Function(src.slice(a,b)+'; return TREE;')();
const num=k=>{ const m=src.match(new RegExp('\\b'+k+'=([0-9.]+)')); assert(m,k+' missing'); return +m[1]; };
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('PASS',name); };
const T=TREE.turret, by=id=>T.nodes.find(x=>x.id===id);
t('turret node ids are unchanged, so saves keep owned skills',()=>{
  assert.deepStrictEqual(T.nodes.map(x=>x.id),['pt','px','tx','ap']);
  assert.deepStrictEqual(T.lines,['dmg','rate','pierce']);   /* build 273: Pierce is the third trunk */
});
t('the three bonus skills are Last Line, Vampire Shot and Elite Hunter and scale no stats',()=>{
  assert.strictEqual(by('pt').name,'Last Line'); assert.strictEqual(by('px').name,'Vampire Shot'); assert.strictEqual(by('tx').name,'Elite Hunter');
  for(const id of ['pt','px','tx']){ assert.deepStrictEqual(by(id).eff,{}); assert(by(id).d&&by(id).d.length>10,'needs a description'); }
});
t('the capstone still scales damage and fire rate',()=>{ assert(by('ap').cap&&by('ap').eff.dmg>1&&by('ap').eff.rate<1); });
t('tuning stays in sane bounds',()=>{
  assert(num('CRIT_CAP')<=0.5); assert(num('LL_X')>1&&num('EH_X')>1); assert(num('VS_K')<=0.1,'Vampire Shot heal stays small'); assert(!/VS_CAP|G\.vamp/.test(src),'build 408 (Keith): no per-wave cap on Vampire Shot');
  assert(num('HB_X')===3);
  assert(num('COOL_MIN')>=0.03); assert(num('BULLET_CAP')<=400); assert(num('RICO_X')<=0.25);   /* build 231: Ricochet passes on 25% and never chains */
});
t('Hot Barrel takes the bigger speed boost instead of stacking',()=>{ assert(/hbOn\(\)\?Math\.max\(HB_X,o\):o/.test(src)); });
console.log(n+' passed');
