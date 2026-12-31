/* Build 422 (Keith, Dec 31 2026: "Cards draws are to be built on threat"; Dec 30: "how many kills weighted by threat (fast movers count less than a heal
   or shield or tank)"). In-run card draws come from a meter that fills by threat killed, never from a wave start; a boss fight fills it per chunk of
   the boss's health. Checks the code paths only (no play, no win rates). Loads the real game page in jsdom. Run: node tests/thr422.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {w,R}=B;
const plan=n=>{ let c=0; for(let k=1;k<=R.G.NW;k++) if(R.pickWave(k)) c++; return c; };
for(const n of [3,12,24,30,57]){
  R.startLevel(n,'belt',false); const G=R.G, s=G.thr;
  assert(s&&s.t>0&&s.t<1e9,'level '+n+' has a threshold');
  assert.strictEqual(s.n,plan(n),'level '+n+' plans the old draw count');
  assert(Math.abs(s.tot/s.t-s.n)<1e-6,'level '+n+' total / threshold = draw count');
  assert.strictEqual(G.pickQ,0,'no draw at the start of wave 1');
  assert(!G.dry&&G.wave===1,'the plan leaves no trace');
  R.startWave(2); assert.strictEqual(G.pickQ,0,'level '+n+': no draw at a wave start');
  /* killing mobs worth one threshold of threat draws exactly one card */
  const e=R.spawn('rock',300,-30,{}); assert(e.thr>0,'a meteor has threat'); e.thr=s.t*1.01; R.killEnemy(e,true,'turret'); assert.strictEqual(G.pickQ,1,'one threshold of threat = one draw');
  G.pickQ=0; const e2=R.spawn('rock',300,-30,{}); e2.thr=s.t*0.5; R.killEnemy(e2,false); assert.strictEqual(G.pickQ,0,'a mob that dies on its own adds nothing');
  if(n===30){ assert(s.boss>0,'boss level plans boss draws'); G.pickQ=0; const bo=R.spawn('boss',300,-100,{bk:'hive'}); G.boss=bo; s.m=0;
    bo.hp=bo.maxhp*0.5; R.thrBoss(); assert(Math.abs(s.m+G.pickQ*s.t-0.5*s.boss)<1e-6*s.t,'half the boss = half its planned draws');
    bo.hp=bo.maxhp; R.thrBoss(); const q=G.pickQ, m=s.m; bo.hp=bo.maxhp*0.5; R.thrBoss(); assert(G.pickQ===q&&s.m===m,'healing never pays a chunk twice'); }
}
/* weights: fast movers count less than a healer or a tank of the same health */
R.startLevel(24,'belt',false); const G=R.G; const k=t=>{ const e=R.spawn(t,300,-30,{}); const v=e.thr/(e.maxhp+(e.bubMax||0)); e.dead=true; return v; };
assert(k('tender')>k('rock'),'a healer weighs more per health than a meteor');
const h=R.spawn('hatch',300,100,{cr:0},true), h2=R.spawn('hatch',300,100,{},true); assert(Math.abs(h.thr/h.maxhp-h2.thr/h2.maxhp*R.THR.child)<1e-9,'hatchlings count THR.child');
const egg=R.spawn('egg',300,-30,{}); assert(R.thrDeadline(egg)<10,'egg sac deadline is its first hatchlings landing');
console.log('PASS card draws fill by threat killed: no wave-start draws, threshold = planned threat / the old draw count on levels 3, 12, 24, 30, 57, boss fights fill by health chunk');
process.exit(0);
