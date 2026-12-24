/* Shared headless sim for balance checks (Dec 23 2026). Loads the real game page in jsdom, plays a level with the game's own AI
   standing in for the player, and models what a player can afford by a level. Needs jsdom (npm i jsdom).
   The average player is defined in tests/sim/players.json, tuned from real runs (see GAME-RULES.md). */
import fs from 'fs';
export const REPO=process.env.NDREPO||new URL('../..',import.meta.url).pathname.replace(/\/$/,'');
export async function boot(){
  let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ return null; }
  const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','');
  const noop=()=>{}, vc=new VirtualConsole(); vc.on('jsdomError',noop);
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8123/index.html',virtualConsole:vc,beforeParse(w){
    const st={}; const ctx=new Proxy({},{get:(t,k)=>{ if(k in st) return st[k]; if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:(t,k,v)=>{ st[k]=v; return true; }});
    w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>''; w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
    w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
  await new Promise(r=>setTimeout(r,300)); const w=dom.window, R=w.__rr; if(!R) throw new Error('game did not load');
  { const g=w.document.getElementById('gate'); if(g) g.hidden=true; }
  return {w,R};
}
/* What a player who first-clears every level up to n-1 can afford going into n, with income scaled by f.
   Level 1 buys the mortar, level 2 the second barrel, then the second weapon w2, then the cheapest upgrade line that fits, repeatedly. */
const CVAL=[1,4,12,40], CT=['pow','tmp','cap'], CW={pow:46,tmp:26,cap:28}, cty=t=>t==='rch'?'cap':t,   /* build 259 three crystals: Ruby pow, Diamond tmp, Olivine cap (old rch lines spend Olivine) */ HIDE=['cjmp','mortmax','pierce','fwid','sspd','lwid'], PRICE={mortar:15,laser:50,cryo:35,rail:35};
export function econ(R){
  const DL=n=>n<=5?n:5+(n-5)*2.25;
  const topRar=n0=>{ const n=DL(n0), w=[100,n<3?0:20+1.5*n,n<10?0:8+1.6*(n-10),n<20?0:3+1.0*(n-20)]; let t=0; for(let i=0;i<4;i++) if(w[i]>0) t=i; return t; };
  const income=n=>{ const tot=(R.winDrops?R.winDrops(n,0.85,false,false):R.dropCount(n,0.85,false,false))*R.dropVal(n,false)+(R.isBoss(n)?2*CVAL[topRar(n)]:0), o={}; for(const t of CT) o[t]=tot*CW[t]/100; if(n<=5){ o.pow+=2*4/9; o.tmp+=2*3/9; o.cap+=2*2/9; } return o; };
  const lines=own=>R.UPS.filter(u=>HIDE.indexOf(u.id)<0&&(u.tab==='turret'||own.indexOf(u.tab)>=0));
  function loadoutFor(n,f,w2){
    const c={pow:0,tmp:0,cap:0}, lv={}, own=[]; const all=()=>c.pow+c.tmp+c.cap, L=id=>lv[id]||0;
    const spendAny=p=>{ let left=p; for(const t of CT.slice().sort((a,b)=>c[b]-c[a])){ const d=Math.min(left,c[t]); c[t]-=d; left-=d; if(left<=0) break; } };
    for(let k=1;k<n;k++){
      const g=income(k); for(const t of CT) c[t]+=g[t]*f;
      if(k===1){ if(all()<PRICE.mortar) c.pow+=PRICE.mortar-all(); spendAny(PRICE.mortar); own.push('mortar'); }
      if(k===2){ const u=R.UPS.find(u=>u.id==='barrels'), p=R.upCost(u,L('barrels')); if(c.cap<p) c.cap=p; c.cap-=p; lv.barrels=L('barrels')+1; }
      if(k>=2&&own.length<2&&w2){ if(all()>=PRICE[w2]){ spendAny(PRICE[w2]); own.push(w2); } else continue; }
      for(;;){ let best=null,bc=1e9; for(const u of lines(own)){ if(L(u.id)>=u.max) continue; const p=R.upCost(u,L(u.id)); if(c[cty(u.ty)]>=p&&p<bc){ best=u; bc=p; } } if(!best) break; c[cty(best.ty)]-=bc; lv[best.id]=L(best.id)+1; }
    }
    return {lv,own};
  }
  /* power rating: turret plus each owned weapon's damage output from its stat formulas (weights measured in sims of levels 3-16, build 239) */
  const WT={turret:0.47,mortar:1.5,cryo:2.74,rail:0.74,laser:0.56};
  function power(lv,own){ const ST=R.ST, L=id=>{ const v=lv[id]||0, u=R.UPS.find(x=>x.id===id); return u?Math.min(v,u.max):v; };
    let p=WT.turret*ST.dmg(L('dmg'))*(1+L('barrels'))/ST.rate(L('rate'));
    if(own.includes('mortar')) p+=WT.mortar*ST.mortdmg(L('mortdmg'))/ST.mortrech(L('mortrech'));
    if(own.includes('rail')) p+=WT.rail*ST.rdmg(L('rdmg'))/ST.rchg(L('rchg'));
    if(own.includes('cryo')) p+=WT.cryo*ST.cydps(L('cydps'))*ST.cyfrz(L('cyfrz'))/ST.cyrech(L('cyrech'));
    if(own.includes('laser')) p+=WT.laser*ST.ldps(L('ldps'))*(1+ST.lramp(L('lramp')))/2;
    return Math.round(p); }
  return {loadoutFor,power,income};
}
/* play one run; player = {aim, cards:{id:weight}} ; returns result, waves, base health % */
export function play(w,R,n,lv,own,seed,player,elite){
  R.MAN.ai=true; let s=seed*9301+n*49297+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done';
  P.prog={belt:{best:60,sel:n,perf:{},eclr:{},stars:{}}}; P.world='belt'; P.lv=Object.assign({},lv); P.wown={}; for(const x of own) P.wown[x]=1;
  const pw=player&&player.cards; if(pw){ P.cu=Object.assign({},P.cu||{}); for(const c in pw) P.cu[c]=1; }
  for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of own) R.toggleEquip(x);
  const d0=R.ST.dmg, aim=player&&player.aim||1; R.ST.dmg=l=>d0(l)*aim;
  try{ R.startLevel(n,'belt',!!elite); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
    let steps=0; const MAX=30*60*40;
    while(steps<MAX&&G.state!=='won'&&G.state!=='over'){
      if(G.state==='cards'){ let i=Math.floor(w.Math.random()*G.offer.length);
        if(pw){ let b=-1; G.offer.forEach((c,k)=>{ const v=(pw[c.id]||0)+w.Math.random()*0.01; if(v>b){ b=v; i=k; } }); }
        R.pickCard(i); steps++; continue; }
      if(G.state!=='playing') G.state='playing';
      R.update(1/30); steps++; }
    return {won:G.state==='won',wave:G.state==='won'?G.NW:G.wave,NW:G.NW,hp:Math.round(100*G.hp/G.maxHp)};
  } finally { R.ST.dmg=d0; }
}
