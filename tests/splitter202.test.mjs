/* Build 202: a Splitter breaks into asteroids (build 271: two medium rocks, each breaking into two small ones) in its own colour, each with a tenth of its health and a health bar that shows from the start.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/splitter202.test.mjs */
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
const play=(w,lvl)=>{ const R=w.__rr; R.startLevel(lvl,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };

await t('a Splitter breaks big to medium to small in its own colour (build 271), with the same total health as the old three pieces',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14);
  const s=R.spawn('chunk',300,200,{}); s.color='#123456';
  R.killEnemy(s,true,'turret');
  assert(!(s.hk>0),'a new Splitter is not drawn squashed: the health factor is not in the hit-recoil field (build 443)');
  const hk=s.hxk||1, F=Math.max(2,Math.round((Math.max(2,Math.round(s.maxhp/hk*0.1))+2)*hk));   /* what one of the old three pieces had (builds 202-267), with the level's health factor on the flat part (build 426) */
  const mids=G.enemies.filter(e=>e.type==='small');
  assert.strictEqual(mids.length,2);
  for(const k of mids){ assert.strictEqual(k.color,'#123456'); assert(k.kid&&k.brk); assert.strictEqual(k.r,16); assert.strictEqual(k.maxhp,Math.max(2,Math.round(F*0.75))); assert.strictEqual(k.hp,k.maxhp); }
  assert(mids[0].vx<0&&mids[1].vx>0,'medium rocks fly out sideways');
  R.killEnemy(mids[0],true,'turret');
  const smalls=G.enemies.filter(e=>e.type==='small'&&!e.brk&&!e.dead);
  assert.strictEqual(smalls.length,2);
  for(const k of smalls){ assert.strictEqual(k.color,'#123456'); assert(k.kid); assert.strictEqual(k.r,R.MOB.small.r); assert.strictEqual(k.maxhp,Math.max(1,Math.round(mids[0].maxhp*0.5))); assert(k.vy>Math.max(mids[0].vy,mids[1].vy),'small rocks fall faster'); }
  R.killEnemy(smalls[0],true,'turret'); assert.strictEqual(G.enemies.filter(e=>!e.dead).length,2,'a small rock does not break again');
  const total=2*mids[0].maxhp+4*smalls[0].maxhp; assert(Math.abs(total-3*F)<=4,   /* build 273: 4 is the rounding bound (2 mids round once, 4 smalls round their mid's rounding again); the level 14 band moved the scale */'total '+total+' vs old '+(3*F));
});
await t('the pieces keep the Splitter colour in a real level, and a vet Splitter gives tougher pieces',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,26);   /* build 340: level 26 (level 20's health fell in the lane retune); build 313: level 20 (a level 14 Splitter is too small for the vet gap to show after rounding) */
  const s=R.spawn('chunk',200,200,{}), v=R.spawn('chunk',400,200,{vet:1});
  assert.strictEqual(s.color,R.MOB.chunk.color); R.killEnemy(s,true,'turret');
  const a=G.enemies.filter(e=>e.type==='small'); assert(a.every(k=>k.color===s.color));
  R.killEnemy(v,true,'turret'); const b=G.enemies.filter(e=>e.type==='small'&&!a.includes(e));
  assert.strictEqual(b.length,2); assert(b[0].maxhp>a[0].maxhp,'vet pieces '+b[0].maxhp+' > '+a[0].maxhp);
  assert.strictEqual(R.MOB.small.color,R.MOB.chunk.color,'bestiary fragment colour matches the Splitter');
});
await t('a full-health piece draws a health bar, and an ordinary full-health meteor does not',async()=>{
  const w=await boot({'rave-rampart-v5':save({})}), R=w.__rr, G=play(w,14);
  const s=R.spawn('chunk',300,300,{}); R.killEnemy(s,true,'turret');
  const kids=G.enemies.filter(e=>e.type==='small'); kids.forEach(k=>{ k.vy=0; k.vx=0; });
  const bar=e=>{ const by=e.y-e.r-12; return rects.some(r=>Math.abs(r.y-by)<0.01&&r.h===4.5&&r.f==='#3dff7a'); };
  rects=[]; R.render(); assert(kids.every(bar),'every piece shows a green bar at full health');
  G.enemies.length=0; const m=R.spawn('rock',300,300,{}); m.vy=0; m.hp=m.maxhp=6; rects=[]; R.render(); assert(!bar(m),'plain meteor at full health has no bar');
});
await t('Splitter levels play through with no errors',async()=>{
  const w=await boot({'rave-rampart-v5':save({lv:{dmg:6,rate:4}})}), R=w.__rr; R.startLevel(14,'belt',false); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
  let kids=0; for(let s=0;s<30*90&&G.state!=='won'&&G.state!=='over';s++){ if(G.state==='cards') R.pickCard(0); if(G.state!=='playing'&&G.state!=='won'&&G.state!=='over') G.state='playing'; R.update(1/30); if(s%10===0) R.render(); kids=Math.max(kids,G.enemies.filter(e=>e.kid).length); }
  assert.deepStrictEqual(errs,[]); console.log('  most pieces on screen at once:',kids,'state',G.state);
});
console.log(n+' passed'); process.exit(0);
