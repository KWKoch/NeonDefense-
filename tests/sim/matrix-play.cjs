/* Plays levels in a browser with the average player's model gear (same setup as tests/rules.test.mjs). node tests/sim/matrix-play.cjs 8,9,10 [seeds per weapon] */
const {boot,ROOT,J}=require('./matrix.cjs');
(async()=>{ const lv=process.argv[2].split(',').map(Number), seeds=+(process.argv[3]||4), A=J('players.json').average, {b,p}=await boot(ROOT);
  for(const n of lv){ const r=await p.evaluate(([A,n,seeds])=>{ const R=window.__rr, L=window.__lib, E=L.econ(R), gs=[], seen=new Set(); for(const w2 of ['laser','cryo','rail']){ const g=E.loadoutFor(n,A.income,w2,A.bias), k=JSON.stringify(g.lv)+g.own; if(!seen.has(k)){ seen.add(k); gs.push(g); } }
      const out=[]; for(const g of gs) for(let s=1;s<=seeds;s++) out.push(L.play(window,R,n,g.lv,g.own,s,A,false)); return out; },[A,n,seeds]);
    const w=r.filter(o=>o.won); console.log(`L${n} wins ${w.length}/${r.length} base ${w.length?Math.round(w.reduce((a,o)=>a+o.hp,0)/w.length):0}%${r.length>w.length?' lost at '+r.filter(o=>!o.won).map(o=>o.wave+'/'+o.NW).join(' '):''}`); }
  await b.close(); })();
