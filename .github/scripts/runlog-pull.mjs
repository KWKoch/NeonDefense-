/* Reads every player's run log (the rl list inside each save, build 251) from Firestore, read-only, and prints it to the job log.
   Runs in the "Run log pull" workflow, signed in to Google Cloud with keyless GitHub sign-in as runlog-reader (Firestore viewer only).
   No account ids, names or times are printed: players are numbered by run count, and each run keeps only its game stats. */
const T=process.env.TOKEN, P=process.env.PROJECT||'neon-defense-71212';
const B=`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/users`;
let docs=[], pt='';
do { const r=await fetch(B+'?pageSize=300&mask.fieldPaths=data&mask.fieldPaths=updated'+(pt?'&pageToken='+encodeURIComponent(pt):''),{headers:{Authorization:'Bearer '+T}});
  if(!r.ok){ console.log('Firestore read failed: HTTP '+r.status+' '+(await r.text()).slice(0,300)); process.exit(1); }
  const j=await r.json(); docs=docs.concat(j.documents||[]); pt=j.nextPageToken||''; } while(pt);
const players=[];
const diag=[];
for(const d of docs){ let rl=[], s={}, raw=((d.fields||{}).data||{}).stringValue; try{ s=JSON.parse(raw||'{}'); rl=Array.isArray(s.rl)?s.rl:[]; }catch(e){ s={bad:1}; } if(rl.length) players.push(rl);
  const best=Object.values(s.prog||{}).reduce((a,q)=>Math.max(a,+(q&&q.best)||0),0);
  /* Dec 25 2026: how long ago the save last changed (minutes, no clock time) and its newest game events, to tell a crash (no run end) from a finished run */
  const upd=+(((d.fields||{}).updated||{}).integerValue||0), ago=upd?Math.round((Date.now()-upd)/60000):null;
  const ev=Array.isArray(s.ledger)?s.ledger.slice(-4).map(x=>String(x.k||'')+(x.d?':'+String(x.d).slice(0,24):'')).join(' | '):'-';
  const lastRun=rl.length?rl[rl.length-1]:null;
  diag.push({ago:ago??1e9,line:`SAVE last saved ${ago===null?'?':ago+' min'} ago, data ${raw?raw.length:'none ('+Object.keys(d.fields||{}).join('/')+')'} chars, best level ${best}, intro ${s.intro?1:0}, tutorial ${JSON.stringify(s.tut||{})}, runs ${Array.isArray(s.rl)?s.rl.length:'none'}${lastRun?' (last: build '+lastRun.b+' level '+lastRun.n+' '+lastRun.r+' wave '+lastRun.wv+'/'+lastRun.nw+')':''}, events ${ev}${s.bad?' (did not parse)':''}`}); }
diag.sort((x,y)=>x.ago-y.ago).forEach(l=>console.log(l.line));   /* Dec 24 2026: shape of each save (no ids), to see why a run log is missing */
players.sort((a,b)=>b.length-a.length);
const keep=r=>{ const o={}; for(const k of ['b','w','n','e','r','wv','nw','s','hp','md','wd','lo','lv','tn','c','rv','tw','hl','rg','hn']) if(k in r) o[k]=r[k]; return o; };
const since=+(process.env.SINCE_BUILD||0);
let runs=0; const lvl={};
players.forEach((rl,i)=>{ for(const r of rl){ if((+r.b||0)<since) continue; runs++; const k=(r.w||'?')+' '+(r.e?'elite ':'')+r.n, L=lvl[k]||(lvl[k]={runs:0,win:0,loss:0,quit:0,wave:[],hpWin:[]}); L.runs++; L[r.r]=(L[r.r]||0)+1; L.wave.push(r.wv+'/'+r.nw); if(r.r==='win') L.hpWin.push(r.hp);
  console.log('RUN P'+(i+1)+' '+JSON.stringify(keep(r))); } });
console.log(`SUMMARY accounts=${docs.length} players_with_runs=${players.length} runs=${runs}`);
for(const k of Object.keys(lvl).sort()) console.log('LEVEL '+k+' '+JSON.stringify(lvl[k]));
