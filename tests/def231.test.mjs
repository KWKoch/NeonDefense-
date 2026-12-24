/* Build 231: base defense upgrades (Firebed, Echo Round, Overflow Arc, Permafrost), Wide Slug removed, stronger proximity priority, Ricochet rework.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/def231.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{}; let errs=[], rects=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k==='fillRect') return (x,y,ww,h)=>rects.push({x,y,w:ww,h,f:st.fillStyle}); if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
const save=o=>JSON.stringify(Object.assign({lv:{},cu:Object.fromEntries(["ajet","apush","rico","hull","ozsh","apr","gsl","exe","mburn","recho","larc","cyperm","evo:laser","evo:cryo","evo:rail","evo:mortar","lprism","cyblizz","rult","mortnap"].map(k=>[k,1])),prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));   /* build 234: every gem-locked card unlocked for these tests */
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const run = (w, s) => { const R = w.__rr, G = R.G; for (let i = 0; i < Math.round(s * 60); i++) { if (G.teachQ && G.teachQ.length) G.teachQ = []; const ov = w.document.getElementById('teachov'); if (ov) ov.remove(); if (G.state !== 'playing') G.state = 'playing'; G.pickQ = 0; R.update(1 / 60); } };
const tank = (R, type, x, y) => { const e = R.spawn(type, x, y, { cr: 0 }); e.hp = e.maxhp = 1e6; e.vy = 0; e.vx = 0; return e; };
await t('defense upgrade cards: level 16 up, after wave 5, rare, 3 levels; Wide Slug gone', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr; let G = play(w, 16); G.tools = { mortar: true, rail: true, laser: true, cryo: true }; G.boost.rstun = 1;   /* build 269: Echo Round follows Stun Slug in the rail's Shock line */
  for (const id of ['mburn', 'recho', 'larc', 'cyperm']) { const c = R.CARDBY[id]; assert(c, id); assert.strictEqual(c.max, 3); assert.strictEqual(c.wt, 1.5); G.wave = 5; assert(!R.eligible(c), id + ' not on wave 5'); G.wave = 6; assert(R.eligible(c), id + ' on wave 6'); }
  assert(!R.CARDBY.rwide, 'Wide Slug is gone (build 256)');
  G = play(w, 15); G.tools = { mortar: true }; G.wave = 9; assert(!R.eligible(R.CARDBY.mburn), 'not on level 15');
});
await t('Permafrost lengthens freezes; Overflow Arc jumps on a laser kill', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 16); const f0 = R.cyFrz(); G.boost.cyperm = 2; assert(Math.abs(R.cyFrz() - f0 * 1.5) < 1e-9, 'cyFrz x1.5');
  G.enemies.length = 0; G.boost.larc = 2; const a = R.spawn('rock', 300, 300, { cr: 0 }); a.hp = a.maxhp = 1; const b = tank(R, 'rock', 360, 320); b.res = { k: 1, b: 1, e: 1 };
  R.hurtFn(a, 5, 'e', false, 0, 'laser'); assert(a.dead, 'killed'); assert(Math.abs((1e6 - b.hp) - R.lasDps() * 1.5) < 1e-6, 'arc hit ' + (1e6 - b.hp));
});
await t('Echo Round fires a second slug; Firebed leaves burning patches', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 16); const rnd = w.Math.random;
  const slugs = boost => { const G = play(w, 16); G.tools = { rail: true }; G.boost.recho = boost; G.enemies.length = 0; tank(R, 'brute', 300, 300); const seen = new Set(); for (let i = 0; i < 12 * 60; i++) { run(w, 1 / 60); for (const s of G.rslugs) seen.add(s); } return seen.size; };
  w.Math.random = () => 0.01; const n0 = slugs(0), n3 = slugs(3); w.Math.random = rnd;
  assert(n0 >= 1 && n3 >= n0 * 2 - 1, 'echo doubles slugs ' + n0 + ' -> ' + n3);
  const G2 = play(w, 16); G2.tools = { mortar: true }; G2.boost.mburn = 2; G2.enemies.length = 0; for (let i = 0; i < 4; i++) tank(R, 'rock', 200 + i * 40, 300); let fires = 0;
  for (let i = 0; i < 15 * 60; i++) { run(w, 1 / 60); fires = Math.max(fires, (G2.fires || []).filter(f => f.dur === 3).length); }
  assert(fires >= 1, 'a 3 s burning patch appeared');
});
await t('Ricochet: round glances off at the mirrored angle for 25%, bounces off a wall once', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 16); G.enemies.length = 0; G.bullets.length = 0; G.boost.rico = 1;
  const e = tank(R, 'rock', 300, 300); e.r = 20;
  /* a round coming straight up, hitting the mob's lower-right side at 45 degrees */
  const bx = 300 + 24 * Math.SQRT1_2, by = 300 + 24 * Math.SQRT1_2;
  G.bullets.push({ x: bx, y: by + 2, vx: 0, vy: -800, dmg: 40, pierce: 0, hits: [], sp: 0 });
  for (let i = 0; i < 5 && !G.bullets.some(b => b.rico); i++) R.updateBullets(1 / 600);
  const r = G.bullets.find(b => b.rico); assert(r, 'a ricochet round'); assert(Math.abs(r.dmg - 10) < 1e-9, 'carries 25% ' + r.dmg);
  assert(r.vx > 700 && Math.abs(r.vy) < 100, 'reflects sideways off a 45 degree face ' + r.vx + ',' + r.vy);
  for (let i = 0; i < 120 && !r.rb; i++) R.updateBullets(1 / 120); assert(r.rb === 1 && r.vx < 0 && !r.dead, 'bounced off the right side');
  for (let i = 0; i < 240 && !r.dead; i++) R.updateBullets(1 / 120); assert(r.dead, 'second wall ends it');
  assert(!G.bullets.some(b => b.rico && b !== r), 'the ricochet round does not ricochet again');
});
await t('focus: every base defense goes for the mob closest to the ozone, even mid-field (Keith level 18 screenshot)', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 18); G.enemies.length = 0; G.tools = { laser: true, rail: true, cryo: true, mortar: true };
  const top1 = tank(R, 'brute', 470, 90), top2 = tank(R, 'brute', 520, 60); for (let i = 0; i < 6; i++) tank(R, 'swarm', 100 + 45 * i, 170 + (i % 2) * 40);
  const mid = tank(R, 'brute', 280, 260);   /* well above the 130 px zone: the ozone is at about 430 here */
  assert(!R.nearBase(mid), 'mid is outside the near zone'); assert.strictEqual(R.focusMob(), mid, 'focus is the lowest mob');
  G.las = { e: top1, t: 2 }; G.lasT = 0; run(w, 0.1); assert.strictEqual(G.las && G.las.e, mid, 'laser leaves the top ship for the lowest');
  const rf = R.typeFocus('k'), a = R.railAim(), o = R.defPos('rail'), want = Math.atan2(rf.x - o.x, (o.y - 18) - rf.y); assert(Math.abs(a - want) < 0.25, 'rail aims at its focus ' + a + ' ' + want);   /* build 245: within 60 px of the lowest mob the railgun takes the one weakest to kinetic damage (the brute resists it) */
  assert(rf === mid || (R.ozY(mid.x) - mid.y) + 60 >= (R.ozY(rf.x) - rf.y), 'rail focus stays within the proximity window');
  /* a shot already in flight at it counts as covered, so clear those to see where the next shot goes */ mid.cy = null; G.cyb = []; G.cyj = []; G.cyc = []; G.shells = []; const p = R.cryoAim(); assert(p && Math.hypot(p.x - mid.x, p.y - mid.y) <= R.cyR(), 'cryo cloud covers the lowest (radius ' + R.cyR() + ') ' + JSON.stringify(p));
  G.mort = 2; G.amT = 0; const n0 = (G.shells || []).length; R.autoMortar(0.3); const sh = (G.shells || [])[n0]; assert(sh, 'mortar fires');   /* build 245 (Keith: "aoe weapons do their best to focus on groups"): with nothing near the base, a group of six beats one brute mid-field */
  G.shells = []; G.mort = 2; G.amT = 0; mid.y = R.ozY(mid.x) - 60; R.autoMortar(0.3); const sh2 = G.shells[0]; assert(sh2 && Math.hypot(sh2.tx - mid.x, sh2.ty - mid.y) < 80, 'once the brute is near the base the mortar shells it ' + JSON.stringify(sh2 && { x: sh2.tx, y: sh2.ty }));
  const ship = tank(R, 'dart', 100, 200); ship.park = 1; assert.strictEqual(R.focusMob(), ship, 'a ship firing from the line comes first');
  run(w, 0.05); assert.strictEqual(G.las.e, ship, 'laser switches to the firing ship');
  const low = tank(R, 'rock', 400, 300); run(w, 0.05); assert.strictEqual(G.las.e, ship, 'stays on the firing ship');
});
await t('Reinforced Base card: +15% base health per pick, healed, 3 picks', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 3); const c = R.CARDBY.hull; assert(R.eligible(c)); G.hp = 100;
  R.applyCard(c); assert.strictEqual(G.maxHp, 144); assert.strictEqual(G.hp, 119); R.applyCard(c); R.applyCard(c); assert.strictEqual(G.maxHp, 182); assert(!R.eligible(c));
});
process.exit(0);
