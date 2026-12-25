/* Build 235: guided start. Level 1 pays for the mortar and level 2 needs it; level 2 pays for a second barrel and level 3 needs it.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/guide235.test.mjs */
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
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:21,sel:21}},gems:0,intro:1},o));
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; G.tools.cryo=true; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
await t('level 1 pays for the mortar and level 2 waits for it; level 2 pays for a barrel and level 3 waits for it', async () => {
  const w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 0, sel: 1 } }, intro: 1 }) }), R = w.__rr, P = R.P;
  P.ce = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; P.cs = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; assert.strictEqual(R.guideNeed(), null, 'nothing required before level 1');
  let G = play(w, 1); G.hp = G.maxHp; R.win(); assert.strictEqual(R.guideNeed(), 'mortar');
  const all = () => ['pow', 'tmp', 'rch', 'cap'].reduce((a, k) => a + R.cry(k), 0); assert(all() >= 15, 'level 1 paid at least 15 crystals: ' + all());
  assert(!R.canBuy('dmg') && !R.canBuy('pierce'), 'other upgrades wait'); assert(!R.tryStart(2, false), 'level 2 waits for the mortar'); assert(R.tryStart(1, false), 'level 1 can be replayed');
  assert(R.buyWeapon('mortar'), 'mortar bought'); assert.strictEqual(R.guideNeed(), null);
  G = play(w, 2); G.hp = G.maxHp; P.ce = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; P.cs = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; R.win(); assert.strictEqual(R.guideNeed(), 'barrel');
  assert(R.cry('cap') >= R.upCost(R.UPS.find(u => u.id === 'pierce'), 0), 'level 2 paid a barrel in Aurum: ' + R.cry('cap'));
  assert(!R.tryStart(3, false), 'level 3 waits for Pierce'); R.cryAdd('pow', 500); assert(!R.canBuy('dmg'), 'other upgrades wait');
  assert(R.buyUp('pierce'), 'Pierce bought'); assert.strictEqual(R.guideNeed(), null); assert(R.canBuy('dmg'), 'free again'); assert(R.tryStart(3, false), 'level 3 starts');
});
await t('a returning player past level 2 is never stopped', async () => {
  const w = await boot({ 'rave-rampart-v5': save({}) }), R = w.__rr; R.P.lv.pierce = 1; R.P.wown = { mortar: 1 }; assert.strictEqual(R.guideNeed(), null);
});
await t('suggestions: a second base defense when affordable, a first card unlock when gems allow; Not now hides them', async () => {
  const w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 3, sel: 4 } } }) }), R = w.__rr, P = R.P;
  P.wown = { mortar: 1 }; P.lv.pierce = 1; P.ce = { pow: 10, tmp: 0, rch: 0, cap: 0, frt: 0 }; P.gems = 10; P.tut = Object.assign({}, P.tut || {});
  assert.strictEqual(R.sugList().length, 0, 'nothing affordable yet');
  P.ce.pow = 40; P.slot2 = 0; P.st.ach = {}; P.xpl = 0; assert(!R.sugList().some(q => q.id === 'sugW2'), 'build 279: no second defense suggestion before the second slot opens');
  P.slot2 = 1; let s = R.sugList(); assert(s.some(q => q.id === 'sugW2'), 'second defense suggested'); assert(R.sugHtml().includes('data-sug="go:sugW2"'));
  P.gems = 45 * R.GEMX; s = R.sugList(); assert(s.some(q => q.id === 'sugCU'), 'card unlock suggested once the cheapest unlock is affordable (build 301: x GEMX)');
  R.sugAct('no:sugW2'); assert(!R.sugList().some(q => q.id === 'sugW2'), 'Not now hides it');
  P.cu = { rico: 1 }; assert(!R.sugList().some(q => q.id === 'sugCU'), 'gone after the first unlock');
  P.wown.laser = 1; P.tut.sugW2 = 0; assert(!R.sugList().some(q => q.id === 'sugW2'), 'gone once a second defense is owned');
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function walk(w, R, id) {
  const doc = w.document; { const gt = doc.getElementById('gate'); if (gt) gt.hidden = true; } R.toArmory(); await sleep(700);
  assert(R.coachSt && R.coachSt.id === id, 'guide ' + id + ' started: ' + (R.coachSt && R.coachSt.id));
  assert(!doc.querySelector('#coach [data-c="skip"]'), 'no Skip on a required step');
  const steps = R.COACH[id];
  for (let i = 0; i < steps.length; i++) {
    await sleep(120); assert(R.coachSt && R.coachSt.i === i, id + ' at step ' + (i + 1));
    /* a tap elsewhere is blocked */
    const other = doc.querySelector('.nav [data-nav="shop"]'); if (other && i > 0) { other.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(50); assert(R.coachSt && R.coachSt.i === i, 'stray tap ignored'); }
    const el = doc.querySelector(steps[i].sel); assert(el, 'step ' + (i + 1) + ' target ' + steps[i].sel);
    el.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, cancelable: true })); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  }
  await sleep(200); assert(!R.coachSt, id + ' finished');
}
await t('guided clicks: level 1 walks to the mortar unlock, level 2 walks to the second barrel', async () => {
  const w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 0, sel: 1 } }, intro: 1, tut: { tour: 1, v2: 1, run: 1 } }) }), R = w.__rr, P = R.P;
  P.ce = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; P.cs = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 };
  let G = play(w, 1); G.hp = G.maxHp; R.win(); assert.strictEqual(R.guideNeed(), 'mortar');
  await walk(w, R, 'gmortar'); assert(R.wOwned('mortar'), 'mortar bought through the guide'); assert.strictEqual(R.guideNeed(), null);
  G = play(w, 2); G.hp = G.maxHp; R.win(); assert.strictEqual(R.guideNeed(), 'barrel');
  await walk(w, R, 'gbarrel'); assert.strictEqual(R.P.lv.pierce, 1, 'Pierce bought through the guide'); assert.strictEqual(R.guideNeed(), null);
});
await t('build 237: no soft lock. Accounts already past level 2 are left alone; a due step tops up spent crystals; Settings stays reachable', async () => {
  let w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 2, sel: 3 } } }) }), R = w.__rr;
  assert.strictEqual(R.guideNeed(), null, 'already past level 2 without the step: not pulled in'); assert(R.tryStart(3, false), 'level 3 starts');
  w = await boot({ 'rave-rampart-v5': save({ prog: { belt: { best: 2, sel: 3 } }, wown: { mortar: 1 }, gd: 'barrel', tut: { tour: 1, v2: 1, run: 1 } }) }); R = w.__rr; const P = R.P, doc = w.document;
  P.ce = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; P.cs = { pow: 0, tmp: 0, rch: 0, cap: 0, frt: 0 }; assert.strictEqual(R.guideNeed(), 'barrel');
  { const gt = doc.getElementById('gate'); if (gt) gt.hidden = true; } R.toArmory(); await sleep(800);
  assert(R.coachSt && R.coachSt.id === 'gbarrel', 'guide started'); assert(R.cry('cap') >= 15, 'spent crystals topped up: ' + R.cry('cap'));
  const gear = doc.getElementById('gearBtn'); assert(gear, 'gear button'); const ev = new w.MouseEvent('click', { bubbles: true, cancelable: true }); gear.dispatchEvent(ev); await sleep(50);
  assert(!ev.defaultPrevented, 'Settings tap not blocked');
  P.gd = null; await sleep(450); assert(!R.coachSt, 'guide closes once the step is no longer due (e.g. after a reset)');
});
process.exit(0);
