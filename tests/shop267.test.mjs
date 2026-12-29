/* Build 267: the Shop redesign. Every tab fits on one row with Crystals second, tabs and balances are pinned, crates carry value tags,
   and a crate you cannot afford says how many gems are missing. Needs jsdom (npm i jsdom). Run: node tests/shop267.test.mjs */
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
const w=await boot({}); const R=w.__rr, d=w.document; const g=d.getElementById('gate'); if(g) g.hidden=true;
const show=tab=>{ R.toArmory(); R.UI.nav='shop'; R.UI.stab=tab; R.renderArmory(); return d.getElementById('content').innerHTML; };
await t('six tabs on one row, Crystals second, in a pinned header',()=>{ const h=show('daily'); const tabs=[...d.querySelectorAll('.shead .stabs .stab')];
  assert.equal(tabs.length,7);   /* build 271: Skins joined the Shop */ assert.equal(tabs[1].dataset.stab,'crates'); assert.equal(tabs[1].querySelector('.sl').textContent,'Crystals');
  assert(d.querySelector('.shead .crys'),'balances in the pinned header'); assert(/\.shop \.stabs\{display:grid; grid-template-columns:repeat\(7/.test(html),'tabs are a 7 column grid'); assert(/\.shop \.shead\{position:sticky/.test(html)); });
await t('crates carry value tags from crystals per gem',()=>{ R.P.gems=1000*R.GEMX; R.P.pk={s:0,m:0,l:0,f:1}; show('crates'); const tg=[...d.querySelectorAll('[data-pack] .vtag')].map(x=>x.textContent);
  assert.deepEqual(tg,['+13%','Best value']); assert(d.querySelector('[data-pack="l"]').classList.contains('best')); });
await t('the first small crate is free and flagged',()=>{ R.P.gems=0; R.P.pk={s:0,m:0,l:0,f:0}; const h=show('daily'); assert(/data-stab="crates"[^>]*>.*?<i class="dot"/.test(h),'dot on Crystals');
  show('crates'); const b=d.querySelector('[data-pack="s"]'); assert(!b.disabled); assert.equal(b.querySelector('.vtag').textContent,'Free'); assert(/Claim/.test(b.textContent)); });
await t('a crate you cannot afford shows the gems missing',()=>{ R.P.gems=100*R.GEMX; R.P.pk={s:0,m:0,l:0,f:1}; show('crates'); const b=d.querySelector('[data-pack="l"]'); assert(b.classList.contains('short')&&!b.disabled,'dimmed but tappable (build 294)'); assert(new RegExp(String(450*R.GEMX)).test(b.textContent)&&new RegExp(350*R.GEMX+' more gems').test(b.textContent),'price and what is missing'); assert(d.querySelector('[data-pack="s"]').classList.contains('can'));
  b.click(); assert(!/data-pkt=/.test(d.getElementById('content').innerHTML),'no type sheet when short'); });
await t('buying a crate still pays the crystals and charges the gems',()=>{ const X=R.GEMX; R.P.gems=200*X; R.P.pk={s:0,m:0,l:0,f:1}; show('crates'); const c0=R.cry('pow')+R.cry('tmp')+R.cry('cap'); d.querySelector('[data-pack="m"]').click(); assert.equal(R.P.gems,200*X,'a crate tap opens the type pick first'); d.querySelector('[data-pkt="cap"]').click(); assert.equal(R.P.gems,50*X); assert.equal(R.cry('pow')+R.cry('tmp')+R.cry('cap')-c0,38); });
await t('opens on Daily when something is free, else on Crystals',()=>{ R.toArmory(); R.UI.stab=''; delete R.P.lgn; R.P.prog.belt.best=Math.max(1,R.P.prog.belt.best|0); R.UI.nav='shop'; R.renderArmory(); assert.equal(d.querySelector('.stab[aria-selected="true"]').dataset.stab,'daily'); });
await t('gem bundles show their bonus',()=>{ const h=show('gems'); assert(/\+9%/.test(h)&&/Best value/.test(h),h.slice(-600)); });
// build 267 copy rule (Keith: "make our descriptions of all tool tips as minimal as possible ... players don't need to know all the numbers")
const words=x=>String(x).replace(/<[^>]*>/g,' ').trim().split(/\s+/).filter(Boolean).length;
await t('tips are a few words with no numbers',()=>{ for(const k in R.COACH) for(const c of R.COACH[k]){ assert(words(c.x)<=6,k+': '+c.x); assert(!/\d/.test(c.x),k+': '+c.x); }
  for(const k of ['rock','dart','invader','chunk','swarm','shield','brute','boss','phantom','leech','tender','egg','regen','hatch','drop']){ assert(words(R.MOB[k].note)<=8,k); assert(!/\d/.test(R.MOB[k].note),k); } });
await t('level select boost reads Boost wheel (build 293, was Turret boost)',()=>{ R.toArmory(); R.UI.nav='battle'; R.P.wb=''; R.renderArmory(); const b=d.querySelector('[data-act="wheel"]'); assert(b,'wheel button shown'); { assert(/Boost wheel/.test(b.textContent)&&!/\d|%/.test(b.textContent),b.textContent); } });
assert.deepEqual(errs,[]); console.log('All '+n+' passed'); process.exit(0);
