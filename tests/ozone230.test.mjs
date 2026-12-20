/* Build 230: ships stop at the ozone and fire, base defenses focus mobs near the base, Ozone Shield card from level 16, latchers drain half as fast, base health 125.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/ozone230.test.mjs */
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
const step = (R, s) => { const G = R.G; G.teachQ = []; for (const o of R.G.__doc ? [] : []) {} const ov = globalThis.__w && globalThis.__w.document.getElementById('teachov'); if (ov) ov.remove(); G.state = 'playing'; for (let i = 0; i < Math.round(s * 60); i++) R.update(1 / 60); };
await t('base health is 125 (was 100)', async () => {
  const w = globalThis.__w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 3);
  assert.strictEqual(R.ST.armor(0), 125); assert.strictEqual(G.maxHp, 125);
});
await t('a latched latcher drains 0.15x its damage per second (was 0.3x)', async () => {
  const w = globalThis.__w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 21); G.tools = {};
  const e = R.spawn('leech', 300, R.ozY(300) - 30, { cr: 0 }); e.hp = e.maxhp = 1e6; step(R, 1.5);
  assert(e.latched, 'latched'); const h0 = G.hp; step(R, 2); const per = (h0 - G.hp) / 2;
  assert(Math.abs(per - e.dmg * 0.15) < e.dmg * 0.02, 'drain ' + per + ' vs ' + e.dmg * 0.15);
});
await t('spaceships stop above the ozone and fire; hard hitters fire slower', async () => {
  const w = globalThis.__w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 18); G.tools = {}; G.maxHp = G.hp = 1e6;
  for (const ty of ['dart', 'swarm', 'shield', 'phantom', 'brute', 'drop']) {
    G.enemies.length = 0; const e = R.spawn(ty, 300, R.ozY(300) - 60, { cr: 0 }); e.hp = e.maxhp = 1e7; e.dc = 0;
    const h0 = G.hp; step(R, 1.5 + R.shipGap(ty) * 2);
    assert(!e.dead && !e.oz, ty + ' did not cross the ozone'); assert(Math.abs(e.y - R.shipY(e)) < 0.01, ty + ' parked at the line');
    assert(G.hp < h0, ty + ' shot the base');
  }
  assert(R.shipGap('swarm') < R.shipGap('dart') && R.shipGap('dart') < R.shipGap('shield') && R.shipGap('shield') < R.shipGap('brute'), 'gap grows with damage');
  assert.strictEqual(R.shipGap('dart'), 3); assert.strictEqual(R.shipGap('brute'), 7.75);
  // meteors still fall through
  G.enemies.length = 0; const r = R.spawn('rock', 300, R.ozY(300) - 30, { cr: 0 }); r.hp = r.maxhp = 1e7; r.vy = 200; step(R, 3); assert(r.dead || r.oz, 'rock still crosses');
});
await t('invader formations stop at the ozone and the bottom row fires', async () => {
  const w = globalThis.__w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 6); G.tools = {}; G.maxHp = G.hp = 1e6;
  const f = { ox: 100, oy: 300, dir: 1, vx: 20 };
  const ms = []; for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) { const e = R.spawn('invader', 100 + col * 56, 300 + row * 50, { cr: 0 }); e.form = f; e.row = row; e.col = col; e.hp = e.maxhp = 1e7; ms.push(e); }

  const h0 = G.hp; step(R, 25);
  assert(f.park, 'formation parked'); assert(ms.every(e => !e.dead && e.y < R.ozY(e.x)), 'no invader crossed'); assert(G.hp < h0, 'bottom row fired');
});
await t('Ozone Shield card: offered on any level once unlocked (build 247), one pick raises the shield', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr; let G = play(w, 15); const c = R.CARDBY.ozsh;
  assert(R.eligible(c), 'on level 15 too (build 247 dropped the level 16 lock)'); G = play(w, 2); assert(R.eligible(c), 'on level 2'); G = play(w, 16); assert(R.eligible(c), 'on level 16');
  assert.strictEqual(G.shMax, 0); R.applyCard(c); assert.strictEqual(G.shMax, R.ST.shield(3)); assert.strictEqual(G.sh, G.shMax);
  assert(!R.eligible(c), 'one pick only (build 231)'); assert.strictEqual(c.wt, 1.5, 'rare weight (build 231)');
  G.enemies.length = 0; G.tools = {}; const e = R.spawn('dart', 300, R.ozY(300) - 40, { cr: 0 }); e.hp = e.maxhp = 1e7; const h0 = G.hp, s0 = G.sh; step(R, 4.5);
  assert(G.hp === h0 && G.sh < s0, 'shield takes the ship shots');
});
await t('base defenses go for mobs near the base first', async () => {
  const w = globalThis.__w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr, G = play(w, 12); G.tools = { laser: true, rail: true, cryo: true };
  const far = R.spawn('brute', 150, 150, { cr: 0 }); far.hp = far.maxhp = 5000; far.vy = 0;
  const far2 = R.spawn('brute', 180, 170, { cr: 0 }); far2.hp = far2.maxhp = 5000; far2.vy = 0;
  const far3 = R.spawn('brute', 130, 190, { cr: 0 }); far3.hp = far3.maxhp = 5000; far3.vy = 0;
  assert.notStrictEqual(R.lasTough(), null); const near = R.spawn('dart', 470, R.ozY(470) - 40, { cr: 0 }); near.vy = 0; near.hp = near.maxhp = 1e6;
  assert(R.nearBase(near) && !R.nearBase(far), 'nearBase');
  assert.strictEqual(R.lasTough(), near, 'laser picks the near mob');
  const p = R.cryoAim(); assert(p && Math.hypot(p.x - near.x, p.y - near.y) < 120, 'cryo aims at the near mob ' + JSON.stringify(p));
  const a = R.railAim(), o = R.defPos('rail'); const want = Math.atan2(near.x - o.x, (o.y - 18) - near.y); assert(Math.abs(a - want) < 0.25, 'rail aims at the near mob ' + a + ' ' + want);
  G.las = { e: far, t: 0 }; G.lasT = 0; R.update(1 / 60); assert.strictEqual(G.las && G.las.e, near, 'laser switches off a far target');
});
console.log(n + ' checks passed'); process.exit(0);
