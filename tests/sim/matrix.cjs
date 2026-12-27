/* Build 326 (Keith, Dec 26 2026: "build levels by the threat and power level matrix"): writes LVBAL_MX (toughness) and LVCNT (head count) into index.html.
   Toughness comes from the player's power: a meteor takes SHOTS(n) turret rounds from the average player going into level n. Every other mob keeps its
   proportion to a meteor. Head count comes from the threat budget: budget = K x CHK x power x sawtooth (level-budget.mjs), and the count factor puts the
   level's priced threat on it. Runs in the real game in a browser (Playwright): node tests/sim/matrix.cjs [--write] */
const fs=require('fs'), path=require('path');
let chromium; try{ ({chromium}=require('playwright')); }catch(e){ ({chromium}=require('/opt/node-tools/node_modules/playwright')); }
const ROOT=path.resolve(__dirname,'../..');
const J=f=>JSON.parse(fs.readFileSync(ROOT+'/tests/sim/'+f));
async function boot(root){ const b=await chromium.launch(), p=await b.newPage({viewport:{width:+(process.env.VW||390),height:+(process.env.VH||780)}});
  await p.addInitScript(()=>{ window.requestAnimationFrame=()=>0; });
  await p.route('**/*',r=>{ const u=new URL(r.request().url()); if(u.host!=='x.test') return r.abort(); const f=u.pathname.slice(1)||'index.html'; if(f==='cloud.js') return r.fulfill({body:'',contentType:'text/javascript'});
    try{ let body=fs.readFileSync(root+'/'+f); if(f==='index.html') body=body.toString().replace('window.__rr={','window.__rr={T:T,input:input,aimFor:aimFor,clk:clk,'); r.fulfill({body,contentType:f.endsWith('.html')?'text/html':'text/javascript'}); }catch(e){ r.fulfill({status:404,body:''}); } });
  await p.goto('http://x.test/index.html'); await p.waitForTimeout(800);
  const lib=fs.readFileSync(root+'/tests/sim/lib.mjs','utf8'); await p.addScriptTag({content:lib.slice(lib.indexOf('const CVAL')).replace(/export function/g,'function')+'\nwindow.__lib={econ,play,handAim};'});
  await p.evaluate(()=>{ const g=document.getElementById('gate'); if(g) g.hidden=true; }); return {b,p}; }
const SHOTS=n=>3.5+4.5*(n-6)/74;
const SAWP={1:0.86,2:0.93,3:0.97,4:1,5:1.12,6:0.96,7:1,8:1.03,9:1.06,0:1.1};
async function main(){
  const {b,p}=await boot(ROOT);
  const TP=J('threat-prices.json').squads, BP=J('brood-prices.json').mult, curve=J('power-curve.json').levels, K=J('budget-k.json').K, A=J('players.json').average;
  const targets={}; for(let n=6;n<=80;n++) targets[n]={shots:SHOTS(n),budget:K*(n>30?1.35:1)*curve[n].average*SAWP[n%10]};
  const res=await p.evaluate(([TP,BP,A,T])=>{ const R=window.__rr, E=window.__lib.econ(R), per=k=>TP[k].price/TP[k].hp, out={};
    const ph={rock:per('rock'),dart:per('dart'),swarm:per('swarmer pack (5)'),phantom:per('phantom'),leech:per('leech'),chunk:per('chunk'),regen:per('regen'),tender:per('tender'),egg:per('egg'),shield:per('shield'),brute:per('brute')}; ph.invader=ph.rock*1.1; ph.small=ph.rock; ph.hatch=ph.swarm;
    const MECHF={molt:1.12,food:1.06,harvest:0.95,shadow:1.05,sun:1};
    const start=n=>{ R.P=R.newP(); R.P.prog={belt:{best:80,sel:n,perf:{},eclr:{},stars:{}}}; R.startLevel(n,'belt',false); return R.G; };
    const measure=n=>{ const G=start(n); let raw=0,bodies=0; const by={};
      for(let w=1;w<=G.NW;w++){ G.enemies.length=0; G.wave=w; let W; try{ W=R.buildWave(n,w); }catch(e){ continue; } for(const q of W.ev){ try{ q.fn(); }catch(e){} }
        for(const e of G.enemies){ if(e.type==='boss'||e.type==='orb'||e.host) continue; const m=e.brood?((BP[e.type]||{}).b||1):e.inf?((BP[e.type]||{}).i||1):1; raw+=(e.maxhp+(e.bubMax||0))*(ph[e.type]||ph.rock)*m; bodies++; if(e.type==='shield') by.drone=[e.maxhp,e.bubMax]; } }
      for(const k of (R.BMECH[n]||[])) raw*=MECHF[k]||1; return {threat:raw,bodies,drone:by.drone||null,NW:G.NW,G}; };
    for(const n in T){ const t=T[n], gear=E.loadoutFor(+n,A.income,A.second,A.bias), shot=R.ST.dmg(gear.lv.dmg||0);
      R.LVCNT[n]=1; R.LVBAL[n]=1; let G=start(+n); G.hpS*=1000; G.enemies.length=0; R.spawn('rock',200,100,{}); const rock1=G.enemies[0].maxhp/1000/(G.mutHp||1);   /* a twist's health change stays on top of the matrix */
      const band=+(t.shots*shot/rock1).toPrecision(3); R.LVBAL[n]=band;
      let c=1, best=null; for(let i=0;i<8;i++){ R.LVCNT[n]=c; const m=measure(+n), off=m.threat/t.budget-1; if(!best||Math.abs(off)<Math.abs(best.off)) best={c:+c.toFixed(3),off,bodies:m.bodies,drone:m.drone,NW:m.NW}; if(Math.abs(off)<0.06) break; c=Math.min(2.5,Math.max(0.05,c*Math.pow(t.budget/m.threat,0.8))); }
      R.LVCNT[n]=best.c; out[n]={band,cnt:best.c,off:+best.off.toFixed(2),perWave:Math.round(best.bodies/best.NW),shot:+shot.toFixed(2),drone:best.drone}; }
    return out; },[TP,BP,A,targets]);
  await b.close();
  for(const n in res){ const r=res[n]; console.log(`L${n} band ${r.band} count x${r.cnt} per wave ${r.perWave} off budget ${Math.round(100*r.off)}%${r.drone?` drone ${r.drone[0]}+${r.drone[1]} dome`:''}`); }
  if(process.argv.includes('--write')){ let s=fs.readFileSync(ROOT+'/index.html','utf8'); const obj=k=>Object.entries(res).map(([n,r])=>n+':'+r[k]).join(',');
    s=s.replace(/const LVBAL_MX=\{[^}]*\};/,'const LVBAL_MX={'+obj('band')+'};').replace(/const LVCNT=\{[^}]*\};/,'const LVCNT={'+obj('cnt')+'};'); fs.writeFileSync(ROOT+'/index.html',s); console.log('wrote index.html'); }
}
module.exports={boot,ROOT,J};
if(require.main===module) main();
