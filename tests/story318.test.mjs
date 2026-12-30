/* Build 318 (Keith, Dec 26 2026): "This is earth year 2099, our recent moon base and subsequent inter galaxy exploration has seemingly caught the attention of
   alien civilizations. We soon realize that after they capture our envoy ship, that their intentions are not peaceful. Defend the moonbase. (also why are
   first mobs asteroids again? We changed that to the green marching mobs) fix that, also fix the plot and cinematics. Including an intuitive walk through
   (touch vs mouse auto detected)". Needs jsdom. Run: node tests/story318.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const d=w.document; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await t('level 1 opens with one row of green marching invaders, no meteors', async()=>{
  R.P.prog={belt:{best:0,sel:1,perf:{},eclr:{},stars:{}}}; R.startLevel(1,'belt',false); const W1=R.buildWave(1,1); const G=R.G; G.enemies.length=0;
  for(const q of W1.ev) q.fn(); assert(G.enemies.length>0&&G.enemies.every(e=>e.type==='invader'&&e.form),'invaders in formation: '+G.enemies.map(e=>e.type).join(','));
  for(let wv=2;wv<=R.G.NW;wv++){ G.enemies.length=0; for(const q of R.buildWave(1,wv).ev) q.fn(); assert(!G.enemies.some(e=>e.type==='rock'),'no meteors on level 1, wave '+wv); }
});
await t('the story is Keith\'s 2099 moon base: the envoy ship is taken, defend the moon base', async()=>{
  const cine=R.CINE.map(c=>c.x).join(' '); assert(/2099/.test(cine)&&/moon base/i.test(cine)&&/envoy/.test(cine)&&/taking it/.test(cine)&&/Defend the city/.test(cine)&&/Camp Armstrong/.test(cine));   /* build 342: Camp Armstrong is a city (Keith: "This is a civilization level outpost") */
  assert(/envoy/.test(R.STORY.belt[1])&&/Camp Armstrong/.test(R.STORY.belt[1]));   /* build 389: level 1 tells the plot, not the formation */ assert(/envoy/.test(R.STORY.belt[40])); assert(/Moon/.test(R.STORY.belt[41]));
  assert(!/Belt still has power|last city in the Belt/.test(cine+R.STORY.intro.join(' ')),'old Belt city story gone');
  for(const k in R.STORY.belt) assert(R.STORY.belt[k].length>10);
});
await t('build 389: all 80 levels, normal and elite, show a story line and none explains mobs, twists or bosses', async()=>{
  const wd=R.WORLDS[0], bad=/heal|armor|health|damage|shield drone|splits|weave|warp in|hatch swarm|latch|regrow|plating|hulls|final wave|boss level|rail|burn unless|grow back|turn away/i;
  for(let n=1;n<=80;n++){ const s=R.STORY.belt[n]; assert(s&&s.length>10&&s.length<=90,'level '+n+' story line');
    for(const el of [false,true]){ const b=R.briefFor(wd,n,el); assert.equal(b,s,'level '+n+(el?' elite':'')+' shows its story line'); assert(!bad.test(b),'level '+n+' explains mechanics: '+b); } }
});
await t('the first-run walkthrough: touch or mouse controls, then live prompts that wait for a slide and three kills, then the line to hold', async()=>{
  w.__forceTeach=true; R.P.tut={v2:1,tour:1}; R.P.prog={belt:{best:0,sel:1,perf:{},eclr:{},stars:{}}};
  R.MAN.ai=false; R.startLevel(1,'belt',false); const G=R.G; G.teachQ=[]; const to=d.getElementById('teachov'); if(to) to.remove(); G.state='playing';
  R.AIM.touch=true; R.coach('run',true); let card=d.querySelector('#coach .ccard'); assert(/Drag, or tap/.test(card.textContent),'touch words'); assert.equal(G.state,'teach','frozen while reading');
  R.coachNext(); assert.equal(G.state,'playing','the try-it step lets the run go on'); card=d.querySelector('#coach .ccard'); assert(/Drag left and right/.test(card.textContent));
  R.AIM.touch=false; await sleep(450); assert(/Move the mouse/.test(d.querySelector('#coach .ccard p').textContent),'words follow the device');
  for(let i=0;i<10;i++){ R.input.active=true; R.input.x=i%2?80:520; await sleep(260); if(R.coachNow().i>1) break; } R.input.active=false;
  G.kills+=3; await sleep(450); assert.equal(R.coachNow().i,3,'advanced after three kills');
  assert.equal(G.state,'teach'); assert(/Hold the line/.test(d.querySelector('#coach .ccard').textContent));
  R.coachNext(); assert.equal(R.coachNow(),null); assert.equal(G.state,'playing'); R.AIM.touch=null;
});
console.log('All '+n+' passed'); process.exit(0);
