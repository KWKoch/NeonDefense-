/* Human-style replay sim (Dec 22 2026, Keith: "make sure our testing is observing real human playstyle").
   Reads real run summaries (the run log, build 251: lines 'RUN P1 {...}' from the Run log pull workflow, or a JSON array) and replays each
   level the way the real player set it up: the same loadout and upgrade levels, level-up cards picked by the real player's own preferences
   (how often and how early each card was taken across their runs) instead of at random. The game's AI moves the turret; its effectiveness is
   scaled by an aim factor, and the factor that best matches the real waves reached (runs with no revive) is reported as the player's aim.
   Prints, per level setup: real results, the random-pick bot and the human-style bot at each aim, and the damage split real vs sim.
   Needs jsdom (npm i jsdom). Run: node tests/sim/human-sim.mjs runs.txt [seeds=10] [aims=0.6,0.8,1,1.2,1.4] */
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs';
const REPO=process.env.NDREPO||new URL('../..',import.meta.url).pathname.replace(/\/$/,'');
const SRC=process.argv[2], SEEDS=+(process.argv[3]||10), AIMS=(process.argv[4]||'0.6,0.8,1,1.2,1.4').split(',').map(Number);
if(!SRC){ console.log('usage: node tests/sim/human-sim.mjs runs.txt [seeds] [aims]'); process.exit(1); }
const txt=fs.readFileSync(SRC,'utf8').trim(); let runs=[];
if(txt.startsWith('[')) runs=JSON.parse(txt).map(r=>({p:'P1',r})); else for(const l of txt.split('\n')){ const m=l.match(/RUN (P\d+) (\{.*\})\s*$/); if(m) runs.push({p:m[1],r:JSON.parse(m[2])}); }
if(!runs.length){ console.log('no runs in '+SRC); process.exit(0); }
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
const noop=()=>{};
const vc=new VirtualConsole(); vc.on('jsdomError',noop);
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
  w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
}});
await new Promise(r=>setTimeout(r,300)); const w=dom.window, R=w.__rr; if(!R){ console.log('game did not load'); process.exit(1); }
{ const g=w.document.getElementById('gate'); if(g) g.hidden=true; }
/* each player's card preferences: one point per pick, plus a little for the first three picks of a run */
const pref={}; for(const {p,r} of runs){ const q=pref[p]||(pref[p]={}); (r.c||[]).forEach((c,i)=>{ q[c]=(q[c]||0)+1+Math.max(0,3-i)*0.25; }); }
function play(r,seed,aim,pw){
  R.MAN.ai=true; let s=seed*9301+r.n*49297+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done';
  P.prog={belt:{best:60,sel:r.n,perf:{},eclr:{},stars:{}}}; P.world=r.w||'belt'; P.lv=Object.assign({},r.lv||{}); if((+r.b||0)<264) for(const k of ['rate','lret','lramp','cyrech','cyrad','cyfrz','rchg','rwid','mortrech','mortrad']) if(P.lv[k]) P.lv[k]*=2;   /* build 264 doubled the long lines; older runs logged the old levels */ P.wown={}; for(const x of r.lo||[]) P.wown[x]=1;
  if(pw){ P.cu=Object.assign({},P.cu||{}); for(const c in pw) P.cu[c]=1; }
  for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of r.lo||[]) R.toggleEquip(x);
  const d0=R.ST.dmg; R.ST.dmg=l=>d0(l)*aim;
  try{ R.startLevel(r.n,P.world,!!r.e); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
    let steps=0; const MAX=30*60*40;
    while(steps<MAX&&G.state!=='won'&&G.state!=='over'){
      if(G.state==='cards'){ let i=Math.floor(w.Math.random()*G.offer.length);
        if(pw){ let b=-1; G.offer.forEach((c,k)=>{ const v=(pw[c.id]||0)+w.Math.random()*0.01; if(v>b){ b=v; i=k; } }); }
        R.pickCard(i); steps++; continue; }
      if(G.state!=='playing') G.state='playing';
      R.update(1/30); steps++; }
    return {won:G.state==='won',wave:G.state==='won'?G.NW:G.wave,hp:Math.round(100*G.hp/G.maxHp),wd:Object.assign({},(G.rl||{}).wd),md:Object.assign({},(G.rl||{}).md)};
  } finally { R.ST.dmg=d0; }
}
const pct=o=>{ const t=Object.values(o||{}).reduce((a,b)=>a+b,0)||1, r={}; for(const k of Object.keys(o||{}).sort((a,b)=>o[b]-o[a])) r[k]=Math.round(100*o[k]/t); return r; };
const add=(a,b)=>{ for(const k in b||{}) a[k]=(a[k]||0)+b[k]; return a; };
const med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[Math.floor((s.length-1)/2)]:null; };
/* group runs by player and level setup (level, elite, loadout, upgrades) */
/* group finished runs by player, level, elite and loadout; each setup replays with the upgrades of its newest run */
const groups={}; for(const x of runs){ const r=x.r; if(r.r==='quit') continue; const k=x.p+'|'+(r.w||'belt')+'|'+r.n+'|'+(r.e?1:0)+'|'+(r.lo||[]).slice().sort().join('+'); const g=groups[k]||(groups[k]={p:x.p,r:r,real:[]}); g.real.push(r); if((+r.b||0)>=(+g.r.b||0)) g.r=r; }
const quits=runs.filter(x=>x.r.r==='quit');
console.log(`HUMAN-SIM runs=${runs.length} (quits ${quits.length}, at waves ${quits.map(x=>x.r.wv+'/'+x.r.nw).join(' ')||'-'}) setups=${Object.keys(groups).length} seeds=${SEEDS}`);
for(const p in pref) console.log(`PREF ${p} ${Object.entries(pref[p]).sort((a,b)=>b[1]-a[1]).map(([c,v])=>c+':'+v.toFixed(1)).join(' ')}`);
for(const k in groups){ const g=groups[k], r=g.r, real=g.real, clean=real.filter(x=>!x.rv);
  const realWd=real.reduce((a,x)=>add(a,x.wd),{}), realMd=real.reduce((a,x)=>add(a,x.md),{});
  console.log(`\nSETUP ${g.p} ${r.w||'belt'} ${r.e?'elite ':''}${r.n} loadout ${(r.lo||[]).join('+')} upgrades (newest run) ${JSON.stringify(r.lv)} builds ${[...new Set(real.map(x=>x.b))].join(',')}`);
  console.log(`  REAL ${real.length} runs: ${real.filter(x=>x.r==='win').length} wins; waves ${real.map(x=>x.wv+(x.rv?'(revive)':'')).join(' ')} of ${r.nw}; damage ${JSON.stringify(pct(realWd))}; base hit by ${JSON.stringify(pct(realMd))}`);
  let best=null;
  for(const aim of AIMS) for(const [name,pw] of [['bot',null],['human',pref[g.p]]]){
    const out=[]; for(let sd=1;sd<=SEEDS;sd++) out.push(play(r,sd,aim,pw));
    const wins=out.filter(o=>o.won).length, mw=med(out.map(o=>o.wave));
    const wd=out.reduce((a,o)=>add(a,o.wd),{}), md=out.reduce((a,o)=>add(a,o.md),{});
    console.log(`  SIM ${name} aim ${aim}: ${wins}/${SEEDS} wins, median wave ${mw}, health on wins ${wins?Math.round(out.filter(o=>o.won).reduce((a,o)=>a+o.hp,0)/wins):'-'}%; damage ${JSON.stringify(pct(wd))}; base hit by ${JSON.stringify(pct(md))}`);
    if(name==='human'&&clean.length){ const target=clean.reduce((a,x)=>a+(x.r==='win'?r.nw:x.wv),0)/clean.length, d=Math.abs(mw-target); if(!best||d<best.d) best={aim,d,target}; }
  }
  if(best) console.log(`  AIM MATCH ${g.p}: human-style sim at aim ${best.aim} comes closest to the real waves reached (${best.target.toFixed(1)} average, runs with no revive)`);
}
process.exit(0);
