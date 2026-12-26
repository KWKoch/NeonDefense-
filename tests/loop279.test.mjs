/* Build 279 (Keith, Dec 24 2026, "All but 5", then the second slot: "Earn it at that wall", "earn through XP and achievement at or around the wall",
   "after level 10", a purchase "like the equivalent of a $7 purchase"): daily featured level, breather levels 11 and 21, season skins on the pass,
   gems refill energy, and the second base defense slot. Loads the real game in jsdom (no cloud). Needs jsdom. Run: node tests/loop279.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','');
const noop=()=>{}; let errs=[];
async function boot(store){
  const vc=new VirtualConsole(); errs=[]; vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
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
const w=await boot({'neon-defense-v1':JSON.stringify({lv:{},prog:{belt:{best:9,sel:5}},gems:0,intro:1,wown:{mortar:1,rail:1}})}); const R=w.__rr, d=w.document;
R.P.prog={belt:{best:9,sel:5,perf:{},eclr:{},stars:{}}}; R.P.wown={mortar:1,rail:1}; R.P.world='belt';
const play=(lvl,el)=>{ R.startLevel(lvl,'belt',!!el); const G=R.G; G.teachQ=[]; const o=d.getElementById('teachov'); if(o) o.remove(); G.state='playing'; G.enemies.length=0; G.events=[]; G.nextT=1e9; return G; };
const winAt=(lvl,el)=>{ const G=play(lvl,el); R.P.adw=1; R.win(); assert.equal(G.state,'won'); const s=d.getElementById('simrw'); if(s) s.remove(); return G; };

await t('featured level: one cleared level a day; its first win pays first-clear crystals and Season XP, once', async()=>{
  R.P.fts=null; R.P.ftd=''; const f=R.featN(); assert(f>=1&&f<=9,'featured is a cleared level'); assert.equal(R.featN(),f,'fixed for the day');
  R.P.sel=f; R.UI.elite=false; assert(/FEATURED/.test(R.battleHtml()),'level select tags it');
  R.P.sel=f===1?2:1; assert(new RegExp('Featured: '+f).test(R.battleHtml()),'other levels offer a jump to it');
  R.P.ss=null; let xp0=R.ssCur().pts; winAt(f); assert.equal(R.P.ftd,R.today()); assert.equal(R.ssCur().pts-xp0>=10,true,'first-clear XP');
  assert(/Featured level bonus/.test(d.getElementById('overlay').innerHTML));
  const featGot=Object.values(R.G.lastGot).reduce((a,b)=>a+b,0);
  xp0=R.ssCur().pts; winAt(f); const again=R.ssCur().pts-xp0; assert(again<10,'second win is a normal replay'); assert(!/Featured level bonus/.test(d.getElementById('overlay').innerHTML));
  assert(featGot>=1);
});

await t('breather levels 11 to 71 are marked and eased', async()=>{ assert.deepEqual(Object.keys(R.BREATHER).map(Number),[11,21,31,41,51,61,71]); const B=JSON.parse(fs.readFileSync(new URL('./sim/level-budgets.json',import.meta.url),'utf8')).levels; for(const b of [11,21,31,41,51,61,71]){ assert(R.LVBAL[b]>0,'breather '+b+' has a band'); assert(B[b].budget<B[b+1].budget,'breather '+b+' budget '+B[b].budget+' is under level '+(b+1)+'\'s '+B[b+1].budget); } });   /* build 313: each breather gets the lightest threat budget of its chapter (tests/sim/level-budget.mjs) */

await t('season skins: this season pays a round skin at premium tier 12 and a turret skin at tier 24; never sold; future ones hidden', async()=>{
  const sn=R.seasonNo(), sk=R.SEASON_SK[sn]; assert(sk,'this season has its pass skins');
  assert.deepEqual(R.tierRw(12,true),{rskin:sk.r}); assert.deepEqual(R.tierRw(24,true),{skin:sk.t}); assert.deepEqual(R.tierRw(12,false).rskin,undefined,'free track unchanged');
  for(const id of [sk.t]) assert(R.SKV[id],'vector turret art for '+id); assert(R.RV[sk.r],'vector round art for '+sk.r);
  R.grantRw({rskin:sk.r}); R.grantRw({skin:sk.t}); const k=R.skinP(); assert(k.own.r[sk.r]&&k.own.t[sk.t]);
  for(const x of R.SKT.concat(R.SKR)) if(x.ss) assert.equal(x.price,0,'season skins are never sold');
  const h=R.skinsHtml(); for(const x of R.SKT.concat(R.SKR)) if(x.ss>sn) assert(!h.includes('data-sk="'+x.id+'"'),'future season skin hidden: '+x.id);
});

