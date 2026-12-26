/* Build 193 shelved Chain Lightning and added the laser and the cryo gun. A save that owned, upgraded or equipped the chain finds the laser owned, in the same slot,
   carrying the chain upgrades it can use. New players buy the laser for 50 and the cryo gun for 35. Run: node tests/laser_cryo.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{};
async function boot(store){
  const vc=new VirtualConsole(); const errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
    w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
    for(const k in store) w.localStorage.setItem(k,store[k]);
  }});
  await new Promise(r=>setTimeout(r,200));
  assert(dom.window.__rr,'game loaded: '+errs.join(' | '));
  return dom.window;
}
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const save=o=>JSON.stringify(Object.assign({lv:{},prog:{belt:{best:12,sel:12}},gems:0,intro:1,xpl:5000,slot2:1,lvx:3},o));   /* build 309: weapons need an account level too */
await t('chain is shelved, and the laser and cryo gun are in play',async()=>{
  const w=await boot({}), R=w.__rr;
  assert(R.SHELVED.includes('chain')); assert(!R.WCTL.includes('chain')&&R.WCTL.includes('laser')&&R.WCTL.includes('cryo'));
  assert([...R.TABS].some(x=>x.id==='laser')&&[...R.TABS].some(x=>x.id==='cryo')&&![...R.TABS].some(x=>x.id==='chain'));
});
await t('a new player buys the laser for 50 and the cryo gun for 35',async()=>{
  const w=await boot({}), R=w.__rr;
  assert(!R.wOwned('laser')&&!R.wOwned('cryo')); R.P.xpl=5000;   /* build 309: account level too */
  R.cryAdd('pow',49); assert(!R.buyWeapon('laser')); R.cryAdd('pow',1); assert(R.buyWeapon('laser')); assert(R.wOwned('laser'));
  R.cryAdd('pow',34); assert(!R.buyWeapon('cryo')); R.cryAdd('pow',1); assert(R.buyWeapon('cryo')); assert(R.wOwned('cryo'));
});
await t('a chain owner gets the laser in the chain slot, with chain upgrades carried over',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{chain:1,mortar:1},lv:{cdmg:7,ccool:3,cfk:2,ldps:9},tn:{chain_pt:1}}),'nd_loadout_v1':JSON.stringify(['chain','mortar'])}), R=w.__rr, P=R.P;
  assert(R.wOwned('laser')); assert.deepStrictEqual([...R.loadout()],['laser','mortar']);
  assert.strictEqual(P.lv.ldps,9,'a laser line already higher is not lowered'); assert.strictEqual(P.lv.lret,3); assert.strictEqual(P.lv.lramp,2);
  assert.strictEqual(P.lv.cdmg,7,'the chain keeps its own levels'); assert(P.tn.laser_pt&&P.tn.chain_pt);
});
for(const wp of ['laser','cryo']) await t('a level with the '+wp+' equipped plays through without errors',async()=>{
  const w=await boot({'rave-rampart-v5':save({wown:{[wp]:1,mortar:1}}),'nd_loadout_v1':JSON.stringify([wp,'mortar'])}), R=w.__rr; R.MAN.ai=true;
  R.startLevel(3,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let steps=0, used=0;
  while(steps<30*60*10&&G.state!=='won'&&G.state!=='over'){ if(G.state==='cards'){ R.pickCard(0); continue; } if(G.state!=='playing') G.state='playing'; R.update(1/30); if(steps%10===0){ R.render(1/30); R.renderTools(); } steps++; if(wp==='laser'?G.las:G.cyb.length||G.enemies.some(e=>e.cy)) used++; }
  assert(R.hasTool(wp)&&used>0,'the '+wp+' fired'); assert(['won','over'].includes(G.state),'level ended: '+G.state);
});
await t('a shield drone covers itself and nearby mobs, and the laser does normal damage to it',async()=>{
  const w=await boot({}), R=w.__rr;
  assert.strictEqual(R.BUB_R,130); assert(/BUB_HP=4/.test(html));
  const w2=await boot({'rave-rampart-v5':save({wown:{laser:1,cryo:1}}),'nd_loadout_v1':JSON.stringify(['laser','cryo'])}), R2=w2.__rr;
  R2.startLevel(3,'belt',false); const G=R2.G; G.teachQ=[]; const o=w2.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0;
  const d=R2.spawn('shield',200,300), m=R2.spawn('grunt'in R2.MOB?'grunt':Object.keys(R2.MOB).find(k=>k!=='shield'&&k!=='boss'&&k!=='orb'),200,240);
  assert(d&&m&&d.bub>0,'drone has a shield'); G.drones=G.enemies.filter(e=>e.type==='shield'&&!e.dead&&e.bub>0);
  assert.strictEqual(R2.guardOf(d),d,'the drone is under its own shield'); assert.strictEqual(R2.guardOf(m),d,'a mob behind it is covered');
  const b0=d.bub; R2.hurt(m,b0+1,'e',true,0,'laser');   /* build 309: hit hard enough to pop the dome (its size follows the level's mob count) */ assert(d.bub<b0,'laser hits on a covered mob go into the shield first');
  R2.render(1/30); R2.cryoHit(200,280); assert(d.cy&&m.cy,'the cryo burst chills both'); R2.render(1/30);
});
await t('shield drones stay a small minority: a hard cap per wave and at most three on the field at once',async()=>{
  const w=await boot({}), R=w.__rr;
  assert.strictEqual(R.droneCap(13),1); assert.strictEqual(R.droneCap(14),2); assert.strictEqual(R.droneCap(32),3);   /* build 313: the caps sit on the old road (OX), so old levels 10 and 20 are 14 and 32 */ assert.strictEqual(R.DRONE_LIVE,3);
  for(const lv of [8,9,10,14,18,24]){ R.startLevel(lv,'belt',false); const G=R.G; let mx=0;
    for(let wv=1;wv<=G.NW;wv++){ const o=R.buildWave(lv,wv); G.enemies.length=0;
      for(const q of o.ev){ G.waveT=q.t; G.events=[]; q.fn(); } mx=Math.max(mx,G.enemies.filter(e=>e.type==='shield').length); }
    assert(mx<=R.droneCap(lv),'level '+lv+': '+mx+' drones in one wave'); }
});
console.log(n+' passed');
process.exit(0);
