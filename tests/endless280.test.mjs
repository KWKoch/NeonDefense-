/* Build 280 (Keith, Dec 24 2026: "add in a world endless mode, and that's where the leaderboard can come from"): endless mode per world, open after the
   world's last level; waves never stop and climb in health; the run ends at the base's fall (no revive, no Double); best waves feed the world's leaderboard
   with the player's turret skin. Loads the real game in jsdom (no cloud; RRcloud is a stub). Needs jsdom. Run: node tests/endless280.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+"/index.html","utf8").replace('<script type="module" src="cloud.js"></script>','').replace('<script src="ads.js"></script>','');
const noop=()=>{}; let errs=[]; const posts=[];
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) errs.push(m); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
  w.RRcloud={enabled:false,user:{name:'Keith Koch',uid:'u1',email:'someone@example.com'},hold:false,push(){},lbPost:async(wd,r)=>{ posts.push([wd,r]); return true; },lbTop:async()=>[{uid:'u2',name:'Ana B.',score:30,wave:30,sk:'ember'},{uid:'u1',name:'Keith K.',score:12,wave:12,sk:'nope'}]};
}});
await new Promise(r=>setTimeout(r,200));
const w=dom.window, R=w.__rr, d=w.document; assert(R,'game loaded: '+errs.join(' | '));
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
R.P.prog={belt:{best:24,sel:5,perf:{},eclr:{},stars:{}}}; R.P.world='belt'; R.P.en=50; R.P.slot2=1;

await t('closed until level 25 is beaten (build 313; build 309 had 20)', async()=>{ assert(!R.endlessOpen()); assert(!/data-mode="x"/.test(R.battleHtml())); assert(!R.tryEndless()); });

await t('open after level 25: a third mode, the best and the leaderboard with each pilot\'s turret skin', async()=>{
  R.P.prog.belt.best=25; assert(R.endlessOpen()); R.UI.endless=false; assert(/data-mode="x"/.test(R.battleHtml()));
  R.UI.endless=true; R.LB.w=''; let h=R.battleHtml(); assert(/<h1>Endless<\/h1>/.test(h)); assert(/Loading/.test(h));
  R.LB.w='belt'; R.LB.rows=await w.RRcloud.lbTop('belt',10); h=R.battleHtml(); assert(/Ana B\./.test(h)&&/data-sk="ember"/.test(h),'skin beside the name'); assert(/lbr me/.test(h),'your row marked'); assert(/data-sk="std"/.test(h),'unknown skin falls back to Standard');
  assert.equal(R.lbName(),'Keith K.');
});

await t('a run: level 24\'s mix, no wave count, energy spent, health climbs past the level\'s own waves', async()=>{
  const en=R.P.en; assert(R.tryEndless()); const G=R.G; assert(G.endless); assert.equal(G.n,R.ENDLESS_LV); assert.equal(G.elite,false); assert.equal(R.P.en,en-5);
  assert(!/\//.test(G.tag.text),'wave tag has no total'); const per=R.waveCount(G.n);
  R.startWave(per); const a=G.wFac; R.startWave(per+10); const b=G.wFac; assert(b>a*(1+0.1*10/(1+0.1*(per-1)))*2,'climbs faster than a level');
});

await t('the base falls: run over, best saved, no crystals or gems (build 309: the weekly league pays), no revive or Double, posted to the leaderboard with the turret skin', async()=>{
  const G=R.G; G.teachQ=[]; G.state='playing'; G.wave=31; const g0=R.P.gems; R.skinP().t='ember'; G.hp=0; R.gameOver();
  assert.equal(G.state,'over'); assert.equal(R.P.eb.belt,30); assert.equal(R.G.lastGems,0,'no gems per run'); assert.deepEqual(JSON.parse(JSON.stringify(R.G.lastGot)),{},'no crystals'); const ov=d.getElementById('overlay').innerHTML;
  assert(/Endless run over/.test(ov)&&/New best/.test(ov)&&/data-o="endless"/.test(ov)); assert(!/data-o="revive"|data-o="double"|data-o="bonus"/.test(ov));
  await new Promise(r=>setTimeout(r,20)); assert.equal(posts.length,1); assert.deepEqual([posts[0][0],posts[0][1].score,posts[0][1].sk,posts[0][1].name],['belt',30,'ember','Keith K.']);
  R.P.en=50; R.tryEndless(); R.G.state='playing'; R.G.wave=11; R.G.hp=0; R.gameOver(); await new Promise(r=>setTimeout(r,20)); assert.equal(posts.length,1,'a lower run is not posted'); assert.equal(R.P.eb.belt,30);
  R.P.en=50; R.tryEndless(); R.G.state='playing'; R.G.wave=200; const g1=R.P.gems; R.G.hp=0; R.gameOver(); assert.equal(R.G.lastGems,0,'still no gems');
});

await t('a normal level after an endless run is a normal level again', async()=>{ R.P.en=50; R.UI.endless=false; assert(R.tryStart(5,false)); assert(!R.G.endless); assert.equal(R.G.NW,R.waveCount(5)); });

assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
