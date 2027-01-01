/* Build 337 (Keith, Dec 27 2026): four mob types (bio, mech, geo, ethereal), no factions, a job for each weapon by mob type, versions per type and three
   mixes, and an 80-level map of crowd or heavy levels with a lead and a second type. "That's the whole point of all the diff mob types. To make the player
   think. Not jus damage focus." Needs jsdom. Run: node tests/types337.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const TYPES=['bio','mech','mineral','eth'];
const lvl=n=>{ R.startLevel(n,'belt',false); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; return G; };
await t('every mob, creature and boss has one of the four types', async()=>{
  lvl(40); for(const k in R.MOB){ const e=R.spawn(k,100,100,{cr:0}); assert(TYPES.includes(R.mtOf(e)),k+' '+R.mtOf(e)); }
  for(const bk of Object.keys(R.BOSS_NAME)){ const e=R.spawn('boss',200,100,{bk:bk,cr:0}); assert(TYPES.includes(R.mtOf(e)),bk); }
  for(const b of ['sac','mite','wasp','cent','beetle','ray','jelly','shard']) assert(TYPES.includes(R.mtOf({type:'rock',brood:b})),b);
});
await t('no factions: no Brood, Reaver, Infested or faction in the story, names or level titles', async()=>{
  const txt=JSON.stringify([R.STORY,R.BOSS_NAME,Object.values(R.MOB).map(m=>m.name),R.WORLDS[0].sub,[...Array(80)].map((_,i)=>R.profileFor(R.WORLDS[0],i+1,false).name)]);
  for(const word of ['Brood','Reaver','Infested','faction']) assert(txt.indexOf(word)<0,word);
  for(let n=61;n<=70;n++){ const G=lvl(n); for(const k of G.prof.roster){ const e=R.spawn(k,100,-20); assert(!e.inf,'infested '+k+' on '+n); } }
});
await t('the level map (build 342): each chapter has its type theme in Keith\'s order, a level leads with one of its chapter\'s types, crowd on odd levels, heavy on even ones, every type leads somewhere', async()=>{
  assert.equal(JSON.stringify(R.CH_NAME),JSON.stringify(['Envoy Lost','Shattered Sky','The Seeding','Dark Side','Ghost Signal','Overgrowth','The Ring','Sovereign']));
  assert.equal(JSON.stringify(R.CH_THEME),JSON.stringify({1:['mech'],2:['mech','mineral'],3:['bio','mech'],4:['mineral','bio'],5:['eth','mech'],6:['eth','bio'],7:['eth','mineral','bio'],8:['mech','mineral','bio','eth']}));
  const leads={};
  for(let n=6;n<=80;n++){ const v=R.lvType(n); assert(v.set.includes(v.l)&&v.set.includes(v.s)&&(v.set.length===1||v.l!==v.s),'level '+n); leads[v.l]=(leads[v.l]||0)+1;
    assert.equal(v.c,n%10===0?0:n%2?1:-1,'level '+n+' crowd or heavy');
    const ro=R.profileFor(R.WORLDS[0],n,false).roster; assert(ro.some(k=>R.rosterType(k,n)===v.l),'level '+n+' has a '+v.l+' mob: '+ro); }
  for(const ty of TYPES) assert(leads[ty]>=10,ty+' leads '+leads[ty]+' levels');
  assert.equal(R.lvType(3).c,0); assert.equal(R.lvType(40).c,0);
});
await t('crowd levels bring lighter mobs, heavy levels tougher ones', async()=>{
  const hp=n=>{ lvl(n); return R.spawn('rock',100,-20).maxhp/R.LVBAL[n]; };
  const c=R.CRW; assert(c[1].h<1&&c[-1].h>1&&c[1].n>1&&c[-1].n<1);
  R.LVBAL[33]=R.LVBAL[34]=1; const a=hp(33), b=hp(34); assert(b/a>1.6,'heavy/crowd health '+(b/a).toFixed(2));
});
await t('each weapon has a job: a wrong matchup is near-useless but never immune, bosses feel half of it', async()=>{
  const G=lvl(40); const X=R.MT_X;   /* a boss level: neither crowd nor heavy */
  for(const ty of TYPES) for(const wpn of ['turret','mortar','laser','cryo','rail']){ const m=X[ty][wpn]; assert(m>=0.25&&m<=1,ty+' '+wpn+' '+m+' (build 340: nothing above 1.0)'); }
  for(const ty of TYPES) assert(Object.values(X[ty]).some(m=>m<=0.5)||ty==='mech',ty+' has a near-useless weapon');
  const rock=R.spawn('rock',100,100,{cr:0}); assert.equal(R.mtOf(rock),'mineral'); assert(Math.abs(R.mtMul(rock,'laser')-0.25)<1e-9); assert(Math.abs(R.mtMul(rock,'laser-ignite')-0.25)<1e-9);
  const ph=R.spawn('phantom',100,100,{cr:0}); assert(R.mtMul(ph,'turret')<=0.5&&R.mtMul(ph,'mortar')<=0.25&&R.mtMul(ph,'cryo')===1);
  const hv=R.spawn('boss',200,100,{bk:'hive',cr:0}); assert(Math.abs(R.mtMul(hv,'cryo')-(1-(1-0.25)*0.5))<1e-9,'boss halves it');
  const hb=R.spawn('boss',200,100,{bk:'haul',cr:0}); assert.equal(R.mtOf(hb),'mech','build 345: the Hauler is a ship'); assert.equal(R.mtMul(hb,'laser'),1,'laser hits the Hauler ship at full strength');
  lvl(3); const r3=R.spawn('rock',100,100,{cr:0}); assert.equal(R.mtMul(r3,'laser'),1,'levels 1-5 have no matchups yet');
});
await t('versions lift their own type and mixes add the other weapon\'s effect', async()=>{
  const G=lvl(40); R.P.ver={}; R.VER_ON=true;   /* build 372: versions are off in play; the mechanics stay tested for the earn-or-buy plan */
  const rock=R.spawn('rock',100,100,{cr:0}), inv=R.spawn('invader',100,100,{cr:0});
  R.P.ver={laser:'lg'}; assert.equal(R.mtMul(rock,'laser'),1,'Drill Beam cancels the penalty, no bonus'); assert.equal(R.mtMul(inv,'laser'),1,'no cost off type');
  R.P.ver={laser:'lx'}; inv.chl=0; R.hurt(inv,0.5,'e',true,0,'laser'); assert(inv.chl>0,'Frost Beam chills');
  R.P.ver={mortar:'mx'}; const sw=R.spawn('swarm',100,100,{cr:0}); R.hurt(sw,0.1,'b',false,0,'mortar'); assert(sw.chl>=1.5,'Frost Shells chill');
  R.P.ver={rail:'rx'}; const br=R.spawn('brute',100,100,{cr:0}); R.hurt(br,5,'k',false,0,'rail'); assert(br.ign&&br.ign.dps>0,'Burning Slug burns');
  R.VER_ON=false; R.P.ver={laser:'lg'}; const r2=R.spawn('rock',100,100,{cr:0}); assert(R.mtMul(r2,'laser')<1,'build 372: a saved version does nothing while versions are off');
  R.P.ver={};
});
await t('the loadout screen shows the level\'s kind and types, and no versions row (build 372, Keith: "Get rid of them")', async()=>{
  const P=R.P; P.wown=Object.assign({},P.wown,{laser:1}); P.en=99; P.prog={belt:{best:20,sel:21,perf:{},eclr:{},stars:{}}};
  for(const x of R.loadout().slice()) R.toggleEquip(x); R.toggleEquip('laser');
  R.preOpen(21,false,false); const el=w.document.getElementById('pre'); assert(el&&!el.hidden,'loadout open');
  assert(/The Seeding/.test(el.textContent)&&/Crowd level/.test(el.textContent)&&/Bio/.test(el.textContent)&&/Mech/.test(el.textContent),el.textContent.slice(0,200));
  assert(!el.querySelector('[data-p="ver"]')&&!/Versions|Standard/.test(el.textContent),'no versions row on the loadout screen');
  R.preClose(); R.P.ver={}; assert.deepStrictEqual(errs,[]);
});
await t('build 342: every level 6-80 rosters only its chapter\'s types, with at least two lead mobs', async()=>{
  lvl(6); for(let n=6;n<=80;n++){ const t=R.lvType(n), ro=R.profileFor(R.WORLDS[0],n,false).roster, ty=ro.map(k=>R.rosterType(k,n));
    assert(ty.every(c=>t.set.includes(c)),'L'+n+' '+ro.join(',')+' '+ty.join(',')); assert(ty.filter(c=>c===t.l).length>=Math.min(2,ty.length),'L'+n+' lead '+ty.join(',')); }
});
await t('build 340: five lanes, nothing above 1.0, mortar weak on armor and lone targets, mods only cancel a penalty', async()=>{
  const G=lvl(44); R.P.ver={};
  for(const ty in R.MT_X) for(const w2 in R.MT_X[ty]) assert(R.MT_X[ty][w2]<=1);
  assert.deepStrictEqual(Object.keys(R.CRW_W),[],'no crowd or heavy damage factors');
  const br=R.spawn('brute',100,100,{cr:0}); assert(R.isArmored(br)); assert(Math.abs(R.mtMul(br,'mortar')-R.MT_ARM/Math.max(1,br.res.b))<1e-9,'a quarter on armor'); assert.equal(R.mtMul(br,'rail'),1);
  br.ncT=G.time+5; assert.equal(R.mtMul(br,'mortar'),1,'Nutcracker cancels it');
  const ph=R.spawn('phantom',100,100,{cr:0}); R.VER_ON=true; R.P.ver={mortar:'me'}; assert.equal(R.mtMul(ph,'mortar'),1,'Ion Shells cancel it'); R.P.ver={}; R.VER_ON=false;
  G.enemies.length=0; const a=R.spawn('rock',300,300,{cr:0}); a.vy=0; a.hp=a.maxhp=1e6; R.blast(300,300,60,100,0,'mortar'); const lone=1e6-a.hp;
  const b2=R.spawn('rock',305,300,{cr:0}), c2=R.spawn('rock',295,300,{cr:0}); for(const e of [b2,c2]){ e.vy=0; e.hp=e.maxhp=1e6; } a.hp=1e6; R.blast(300,300,60,100,0,'mortar'); const crowd=1e6-a.hp;
  assert(Math.abs(lone/crowd-1)<0.02,'build 425: a mortar shell does the same to a lone mob as to each mob of a group '+(lone/crowd).toFixed(2)); assert.equal(R.LONE_X,1/3,'cryo keeps a third');
  { for(const e of [a,b2,c2]) e.hp=1e6; b2.x=300+50; R.blast(300,300,60,100,0,'mortar'); assert(Math.abs((1e6-b2.hp)-(1e6-a.hp))<1e-6,'build 425: no drop-off toward the blast edge'); }
  assert.equal(R.lvType(15).ch,2); assert(R.lvType(15).set.includes('mech'),'chapter 2 has mech');
});
console.log('All '+n+' passed'); process.exit(0);
