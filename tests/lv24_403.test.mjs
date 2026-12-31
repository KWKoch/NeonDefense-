/* Build 403 (Keith, Dec 31 2026: the turret "Seems in effective against all mobs on 24", then "Smooth level 24"): level 24's health band halved from 0.477
   to LV24_BAND, so its mobs keep about half of their old health and stay heavier than on levels 23 and 25. Needs jsdom. Run: node tests/lv24_403.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {R}=B;
const hpOf=(lv,type)=>{ R.P=R.newP(); R.P.world='belt'; R.P.prog={belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}; R.startLevel(lv,'belt',false); const G=R.G; G.mut=null; G.mutHp=1; G.enemies.length=0; return R.spawn(type,300,200,{}).hp; };
await t('level 24 band is half the old 0.477', async()=>{ assert(Math.abs(R.LV24_BAND-0.477/2)<0.001); assert.equal(R.LVBAL[24],R.LV24_BAND); });
await t('level 24 mobs stay heavier than on 23 and 25', async()=>{
  for(const ty of ['chunk','tender','shield','egg']){ const a=hpOf(23,ty), b=hpOf(24,ty), c=hpOf(25,ty); assert(b>a&&b>c,ty+': '+a+' / '+b+' / '+c); } });
console.log('lv24_403: '+n+' passed'); process.exit(0);
