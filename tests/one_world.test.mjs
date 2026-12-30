/* One world ships (build 192, Keith Dec 14 2026: "Just one world"): only the Meteor Belt is playable or shown, on the site, the app and the portals.
   Build 313 (Keith, Dec 26 2026: one world of 80 levels): the Belt is the one world again; build 309's Rime Rings came out (its creatures became the Belt's Brood).
   The hidden worlds stay in saves: their progress is kept and saved back, their awards still exist, and a save that was in a hidden world lands in the Belt.
   Needs the jsdom package (npm i jsdom). Run: node tests/one_world.test.mjs */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs'; import assert from 'assert';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const HOOK='/* test hook for headless checks */';
const src=fs.readFileSync(REPO+'/index.html','utf8');
assert(src.includes(HOOK),'test hook marker is in index.html');
const html=src.replace(HOOK,'window.__t={hydrate:s=>hydrate(s),achList:()=>achList(),codexHtml:()=>codexHtml(),P:()=>P,ALL:ALL_WORLDS};\n'+HOOK)
  .replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{};
const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker|Could not load/.test(m)) console.log('jsdomError',m.slice(0,200)); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://neon.squatchsquad.games/index.html',virtualConsole:vc,beforeParse(w){
  const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
}});
const w=dom.window;
for(let i=0;i<40&&!(w.__rr&&w.__t);i++) await new Promise(r=>setTimeout(r,50));
assert(w.__rr&&w.__t,'game loaded');
const R=w.__rr, T=w.__t;
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('PASS',name); };

t('only the Meteor Belt is in the world list; the placeholder worlds stay in the code',()=>{
  assert.strictEqual(R.WORLDS.map(x=>x.id).join(','),'belt');
  assert.strictEqual(T.ALL.map(x=>x.id).join(','),'belt,nebula,armada,rift,void');
});
t('no Worlds tab (build 316, Keith: "Remove the world\'s tab"); no world label at the top (build 383) and no world is named',()=>{
  R.UI.nav='battle'; R.renderArmory(); const d=w.document;
  assert(!d.querySelector('[data-nav="worlds"]'),'no Worlds tab or link'); assert.strictEqual(d.querySelectorAll('.nav button').length,4);
  assert(!d.querySelector('.topbar .wchip'),'build 383 (Keith: "All meteor belt refs gone"): no world label on any menu');
  for(const nv of ['battle','codex','shop']){ R.UI.nav=nv; R.renderArmory(); assert(!/Meteor Belt/.test(d.getElementById('armory').textContent),nv+' names the Meteor Belt'); }
  assert(!/Swarm Nebula|Iron Armada|Plasma Rift|Void Gate/.test(d.getElementById('armory').textContent));
});
t('a save made in a hidden world loads into the Belt and keeps that world\'s progress',()=>{
  const save=JSON.stringify({world:'nebula',own:{belt:true,nebula:true},prog:{belt:{best:25,sel:25,stars:{1:7}},nebula:{best:4,sel:4,stars:{1:3}}},lv:{},gems:0});
  T.hydrate(save); const P=T.P();
  assert.strictEqual(P.world,'belt','current world falls back to the Belt');
  assert.strictEqual(P.prog.nebula.best,4,'hidden world progress kept'); assert.strictEqual(P.prog.belt.best,25);
  const out=JSON.parse(JSON.stringify(P)); assert.strictEqual(out.prog.nebula.best,4,'hidden world progress is saved back');
});
t('awards for hidden worlds still exist (earned ones keep their Command Points) but the Awards count shows the shipped worlds only',()=>{
  const all=T.achList(); assert(all.some(d=>d.wid==='nebula'),'hidden world awards kept'); const belt=all.filter(d=>d.wid==='belt').length;   /* build 309: the shipped worlds */
  R.UI.cx='awards'; const h=T.codexHtml(); const m=/Awards <small>(\d+)\/(\d+)<\/small>/.exec(h); assert(m,'awards tab count shown');
  assert.strictEqual(+m[2],belt,'total counts shipped worlds\' awards only');
});
t('build 382 (Keith: "remove any world related references"): the star tile names no world and promises no new ones',()=>{
  assert(!/More worlds are on the way|This is the last world/.test(src)); assert(/<b class="an">Level stars<\/b>/.test(src));
});
console.log(n+' passed');
process.exit(0);