await t('gems refill energy: a full bar for 20 gems, only when not full', async()=>{
  R.P.en=3; R.P.gems=20*R.GEMX+5; R.UI.elite=false; assert(/data-act="engem"/.test(R.battleHtml()),'offered when short');
  assert(R.buyEnergy()); assert.equal(R.P.en,50); assert.equal(R.P.gems,5,'build 301: costs 20 x GEMX');
  assert(!R.buyEnergy(),'not when full'); R.P.en=0; assert(!R.buyEnergy(),'not without 20 gems'); assert.equal(R.P.en,0);
});

await t('second slot (build 309): one base defense until an elite level is cleared; no milestone at level 10 or on the win', async()=>{
  R.P.slot2=0; R.P.st.ach={}; R.P.xpl=999; R.P.prog.belt.best=9; assert.equal(R.slotMax(),1);
  R.toggleEquip('mortar'); R.toggleEquip('rail'); assert.deepEqual(R.loadout(),['mortar'],'only one weapon fits');
  assert(/data-slot2/.test(R.loadoutHtml()),'locked slot shown'); assert(!/Lvl 15/.test(R.loadoutHtml()),'build 288: no level label on the slot'); assert(/lslot lock add[^>]*><svg class="pl"[\s\S]*?<span>Add<\/span>/.test(R.loadoutHtml()),'build 288: an empty slot with a plus');
  winAt(10); assert.equal(R.slotMax(),1,'level 10 no longer opens it'); assert(!/slot/i.test(d.getElementById('overlay').innerHTML),'nothing about the slot on the win screen');
  R.P.prog.belt.best=14; winAt(15); assert.equal(R.slotMax(),1,'build 309: level 15 no longer opens it');
  R.P.prog.belt.best=24; R.P.prog.belt.perf={3:true}; winAt(3,true); assert.equal(R.slotMax(),2,'build 309: the first elite clear opens it'); assert(!/slot/i.test(d.getElementById('overlay').innerHTML),'no milestone on the win that opened it');
  R.toggleEquip('rail'); assert.deepEqual(R.loadout(),['mortar','rail']);
});

await t('second slot (build 309): not in the Shop; tapping the locked slot shows clear an elite level, and the buy (800 gems or $6.99) from level 25 (build 313; was 20)', async()=>{
  R.P.slot2=0; R.P.prog.belt.best=12; R.P.prog.belt.eclr={}; assert.equal(R.slotMax(),1); assert.equal(R.COST.slot2,800*R.GEMX,'build 301: x GEMX'); assert.equal(R.PRICES.slot2,'$6.99');
  R.UI.stab='gems'; assert(!/Second base defense slot/.test(R.shopHtml()),'gone from the Shop'); assert(!/data-gem="slot2"/.test(R.shopHtml()));
  R.UI.nav='arsenal'; R.renderArmory(); d.querySelector('[data-slot2]').click(); let h=R.loadoutHtml();
  assert(/Elite clear or level 40/.test(h)&&/12\/25/.test(h)&&!/data-gem="slot2"/.test(h),'elite earn path, buy opens at 25');
  R.P.prog.belt.best=25; h=R.loadoutHtml(); assert(/data-gem="slot2"/.test(h)&&/\$6\.99/.test(h),'both ways in from level 25'); assert.equal(R.UI.nav,'arsenal','stays in the Arsenal');
  assert(h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().split(' ').length<=20,'short');
  R.P.gems=800*R.GEMX-1; R.buyGems('slot2'); assert.equal(R.slotMax(),1,'not enough gems');
  R.P.gems=800*R.GEMX+100; R.buyGems('slot2'); assert.equal(R.P.gems,100); assert.equal(R.slotMax(),2); assert(!/Beat level 15/.test(R.loadoutHtml()),'sheet closes once owned');
  R.buyGems('slot2'); assert.equal(R.P.gems,100,'cannot buy twice');
});

await t('lifetime XP for an older save starts from its first clears and stars', async()=>{ R.P.xpl=undefined; R.P.prog={belt:{best:12,sel:1,perf:{},eclr:{},stars:{1:7}}}; assert.equal(R.xpl(),12*10+3*5); });

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
