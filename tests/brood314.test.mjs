/* Build 314 (Keith, Dec 26 2026: "Don't make a one to one of each faction (shield drones/phantoms) find a new mechanic for the new faction. Centipedes can
   actually impact the turrets speed of slew and it's fire rate", then "build them"; ice shard "only after damage", 1.5% a step, "only to 125pct").
   Each Brood creature's own mechanic. Needs jsdom. Run: node tests/brood314.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const lvl=k=>{ R.P.world='belt'; R.P.prog={belt:{best:80,sel:k,perf:{},eclr:{},stars:{}}};
  R.startLevel(k,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.waveT=-1e9; return G; };
const step=s=>{ for(let i=0;i<Math.round(s*30);i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.updateEnemies(1/30); } };
const tough=e=>{ e.hp=e.maxhp=1e6; e.regen=0; return e; };

await t('the numbers: ice shard 1.5% every 4 s up to 125% (Keith), the rest first guesses', async()=>{
  assert.equal(R.BM.shardGrow,0.015); assert.equal(R.BM.shardT,4); assert.equal(R.BM.shardCap,1.25);
  assert.equal(R.BM.centSlide,0.6); assert.equal(R.BM.centRate,0.75); assert.equal(R.BM.centMax,2); assert.equal(R.BM.miteSlow,0.1); assert.equal(R.BM.miteMax,5);
});
await t('a centipede crawls onto the turret, slows its slide and fire rate (two stack), never drains the city, and drops off on its own', async()=>{
  const G=lvl(45); R.MAN.ai=true; const hp0=G.hp;
  const c=tough(R.spawn('leech',R.T.x+60,R.ozY(R.T.x)-10,{brood:true})); assert.equal(c.brood,'cent');
  step(4); assert(c.onT,'on the turret'); assert.equal(R.centOn(),1); assert(Math.abs(R.centSlideK()-0.6)<1e-9); assert(Math.abs(R.centRateK()-0.75)<1e-9);
  assert.equal(G.hp,hp0,'no drain');
  R.T.cool=0; R.fire(null); const slow=R.T.cool; R.T.cool=0; const c2=tough(R.spawn('leech',R.T.x,R.TY()-30,{brood:true})); step(1); assert(c2.onT);
  assert(Math.abs(R.centRateK()-0.5625)<1e-9,'two stack');
  c2.dead=true; R.T.cool=0; R.fire(null); assert(Math.abs(slow-R.T.cool)<1e-9||R.T.cool<=slow);
  const b={x:c.x,y:c.y,vx:0,vy:-640,dmg:1e9,pierce:0,hits:[],sp:0}; G.bullets=[b]; R.updateBullets(1/60); assert(!c.dead,'the turret cannot shoot it');
  step(R.BM.centHold+0.5); assert(c.dead,'shaken off after '+R.BM.centHold+' s'); assert.equal(R.centOn(),0);
});
await t('mortar damage or heat knocks a centipede off the turret', async()=>{
  const G=lvl(45); const c=tough(R.spawn('leech',R.T.x,R.TY()-20,{brood:true})); step(1); assert(c.onT);
  R.hurt(c,1,'b',false,0,'mortar'); assert(c.dead,'mortar');
  const d=tough(R.spawn('leech',R.T.x,R.TY()-20,{brood:true})); step(1); assert(d.onT); R.hurt(d,1,'e',true,0,'laser-ignite'); assert(d.dead,'burning');
});
await t('a spore sac bursts into a cloud that halves turret rounds inside it; heat burns the cloud away; it never hatches', async()=>{
  const G=lvl(45); const s=tough(R.spawn('egg',200,200,{brood:true})); assert.equal(s.brood,'sac');
  step(6); assert(!G.enemies.some(e=>e.type==='hatch'&&!e.dead),'no hatchlings');
  R.killEnemy(s,true,'turret'); assert.equal(G.spores.length,1); assert(R.inSpore(s.x,s.y));
  const b={x:s.x,y:s.y+20,vx:0,vy:-600,dmg:0,pierce:0,hits:[],sp:0}, b2={x:520,y:s.y+20,vx:0,vy:-600,dmg:0,pierce:0,hits:[],sp:0}; G.bullets=[b,b2]; R.updateBullets(0.01);
  assert(Math.abs((s.y+20-b.y)-3)<1e-6,'half speed in the cloud'); assert(Math.abs((s.y+20-b2.y)-6)<1e-6,'full speed outside');
  const m=tough(R.spawn('rock',s.x,s.y)); R.hurt(m,1,'e',true,0,'laser-ignite'); R.bmTick(1/30); assert.equal(G.spores.length,0,'heat burns it away');
  const s2=tough(R.spawn('egg',300,R.BM.sporeY-5,{brood:true})); s2.vy=40; step(1); assert(s2.dead&&G.spores.length===1,'bursts by itself low in the field');
});
await t('a ring mite that reaches the city slows every base defense recharge and does no damage; heat burns them off', async()=>{
  const G=lvl(45); const hp0=G.hp;
  for(let k=0;k<7;k++){ const m=R.spawn('swarm',100+k*40,R.ozY(300)+20,{brood:true}); assert.equal(m.brood,'mite'); m.vy=200; }
  step(4); assert.equal(G.hp,hp0,'no damage'); assert.equal(G.mites.length,5,'up to five');
  assert(Math.abs(R.bdK()-1/1.5)<1e-9);
  const m=tough(R.spawn('rock',300,300)); R.hurt(m,1,'e',false,0,'laser'); assert.equal(G.mites.length,4,'heat burns one off');
  R.hurt(m,1,'e',false,0,'laser'); assert.equal(G.mites.length,4,'one a second');
  G.time+=R.BM.miteT+1; R.bmTick(1/30); assert.equal(G.mites.length,0,'they fall off in time');
});
await t('a wasp dodges once when the turret lines up under it, then not for a while', async()=>{
  const G=lvl(45); const a=tough(R.spawn('dart',R.T.x,200,{brood:true})); assert.equal(a.brood,'wasp'); a.vy=0;
  const x0=a.x; step(0.4); assert(Math.abs(a.x-x0)>=R.BM.waspHop[0]-25,'dodged '+(a.x-x0));
  a.x=R.T.x; const x1=a.x; step(0.2); assert(Math.abs(a.x-x1)<20,'no second dodge so soon');
});
await t('a glide ray formation swaps a hurt front ray for a fresh one behind it', async()=>{
  const G=lvl(45); const f={ox:100,oy:60,dir:1,vx:10,n0:2,rush:1,bt:0};
  const back=tough(R.spawn('invader',0,0,{brood:true,form:f,col:0,row:0})), front=tough(R.spawn('invader',0,0,{brood:true,form:f,col:0,row:1})); assert.equal(front.brood,'ray');
  front.hp=front.maxhp*0.3; step(1/30*2); assert.equal(front.row,0,'hurt ray moved back'); assert.equal(back.row,1,'fresh ray to the front');
});
await t('a lantern jelly links nearby Brood so a hit is shared, and does not heal', async()=>{
  const G=lvl(45); const j=tough(R.spawn('tender',300,200,{brood:true})); assert.equal(j.brood,'jelly');
  const a=tough(R.spawn('swarm',330,210,{brood:true})), b=tough(R.spawn('dart',280,230,{brood:true})); a.vy=b.vy=j.vy=0;
  step(0.1); assert.equal(R.jellyGroup(a).length,3);
  const d=100*R.mtMul(a,'turret');   /* build 337: the turret's matchup on the mob it hit */
  R.hurt(a,300,'k',false,1,'turret'); assert(Math.abs((1e6-a.hp)-d)<1e-6&&Math.abs((1e6-j.hp)-d)<1e-6&&Math.abs((1e6-b.hp)-d)<1e-6,'shared evenly');
  const hp=a.hp; step(3); assert(a.hp<=hp+1e-9,'no healing');
  j.dead=true; assert.equal(R.jellyGroup(a),null,'link breaks with the jelly');
});
await t('an ice shard grows only after it is hit, 1.5% of its start every 4 s, up to 125%', async()=>{
  const G=lvl(45); const s=R.spawn('rock',200,150,{brood:true}); assert.equal(s.brood,'shard'); s.vy=0; s.regen=0; let h0=s.maxhp;
  step(9); assert.equal(s.maxhp,h0,'no growth before a hit');
  s.hp=s.maxhp=h0=1000; s.lh=G.time; s.hp0=undefined; step(4.05); assert(Math.abs(s.maxhp-1015)<1e-6,'grew '+s.maxhp);
  step(4*25); assert(Math.abs(s.maxhp-1250)<1e-6,'capped at 125%: '+s.maxhp);
});
await t('a crust beetle spills ring mites when its crust cracks', async()=>{
  const G=lvl(45); const b=R.spawn('brute',300,150,{brood:true}); assert.equal(b.brood,'beetle'); assert(b.crust); b.vy=0; b.regen=0;
  b.hp=b.maxhp*0.4; for(let i=0;i<3;i++){ G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; R.update(1/30); }
  const mites=G.enemies.filter(e=>!e.dead&&e.brood==='mite'); assert.equal(mites.length,R.BM.beetleMites);
});
await t('the Brood teach cards describe their own mechanics', async()=>{
  assert(/turret/.test(R.BRD_INFO.cent.note)&&/spore cloud/.test(R.BRD_INFO.sac.note)&&/recharge/.test(R.BRD_INFO.mite.note)&&/dodges/.test(R.BRD_INFO.wasp.note));
  assert(/swap/.test(R.BRD_INFO.ray.note)&&/share/.test(R.BRD_INFO.jelly.note)&&/grows/.test(R.BRD_INFO.shard.note)&&/mites/.test(R.BRD_INFO.beetle.note));
});
await t('build 315: a crust beetle or wasp that reaches the city lands on a rooftop above the turret and bites until killed; three at most', async()=>{
  const G=lvl(50); const hp0=G.hp=G.maxHp=1e6;
  const b=tough(R.spawn('brute',150,R.perchY(150)-30,{brood:true})); b.vy=80; b.crust=0;
  step(1); assert(b.perch&&!b.dead,'landed'); assert(Math.abs(b.y-R.perchY(b.x))<1e-6); assert(b.y<R.TY()-24,'above the barrels');
  const d0=b.dmg; step(4.05); assert(Math.abs((hp0-G.hp)-2*d0*0.2)<1e-6,'two bites in 4 s: '+(hp0-G.hp));
  const x0=b.x; step(1); assert.equal(b.x,x0,'stays put');
  const bl={x:b.x,y:R.TY()-24,vx:0,vy:-640,dmg:1e9,pierce:0,hits:[],sp:0}; G.bullets=[bl]; R.updateBullets(1/60); assert(b.dead,'the turret shoots it');
  const a=tough(R.spawn('dart',300,R.perchY(300)-20,{brood:true})); a.vy=60; step(1); assert(a.perch,'a wasp lands too');
  const h1=G.hp; step(2.02); assert(Math.abs((h1-G.hp)-2*a.dmg*0.1)<1e-6,'stings each second');
  for(const x of [100,200,400]){ const q=tough(R.spawn('brute',x,R.perchY(x)-10,{brood:true})); q.vy=60; q.crust=0; } step(1);
  assert.equal(R.perchedN(),3,'three on the city at most');
});
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
