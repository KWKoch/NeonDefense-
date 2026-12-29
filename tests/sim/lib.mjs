/* Shared headless sim for balance checks (Dec 23 2026). Loads the real game page in jsdom, plays a level with the game's own AI
   standing in for the player, and models what a player can afford by a level. Needs jsdom (npm i jsdom).
   The average player is defined in tests/sim/players.json, tuned from real runs (see GAME-RULES.md). */
import fs from 'fs';
export const REPO=process.env.NDREPO||new URL('../..',import.meta.url).pathname.replace(/\/$/,'');
export async function boot(){
  let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ return null; }
  const html=fs.readFileSync(REPO+'/index.html','utf8').replace('<script type="module" src="cloud.js"></script>','')
    .replace('window.__rr={','window.__rr={T:T,input:input,aimFor:aimFor,clk:clk,');   /* sim-only hooks for the hand-aim model, added in memory (the game file is unchanged) */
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
   Build 309 (Keith, Dec 26 2026, "Build all of tonight's updates"): one base defense slot until the first elite clear, so on normal levels the player has the
   turret and ONE base defense. Level 1 buys the mortar (the guided start). Once the account level opens the chosen weapon w2 (WACCT) and it is affordable, the
   player buys it and equips it in place of the mortar. Account XP is modelled as XP_PER_CLEAR per first clear (10 for the clear + about two new stars;
   an assumption until real runs on this build come in). Then the cheapest upgrade line that fits is bought, repeatedly, for the turret and the equipped weapon;
   bias {line:factor} makes a line look factor times as cheap (the turret-first player favours the turret's lines). */
const CVAL=[1,4,12,40], CT=['pow','tmp','cap'], CW={pow:46,tmp:26,cap:28}, cty=t=>t==='rch'?'cap':t||'cap',   /* build 259 three crystals: Ruby pow, Diamond tmp, Olivine cap (old rch lines spend Olivine) */ HIDE=['cjmp','mortmax','fwid','sspd','lwid','barrels','cyfrz'],   /* build 273: same as the game's UP_HIDE (barrels and Long Freeze moved to cards, Pierce back) */ PRICE={mortar:15,laser:50,cryo:35,rail:35};
const XP_PER_CLEAR=20;
export function econ(R){
  const DL=R.DL||(n=>n<=5?n:5+(n-5)*2.25);   /* build 313: the game's own stretched scale */
  const topRar=n0=>{ const n=DL(n0), w=[100,n<3?0:20+1.5*n,n<10?0:8+1.6*(n-10),n<20?0:3+1.0*(n-20)]; let t=0; for(let i=0;i<4;i++) if(w[i]>0) t=i; return t; };
  const income=n=>{ const tot=(R.winDrops?R.winDrops(n,0.85,false,false):R.dropCount(n,0.85,false,false))*R.dropVal(n,false)+(R.isBoss(n)?2*CVAL[topRar(n)]:0), o={}; for(const t of CT) o[t]=tot*CW[t]/100; if(n<=5){ o.pow+=2*4/9; o.tmp+=2*3/9; o.cap+=2*2/9; } return o; };
  const lines=eq=>R.UPS.filter(u=>HIDE.indexOf(u.id)<0&&(u.tab==='turret'||eq===u.tab));
  const acct=xp=>{ let L=1; while(L<60&&xp>=R.ACCT_XP(L+1)) L++; return L; };
  function loadoutFor(n,f,w2,bias){
    const c={pow:0,tmp:0,cap:0}, lv={}, own=[]; let eq=null; const all=()=>c.pow+c.tmp+c.cap, L=id=>lv[id]||0;
    const spendAny=p=>{ let left=p; for(const t of CT.slice().sort((a,b)=>c[b]-c[a])){ const d=Math.min(left,c[t]); c[t]-=d; left-=d; if(left<=0) break; } };
    for(let k=1;k<n;k++){
      const g=income(k); for(const t of CT) c[t]+=g[t]*f;
      const capK=R.capFor?R.capFor(k):1;   /* build 313: line lengths grow by chapter of the best level reached (beating k) */
      if(k===1){ if(all()<PRICE.mortar) c.pow+=PRICE.mortar-all(); spendAny(PRICE.mortar); own.push('mortar'); eq='mortar'; }
      if(w2&&w2!=='mortar'&&own.indexOf(w2)<0&&acct(XP_PER_CLEAR*k)>=(R.WACCT[w2]||1)){ if(all()>=PRICE[w2]){ spendAny(PRICE[w2]); own.push(w2); eq=w2; } else continue; }   /* save up for it once it opens */
      for(;;){ let best=null,bc=1e9; for(const u of lines(eq)){ if(L(u.id)>=(u.max0?Math.round(u.max0*capK):u.max)) continue; const p=R.upCost(u,L(u.id)); const q=p/((bias&&bias[u.id])||1); if(c[cty(u.ty)]>=p&&q<bc){ best=u; bc=q; } } if(!best) break; c[cty(best.ty)]-=R.upCost(best,L(best.id)); lv[best.id]=L(best.id)+1; }
    }
    /* build 313: a player who has just bought a weapon keeps the stronger one equipped until the new one's lines catch up
       (the curve dipped at level 19 when a fresh cryo replaced a levelled mortar) */
    let use=eq; for(const o of own) if(power(lv,[o])>power(lv,[use])) use=o;
    /* build 339 (Keith, Dec 27 2026: "Your high-level winning weapon estimates don't take into account mortar at all. Why is that? And let's fix that."):
       the second slot is earned by beating level 40, so from level 41 a player who owns two weapons takes both (mortar stays from the early game) */
    /* build 358 (Keith, Dec 29 2026): both slots open from the start in the game. This model still equips one weapon until 41, so the power curve,
       budgets and Rules check bands are unchanged; a retune for two slots waits on Keith (GAME-RULES.md, build 358). */
    if(n>40&&own.length>=2) return {lv,own:own.slice().sort((a,b)=>power(lv,[b])-power(lv,[a])).slice(0,2),owned:own,buying:eq};
    return {lv,own:use?[use]:[],owned:own,buying:eq};
  }
  /* power rating: turret plus each owned weapon's damage output from its stat formulas (weights measured in sims of levels 3-16, build 239) */
  const WT={turret:0.47,mortar:1.5,cryo:2.74,rail:0.74,laser:0.56};
  function power(lv,own){ const ST=R.ST, L=id=>lv[id]||0;   /* build 313: loadoutFor already keeps each line inside its chapter's cap */
    let p=WT.turret*ST.dmg(L('dmg'))/ST.rate(L('rate'));   /* build 273: barrels are in-run cards, not part of the bought power */
    if(own.includes('mortar')) p+=WT.mortar*ST.mortdmg(L('mortdmg'))/ST.mortrech(L('mortrech'));
    if(own.includes('rail')) p+=WT.rail*ST.rdmg(L('rdmg'))/ST.rchg(L('rchg'));
    if(own.includes('cryo')) p+=WT.cryo*ST.cydps(L('cydps'))*ST.cyfrz(0)/ST.cyrech(L('cyrech'));   /* build 273: Long Freeze is a card (Permafrost) now */
    if(own.includes('laser')) p+=WT.laser*ST.ldps(L('ldps'))*(1+ST.lramp(L('lramp')))/2;
    return Math.round(p); }
  return {loadoutFor,power,income};
}
/* Hand aim (Phase 3, Dec 24 2026, Keith: "Teach the sim to aim"). Stands in for a player steering the turret with a thumb instead of the
   game's AI turret (which slews at a capped speed): the turret follows the thumb almost at once, as in the real game.
   The player sees each mob 'lag' seconds late, re-picks a target every 'react' seconds (nearest to landing and most harmful first, no slew cost,
   skipping cloaked mobs and kills already in flight), leads it from what they saw, and misses the ideal spot by a random 'err' pixels.
   hand = {lag, react, err}. */
export function handAim(w,R,h){
  const lag=h.lag??0.2, react=h.react??0.25, err=h.err??6, hist=new WeakMap(); let t=0, nextPick=0, tg=null, off=0;
  const gauss=()=>{ let u=0,v=0; while(!u) u=w.Math.random(); v=w.Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  const seen=e=>{ const a=hist.get(e); if(!a) return e; for(let i=a.length-1;i>=0;i--) if(a[i].t<=t-lag) return a[i]; return a[0]; };
  return {tick(dt){ t+=dt; const G=R.G; if(!G||!G.enemies) return;
    for(const e of G.enemies){ if(e.dead) continue; let a=hist.get(e); if(!a){ a=[]; hist.set(e,a); } a.push({t,x:e.x,y:e.y,vx:e.vx||0,vy:e.vy||0,r:e.r}); if(a.length>40) a.shift(); }
    if(t>=nextPick||!tg||tg.dead){ nextPick=t+react; off=gauss()*err;
      const pend=new Map(); for(const b of G.bullets) if(b.target&&!b.target.dead) pend.set(b.target,(pend.get(b.target)||0)+b.dmg);
      const shot=R.ST.dmg((R.P.lv||{}).dmg||0); let best=null,bs=-1e9;
      for(const e of G.enemies){ if(e.dead||e.y<-40||R.clk(e)||!hist.get(e)) continue; const s=seen(e), k=(e.res&&e.res.k)||1, p=pend.get(e)||0;
        if(p*k>=e.hp*0.98) continue; const left=Math.max(0.01,e.hp-p*k)/Math.max(0.01,shot*k);
        let sc=s.y+(e.dmg||0)*2+160*(1-Math.min(1,e.hp/(e.maxhp||e.hp)))+(300+3*(Math.min(e.dmg||0,40)+6))*Math.min(1,1/left)+Math.max(0,s.y-732*0.6)*0.9;
        if(left>6&&e.type!=='boss') sc-=Math.min(160,(left-6)*14);
        if(e===tg) sc+=45;
        if(sc>bs){ bs=sc; best=e; } }
      tg=best; }
    if(tg&&!tg.dead){ const s=seen(tg); R.input.active=true; R.input.x=R.aimFor({x:s.x+s.vx*lag,y:s.y+s.vy*lag,vx:s.vx,vy:s.vy,r:s.r})+off; }
    else R.input.active=false; }};
}
/* play one run; player = {aim, cards:{id:weight}, hand:{lag,react,err} (optional hand aim)} ; returns result, waves, base health % */
export function play(w,R,n,lv,own,seed,player,elite){
  R.MAN.ai=true; let s=seed*9301+n*49297+7; w.Math.random=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  R.P=R.newP(); const P=R.P; P.intro=true; P.tut={tour:1,run:1,grab:1,cmdrun:1,command:1}; P.gd='done';
  P.prog={belt:{best:60,sel:n,perf:{},eclr:{},stars:{}}}; P.world='belt'; P.slot2=1; P.lv=Object.assign({},lv); P.wown={}; for(const x of own) P.wown[x]=1;
  const pw=player&&player.cards; if(pw){ P.cu=Object.assign({},P.cu||{}); for(const c in pw) P.cu[c]=1; }
  for(const x of R.loadout().slice()) R.toggleEquip(x); for(const x of own) R.toggleEquip(x);
  const d0=R.ST.dmg, aim=player&&player.aim||1; R.ST.dmg=l=>d0(l)*aim;
  const hand=player&&player.hand?handAim(w,R,player.hand):null; if(hand) R.MAN.ai=false;
  try{ R.startLevel(n,'belt',!!elite); const G=R.G; G.teachQ=[]; const o=w.document.getElementById('teachov'); if(o) o.remove(); G.state='playing';
    let steps=0; const MAX=30*60*40;
    while(steps<MAX&&G.state!=='won'&&G.state!=='over'){
      if(G.state==='cards'){ let i=Math.floor(w.Math.random()*G.offer.length);
        if(pw){ let b=-1; G.offer.forEach((c,k)=>{ const v=(pw[c.id]||0)+w.Math.random()*0.01; if(v>b){ b=v; i=k; } }); }
        R.pickCard(i); steps++; continue; }
      if(G.state!=='playing') G.state='playing';
      if(hand) hand.tick(1/30);
      R.update(1/30); steps++; }
    return {won:G.state==='won',wave:G.state==='won'?G.NW:G.wave,NW:G.NW,hp:Math.round(100*G.hp/G.maxHp)};
  } finally { R.ST.dmg=d0; R.MAN.ai=true; if(R.input) R.input.active=false; }
}
