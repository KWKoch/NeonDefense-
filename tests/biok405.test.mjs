/* Build 405 (Keith, Dec 31 2026: "I'm getting resist from biologicals on the turret that shouldn't be"; Dec 27: "Turret stays generalist"): every biological
   mob and boss takes the turret's full kinetic damage (multiplier 1 or more) at any level, normal or elite, veterans and crusted beetles included.
   Needs jsdom. Run: node tests/biok405.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {R}=B;
const lvl=(n,el)=>{ R.P=R.newP(); R.P.prog={belt:{best:80,sel:n,perf:{},eclr:{},stars:{}}}; R.startLevel(n,'belt',el); const G=R.G; G.enemies.length=0; return G; };
await t('biological mobs and Brood creatures take full turret damage, normal and elite, at every depth', async()=>{
  const bad=[]; const BR={sac:'egg',mite:'hatch',wasp:'dart',cent:'leech',beetle:'brute'};
  for(const n of [16,24,40,60,80]) for(const el of [false,true]){ const G=lvl(n,el);
    for(const ty of ['leech','tender','egg','regen','hatch']){ const e=R.spawn(ty,300,200,{}); if(R.mtOf(e)!=='bio'){ if(n<30) bad.push(ty+' not bio at '+n); continue; } const m=R.turK(e); if(m<1) bad.push(`${ty} L${n}${el?' elite':''} x${m.toFixed(2)}`);
      e.res=Object.assign({},e.res,{k:e.res.k*0.5}); if(R.turK(e)<1) bad.push(ty+' veteran halving'); }
    for(const b in BR){ const e=R.spawn(BR[b],300,200,{brood:b}); if(e.brood!==b) continue; const m=R.turK(e); if(m<1) bad.push(`${b} L${n}${el?' elite':''} x${m.toFixed(2)}`); } }
  assert.deepEqual(bad,[],bad.join('; ')); });
await t('a turret hit on a biological mob takes off its full damage', async()=>{
  const G=lvl(40,false); const e=R.spawn('regen',300,200,{}); e.hp=e.maxhp=1000; e.regen=0; e.res.k=0.3; R.hurtFn(e,10,'k',false,0,'turret'); assert(Math.abs(e.hp-990)<1e-6,'hp '+e.hp); });
await t('the bio bosses take full turret damage', async()=>{
  for(const n of [30,60]){ const G=lvl(n,false); R.startWave(G.NW); for(const ev of G.events) try{ev.fn();}catch(x){} const b=G.enemies.find(e=>e.type==='boss'); assert(b&&R.mtOf(b)==='bio',n+' boss is bio'); assert(R.turK(b)>=1,n+' '+b.bk+' x'+R.turK(b)); } });
await t('mech and mineral mobs keep their kinetic resistance', async()=>{ const G=lvl(40,false); const e=R.spawn('brute',300,200,{}); assert(R.turK(e)<1); const c=R.spawn('chunk',300,200,{}); assert(R.turK(c)<1); });
console.log('biok405: '+n+' passed'); process.exit(0);
