/* Build 239: season pass rewards without gems (crystals, crates, timed boosts on a real clock, revive tokens, elite in-run cards, the Nova skin) and the four elite cards.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/season239.test.mjs */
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
const w=await boot({'nd-save-v1':save({})}); const R=w.__rr, P=()=>R.P;
const SKEY=Object.keys(w.localStorage).find(k=>/save/.test(k));
await t('no tier on either track pays gems',()=>{ for(let i=1;i<=30;i++) for(const p of [false,true]){ const r=R.tierRw(i,p); assert(!r.gems,'tier '+i+(p?'p':'f')+' pays gems'); assert(R.rwText(r).length>0); } });
await t('reward layout matches the plan',()=>{
  const f=i=>R.tierRw(i,false), p=i=>R.tierRw(i,true);
  assert.deepEqual(f(1),{cry:3}); assert.deepEqual(f(5),{pack:'s'}); assert.deepEqual(f(4),{boost:'dmg15'}); assert.deepEqual(f(6),{rev:1}); assert.deepEqual(f(10),{boost:'vmech2'}); assert.deepEqual(f(20),{boost:'vmin2'}); assert.deepEqual(f(30),{card:'ewind'});
  assert.deepEqual(p(1),{cry:5}); assert.deepEqual(p(15),{pack:'m'}); assert.deepEqual(p(13),{boost:'dmg25'}); assert.deepEqual(p(27),{rev:2}); assert.deepEqual(p(18),{boost:'vbio4'}); assert.deepEqual(p(10),{card:'eovd'}); assert.deepEqual(p(20),{card:'echain'});
  assert.deepEqual(p(30),{pack:'l',card:'elance',skin:'s1nova'});
});
await t('claiming tiers grants boosts, tokens, cards and the skin',()=>{
  const s=R.ssCur(); s.pts=3000; P().prem={}; P().prem[s.n]=1; const g0=P().gems||0;
  for(let i=1;i<=30;i++){ assert(R.spClaim(i,false)); assert(R.spClaim(i,true)); }
  assert.equal(P().gems||0,g0,'no gems paid');
  assert.equal(P().rev,3+6,'revive tokens'); assert.equal(P().binv.dmg15,3); assert.equal(P().binv.dmg25,3); assert.equal(P().binv.vmech4,1);
  for(const k of ['eovd','echain','ewind','elance']) assert(P().cu[k],'card '+k); assert(P().skin.own.t.s1nova,'skin');
  const old=w.document.getElementById('gainov'); if(old) old.remove();
});
await t('a boost is held until turned on, then runs on the real clock and adds time',()=>{
  const realNow=w.Date.now; let now=realNow(); w.Date.now=()=>now;
  try{
    P().bact={}; R.bmRefresh(); const e={type:'invader'}, r={type:'rock'}; assert.equal(R.boostMul(e),1,'nothing on yet');
    assert(R.bActivate('dmg25')); now+=2000; assert(Math.abs(R.boostMul(e)-1.25)<1e-9);
    assert(R.bActivate('vmech4')); now+=2000; assert(Math.abs(R.boostMul(e)-1.65)<1e-9,'ship boost adds'); assert(Math.abs(R.boostMul(r)-1.25)<1e-9,'not on rocks');
    const end=P().bact.dmg25; assert(R.bActivate('dmg25')); assert.equal(P().bact.dmg25,end+2*3600e3,'adds time');
    now+=5*3600e3; assert.equal(R.boostMul(e),1,'all ran out in real time');
  } finally { w.Date.now=realNow; }
  assert(/Turn on|Boosts and rewards/.test(R.boostHtml()));
});
await t('a boost raises damage in a run',()=>{
  P().bact={}; R.bmRefresh(); const G=play(w,5); const e=R.spawn('invader',200,200,{}); e.hp=e.maxhp=1e6; R.hurtFn(e,100,'k',false,0,'turret'); const d0=1e6-e.hp;
  P().bact={dmg25:Date.now()+3600e3}; R.bmRefresh(); e.hp=1e6; R.hurtFn(e,100,'k',false,0,'turret'); const d1=1e6-e.hp;
  assert(Math.abs(d1/d0-1.25)<1e-6,'x'+(d1/d0)); P().bact={}; R.bmRefresh();
});
await t('the loss screen offers a revive token and it revives with no ad',()=>{
  const G=play(w,5); P().rev=2; G.hp=0; R.gameOver(); assert.equal(G.state,'over');
  const b=w.document.querySelector('[data-o="revtok"]'); assert(b,'token button'); assert(/2 left/.test(b.textContent));
  b.click(); assert.equal(G.state,'playing'); assert.equal(P().rev,1); assert(G.hp>0);
});
await t('elite cards are never sold and only drawn once earned',()=>{
  assert(!('eovd' in R.CU_PRICE)); assert(!/Overdrive/.test(R.cuHtml()));
  P().cu={}; play(w,5); assert(!R.eligible(R.CARDBY.elance)); P().cu={elance:1}; assert(R.eligible(R.CARDBY.elance));
});
await t('Second Wind holds the base once',()=>{
  const G=play(w,5); G.boost.ewind=1; G.hp=0; R.gameOver(); assert.equal(G.state,'playing'); assert(Math.abs(G.hp-G.maxHp*R.SW_HP)<1e-6);
  G.hp=0; R.gameOver(); assert.equal(G.state,'over','only once');
});
await t('Overdrive adds 30% for the first 15 s of a wave',()=>{
  const G=play(w,5); const e=R.spawn('invader',200,200,{}); e.hp=e.maxhp=1e6; G.waveT=20; R.hurtFn(e,100,'k',false,0,'turret'); const d0=1e6-e.hp;
  G.boost.eovd=1; G.waveT=3; e.hp=1e6; R.hurtFn(e,100,'k',false,0,'turret'); assert(Math.abs((1e6-e.hp)/d0-1.3)<1e-6);
  G.waveT=20; e.hp=1e6; R.hurtFn(e,100,'k',false,0,'turret'); assert(Math.abs((1e6-e.hp)/d0-1)<1e-6);
});
await t('Chain Reaction hurts nearby mobs on a kill',()=>{
  const G=play(w,5); G.boost.echain=1; const a=R.spawn('invader',200,200,{}), b=R.spawn('invader',230,200,{}), c=R.spawn('invader',400,200,{}); b.hp=b.maxhp=1e6; c.hp=c.maxhp=1e6; a.maxhp=1000; a.hp=1;
  R.hurtFn(a,10,'k',false,0,'turret'); assert(a.dead); assert(b.hp<1e6,'near mob hit'); assert.equal(c.hp,1e6,'far mob untouched');
});
await t('Orbital Lance hits the toughest mob every 25 s',()=>{
  const G=play(w,5); G.boost.elance=1; const a=R.spawn('invader',200,200,{}), b=R.spawn('invader',300,200,{}); a.hp=a.maxhp=1e5; b.hp=b.maxhp=2e5;
  for(let i=0;i<70;i++) R.abilTick(0.1); assert(b.hp<2e5,'toughest hit'); assert.equal(a.hp,1e5); assert(G.lances.length>=0);
});
await t('Nova skin shows as a season reward, not for sale',()=>{ P().skin={own:{t:{},r:{}},t:'std',r:'std'}; const h=R.skinsHtml(); assert(/Nova/.test(h)); assert(!/data-skin="buy:t:s1nova"/.test(h)); });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
