/* Build 326: the sims check every level matrix.cjs built and move the HEAD COUNT until the average player wins at the chapter's aim. Health never goes
   below the matrix toughness (a drone's dome stays a dome); only when the count is maxed out does health go up. Waves stay between MINW and MAXW mobs.
   node tests/sim/matrix-tune.cjs first last step out.json */
const fs=require('fs'); const {boot,ROOT,J}=require('./matrix.cjs');
const MINW=6, MAXW=55;
const AIM=n=>n<=30?(n%10===1?0.9:(n%10===0||n%10===5)?0.5:0.75):(n%10===1?0.75:n%10===5?0.33:n%10===0?0.3:0.5);
(async()=>{ const [a,z,step,out]=process.argv.slice(2), A=J('players.json').average, {b,p}=await boot(ROOT), res={};
  for(const n of (a.includes(',')?a.split(',').filter(Boolean).map(Number):Array.from({length:Math.floor((+z-+a)/+step)+1},(_,i)=>+a+i*+step))){
    await p.evaluate(([A,n,MINW,MAXW])=>{ const R=window.__rr, L=window.__lib, E=L.econ(R), gs=[], seen=new Set(); for(const w2 of ['laser','cryo','rail']){ const g=E.loadoutFor(n,A.income,w2,A.bias), k=JSON.stringify(g.lv)+g.own; if(!seen.has(k)){ seen.add(k); gs.push(g); } }
      const band=R.LVBAL[n], c0=R.LVCNT[n];
      const bodies=()=>{ R.P=R.newP(); R.P.prog={belt:{best:80,sel:n,perf:{},eclr:{},stars:{}}}; R.startLevel(n,'belt',false); const G=R.G; let t=0,w0=0; for(let w=1;w<=G.NW;w++){ G.enemies.length=0; G.wave=w; let W; try{W=R.buildWave(n,w);}catch(e){continue;} for(const q of W.ev){ try{q.fn();}catch(e){} } t+=G.enemies.filter(e=>e.type!=='boss'&&e.type!=='orb'&&!e.host).length; w0++; } G.enemies.length=0; return t/w0; };
      const perAt=c=>{ R.LVCNT[n]=c; return bodies(); };
      /* smallest and largest count factor that keep waves inside MINW..MAXW */
      const grid=[0.05,0.08,0.12,0.18,0.25,0.35,0.5,0.7,1,1.4,2,2.8,4], per=grid.map(perAt); let lo=grid.find((c,i)=>per[i]>=MINW)||4; const hi=[...grid].reverse().find(c=>per[grid.indexOf(c)]<=MAXW&&c>=lo)||lo;
      const set=d=>{ const want=c0*d, c=Math.min(hi,Math.max(lo,want)); R.LVCNT[n]=c; R.LVBAL[n]=band*(want>hi?want/hi:want<lo?Math.max(0.5,want/lo):1); return {c,band:R.LVBAL[n]}; };
      window.__t={n,gs,set,A}; },[A,n,MINW,MAXW]);
    const trial=d=>p.evaluate(d=>{ const R=window.__rr, L=window.__lib, {n,gs,set,A}=window.__t, s=set(d); let w=0,t=0; const per=gs.length>2?5:gs.length>1?7:12;
      for(const g of gs) for(let k=1;k<=per;k++){ const o=L.play(window,R,n,g.lv,g.own,k,A,false); t++; if(o.won) w++; } return {w:w/t,c:+s.c.toFixed(3),band:+s.band.toPrecision(3)}; },d);
    const aim=AIM(n); let lo=Math.log(0.05), hi=Math.log(40), best=null;
    for(let i=0;i<8;i++){ const mid=i===0?0:(lo+hi)/2, r=await trial(Math.exp(mid)); const err=Math.abs(r.w-aim); if(!best||err<best.err) best={...r,err};
      if(err<=0.09) break; if(r.w>aim) lo=mid; else hi=mid; }
    res[n]={band:best.band,cnt:best.c,win:+best.w.toFixed(2),aim}; console.log(`L${n} aim ${aim} got ${best.w.toFixed(2)} count x${best.c} band ${best.band}`); fs.writeFileSync(out,JSON.stringify(res)); }
  await b.close(); })();
