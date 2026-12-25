/* Dec 25 2026 (Keith: "Evaluate the Gem earn per level, I've almost got enough for a premium skin after half a day of play"): read-only.
   Loads each save from Firestore into the real game (jsdom) and works out where its gems came from, using the game's own reward rules:
   first clears, replays, stars, elite clears, halfway bonuses, achievements (with when each was earned), welcome package, ledger events (chest, ad gems,
   gem spends). Prints no ids, names or clock times: saves are numbered, times are hours since the save's first run. */
import fs from 'fs';
import {JSDOM,VirtualConsole} from 'jsdom';
const T=process.env.TOKEN, PR=process.env.PROJECT||'neon-defense-71212';
const B=`https://firestore.googleapis.com/v1/projects/${PR}/databases/(default)/documents/users`;
let docs=[], pt='';
do { const r=await fetch(B+'?pageSize=300&mask.fieldPaths=data'+(pt?'&pageToken='+encodeURIComponent(pt):''),{headers:{Authorization:'Bearer '+T}});
  if(!r.ok){ console.log('Firestore read failed: HTTP '+r.status); process.exit(1); } const j=await r.json(); docs=docs.concat(j.documents||[]); pt=j.nextPageToken||''; } while(pt);
const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8').replace('<script type="module" src="cloud.js"></script>','')
  .replace('window.__rr={','window.__rr={achList:achList,ECON:ECON,DL:DL,DS:DS,WELCOME:WELCOME,');   /* read-only hooks, added in memory */
const noop=()=>{}, vc=new VirtualConsole(); vc.on('jsdomError',noop);
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
  const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):/create(Linear|Radial)Gradient|createPattern/.test(k)?()=>({addColorStop:noop}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):noop,set:()=>true});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
  w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
await new Promise(r=>setTimeout(r,400)); const R=dom.window.__rr; if(!R){ console.log('game did not load'); process.exit(1); }
const {achList,ECON,DL,DS,WELCOME}=R; const passActive=R.passActive;
let k=0;
for(const d of docs){ const raw=((d.fields||{}).data||{}).stringValue; let s; try{ s=JSON.parse(raw||'{}'); }catch(e){ continue; }
  const best=Object.values(s.prog||{}).reduce((a,q)=>Math.max(a,+(q&&q.best)||0),0); if(best<3) continue; k++;
  R.hydrate(raw); const P=R.P;
  const out=(()=>{ const o={first:0,perfect:0,stars:0,full:0,elite:0,ff:0,levels:[]};
    for(const wid in P.prog){ const q=P.prog[wid]||{}; for(let n=1;n<=(q.best|0);n++){ const g=Math.max(2,Math.ceil((2+Math.floor(DL(n)/6))*DS(n))); o.first+=g; o.levels.push(n+':'+g);
        if((q.perf||{})[n]) o.perfect+=Math.ceil(DS(n)); const b=((q.stars||{})[n])|0; if(b&2) o.stars+=ECON.starGems[1]; if(b&4) o.stars+=ECON.starGems[2]; if(b===7) o.full+=ECON.fullGems; }
      for(const n in (q.eclr||{})) if(q.eclr[n]) o.elite+=Math.max(2,Math.ceil((2+Math.floor(DL(+n)/6))*2*DS(+n)));
      for(const n in (q.ff||{})){ const v=q.ff[n]|0; if(v&1) o.ff+=2; if(v&2) o.ff+=3; } }
    const st=P.st||{}, ach=st.ach||{}, tiers=[0,0,0,0]; let ag=0; const at=[];
    for(const a of achList()){ if(ach[a.id]){ tiers[a.tier]++; ag+=ECON.achGems[a.tier]||0; at.push([+ach[a.id]||0,ECON.achGems[a.tier]||0,a.tier]); } }
    o.ach={gems:ag,tiers:tiers,at:at}; o.welcome=P.tw?WELCOME.gems:0; o.gift=(P.rdm||{}).tg1?1:0; o.gems=P.gems|0; o.pass=!!passActive();
    o.skins=JSON.stringify((P.skin||{}).own||{}); o.spins=P.spins|0; o.pk=JSON.stringify(P.pk||{}); o.slot2=P.slot2|0;
    return o; })();
  const rl=Array.isArray(s.rl)?s.rl:[], t0=rl.length?Math.min(...rl.map(r=>+r.t||Infinity)):0, h=x=>t0?((x-t0)/3600e3).toFixed(1):'?';
  const wins={}; let replays=0, battle=0; for(const r of rl){ battle+=+r.s||0; if(r.r==='win'){ const key=(r.w||'')+(r.e?'e':'')+r.n; wins[key]=(wins[key]||0)+1; } } for(const k2 in wins) replays+=Math.max(0,wins[k2]-1);
  const led={}; for(const e of (s.ledger||[])) led[e.k]=(led[e.k]||0)+1;
  const ledSpan=(s.ledger||[]).length?h((s.ledger||[])[0].t)+' to '+h((s.ledger||[])[(s.ledger||[]).length-1].t)+' h':'-';
  const earlyAch=out.ach.at.filter(x=>t0&&x[0]>=t0).reduce((a,x)=>a+x[1],0), preAch=out.ach.at.filter(x=>!t0||x[0]<t0).reduce((a,x)=>a+x[1],0);
  console.log(`SAVE ${k}: gems now ${out.gems}, best level ${best}, pass ${out.pass}, runs ${rl.length} (battle time ${(battle/3600).toFixed(1)} h, span of runs ${rl.length?h(Math.max(...rl.map(r=>+r.end||+r.t||0))):'?'} h)`);
  console.log(`  earned (from the game's rules): first clears ${out.first}, perfect bonus ${out.perfect}, stars ${out.stars} + all-three ${out.full}, elite clears ${out.elite}, halfway bonuses ${out.ff}, replays ~${replays} (1 each), achievements ${out.ach.gems} (tiers ${out.ach.tiers.join('/')}; ${earlyAch} earned during the run log, ${preAch} before it), welcome ${out.welcome}, tester gift ${out.gift?'claimed':'no'}`);
  console.log(`  ledger (last 100 events, ${ledSpan}): ${JSON.stringify(led)}; owned skins ${out.skins}; spins ${out.spins}; crates ${out.pk}; slot2 ${out.slot2}`);
  const byHour={}; for(const x of out.ach.at){ if(!t0||x[0]<t0) continue; const b=Math.floor((x[0]-t0)/3600e3); byHour[b]=(byHour[b]||0)+x[1]; } console.log('  achievement gems by hour since first logged run: '+JSON.stringify(byHour));
  console.log('  first-clear gems per level: '+out.levels.join(' '));
}
console.log('SAVES '+k);
process.exit(0);
