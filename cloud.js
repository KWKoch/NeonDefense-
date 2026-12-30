import { firebaseConfig } from './firebase-config.js';
const V='10.14.1', B='https://www.gstatic.com/firebasejs/'+V+'/';
// Apple provider is not configured in the Firebase project yet; flip when it is.
const APPLE_ENABLED=false;
const HINT='nd-signed-in'; // set while a user is signed in; lets a returning player in if the SDK can't load offline
const R=window.RRcloud={enabled:false,user:null,status:'',error:'',apple:APPLE_ENABLED,hold:false,push(){},action(){}};
const ping=()=>dispatchEvent(new Event('rrcloud'));
const $=id=>document.getElementById(id);
const standalone=()=>{ try{ return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches; }catch(e){ return false; } };

/* iPhone and iPad: Firebase's own Google sign-in (pop-up or redirect) breaks when Safari partitions storage ("missing initial state"), so Apple devices use Google's Identity Services button,
   which returns a signed token straight to this page. The web client's authorized JavaScript origins must include this site. */
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||/[?&]ios=1/.test(location.search);
const GSI_CLIENT='765536504125-t8d04ehque2n3tvbbm0gfgroltmllt2j.apps.googleusercontent.com';
let gsiState=0;   /* 0 not loaded, 1 loading, 2 ready, 3 failed */
function gsiButton(box,fallback){
  const draw=()=>{ if(!window.google||!google.accounts||!google.accounts.id){ fallback(); return; }
    try{ if(gsiState!==2){ google.accounts.id.initialize({client_id:GSI_CLIENT,callback:r=>{ if(window.RRcloud&&RRcloud.gis&&r&&r.credential) RRcloud.gis(r.credential); },ux_mode:'popup',auto_select:false,cancel_on_tap_outside:true}); gsiState=2; }
      const d=document.createElement('div'); d.style.cssText='display:flex;justify-content:center;margin:8px 0'; box.appendChild(d);
      google.accounts.id.renderButton(d,{theme:'filled_blue',size:'large',shape:'pill',text:'signin_with',width:260}); }catch(e){ fallback(); } };
  if(window.google&&google.accounts&&google.accounts.id){ draw(); return; }
  if(gsiState===3){ fallback(); return; }
  const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true; s.onload=draw; s.onerror=()=>{ gsiState=3; fallback(); }; document.head.appendChild(s); gsiState=1;
}

/* ---- sign-in gate: covers the whole app until a signed-in user exists ---- */
const gate={
  open(msg,showBtns,err){
    $('gate').hidden=false; $('gateMsg').textContent=msg||''; $('gateErr').textContent=err||'';
    try{ let v=$('gateVer'); if(!v){ v=document.createElement('div'); v.id='gateVer'; v.style.cssText='margin-top:14px;font-size:11px;opacity:.5;text-align:center'; $('gateErr').parentNode.appendChild(v); } v.textContent='build '+(window.__BUILD||'')+(IOS?' \u00b7 iOS':''); }catch(e){}
    const b=$('gateBtns'); b.innerHTML='';
    if(showBtns){
      const mk=(a,label)=>{ const x=document.createElement('button'); x.className='btn big'; x.type='button'; x.textContent=label; x.onclick=()=>R.action(a); b.appendChild(x); };
      if(IOS) gsiButton(b,()=>{ $('gateErr').textContent=nice({code:'nd/ios-gis'}); }); else mk('google','Sign in with Google');
      if(APPLE_ENABLED) mk('apple','Sign in with Apple');
    }
  },
  close(){ $('gate').hidden=true; }
};
const signInScreen=err=>navigator.onLine
  ? gate.open('Sign in to play. Your progress is saved to your account.',true,err)
  : gate.open('Connect to the internet to sign in.',false,err);
addEventListener('online',()=>{ if(!R.user&&!$('gate').hidden&&R.enabled) signInScreen(); });
addEventListener('offline',()=>{ if(!R.user&&!$('gate').hidden&&R.enabled) signInScreen(); });

if(!firebaseConfig.apiKey||firebaseConfig.apiKey==='PASTE_ME'){ console.info('Cloud off: no firebase-config.js values'); gate.close(); }
else (async()=>{
  let F,A,auth,db;
  try{
    let app; [{initializeApp:app},A,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
    auth=A.getAuth(app(firebaseConfig)); db=F.getFirestore(auth.app);
  }catch(e){
    console.warn('cloud init failed',e);
    // SDK unavailable (offline, never cached). Returning players may keep playing locally; new players must connect.
    if(localStorage.getItem(HINT)) gate.close(); else gate.open('Connect to the internet to sign in.',false);
    return;
  }
  const SKEY='rave-rampart-v5';
  // progress score: more levels + more upgrades wins when local and cloud differ (integer, rules require int)
  const score=j=>{ try{ const o=JSON.parse(j); let n=0; for(const k in (o.prog||{})) n+=(o.prog[k].best||0)*10+Object.keys(o.prog[k].perf||{}).length+Object.keys(o.prog[k].eclr||{}).length*2; for(const k in (o.lv||{})) n+=o.lv[k]; for(const k in ((o.cmd||{}).own||{})) n+=((+o.cmd.own[k]||0)+1)*25; n+=Object.keys((o.vault||{}).items||{}).length; return Math.round(n)||0; }catch(e){ return -1; } };
  const mine=u=>F.doc(db,'users',u.uid);
  /* Structured, queryable summary of the account (levels, accomplishments, wallet, entitlements) stored next to the full save blob. Client-reported: the blob stays the source of truth until purchases are verified server-side. */
  const summary=j=>{ try{ const o=JSON.parse(j||'{}'), best={}; let perfect=0, elite=0, cards=0;
      for(const k in (o.prog||{})){ const q=o.prog[k]||{}; best[k]=Math.max(0,Math.floor(+q.best||0)); perfect+=Object.keys(q.perf||{}).length; elite+=Object.keys(q.eclr||{}).length; }
      cards=Math.floor(cryBal(o));
      return {best,perfect,elite,cards,gems:Math.max(0,Math.floor(+o.gems||0)),pass:Math.max(0,Math.floor(+o.pass||0)),starter:o.starter?1:0,
        upgrades:Object.values(o.lv||{}).reduce((a,b)=>a+(+b||0),0),mastery:Object.values(o.cm||{}).reduce((a,b)=>a+(+b||0),0),worlds:Object.keys(o.own||{}).length,build:+o.build||0,ach:Object.keys((o.st||{}).ach||{}).length,stars:Object.values(o.prog||{}).reduce((t,q)=>t+Object.values((q||{}).stars||{}).reduce((u,m)=>u+[1,2,4].filter(b=>(+m||0)&b).length,0),0),frags:0}; }catch(e){ return {}; } };
  const ledger=j=>{ try{ const l=JSON.parse(j||'{}').ledger; return Array.isArray(l)?l.slice(-100).map(x=>({t:Math.floor(+x.t||0),k:String(x.k||'').slice(0,24),d:String(x.d||'').slice(0,60)})):[]; }catch(e){ return []; } };
  const rec=j=>({data:j||'{}',score:Math.max(0,score(j||'{}')),updated:Date.now(),stats:summary(j),ledger:ledger(j)});
  /* Field-level merge for first sign-in on a device: take the save with more progress as the base, then keep anything the other one has that must never be lost. */
  /* Combat record: counters keep the larger value, mob sightings per world are a union, achievements are a union (earliest unlock time wins). */
  const maxObj=(x,y)=>{ const r=Object.assign({},x||{}); for(const k in (y||{})) r[k]=Math.max(+r[k]||0,+y[k]||0); return r; };
  /* Crystals: five types, a ledger of earned (ce) and spent (cs). A save from before build 104 holds per-weapon piles (inv) and shards (frag/fe/fs);
     it counts as earned crystals at forge value (Rare 4, Epic 12.5, Legendary 40, 4 shards = 1), the same conversion the game uses on load. */
  const CRYT=['pow','tmp','rch','cap','frt'], CVM=[1,4,12.5,40];
  const cryLegacy=x=>{ const r={pow:0,tmp:0,rch:0,cap:0,frt:0}, ty=k=>{ k=String(k); return k.indexOf('.')>=0?k.split('.')[1]:k; }, add=(k,v)=>{ const t=ty(k); if(t in r&&v>0) r[t]+=v; };
    const inv=(x&&x.inv)||{}; for(const k in inv) if(Array.isArray(inv[k])) for(let i=0;i<4;i++) add(k,Math.max(0,+inv[k][i]||0)*CVM[i]);
    const fe=x&&x.fe&&typeof x.fe==='object'?x.fe:null, fs=(x&&x.fs)||{}, fr=(x&&x.frag)||{};
    new Set(Object.keys(fe||{}).concat(Object.keys(fr))).forEach(k=>{ add(k,(fe?Math.max(0,(+fe[k]||0)-(+fs[k]||0)):Math.max(0,+fr[k]||0))/4); });
    CRYT.forEach(t=>{ r[t]=Math.ceil(r[t]-1e-9); }); return r; };
  const cryBal=x=>{ if(x&&x.ce){ let n=0; for(const t of CRYT) n+=Math.max(0,(+x.ce[t]||0)-(+((x.cs||{})[t])||0)); return n; } const r=cryLegacy(x); return CRYT.reduce((a,t)=>a+r[t],0); };
  const mergeSt=(x,y)=>{ x=x||{}; y=y||{}; const r={v:1,bf:(x.bf||y.bf)?1:0,enc:maxObj(x.enc,y.enc),kill:maxObj(x.kill,y.kill),leak:maxObj(x.leak,y.leak),rz:maxObj(x.rz,y.rz),hold:maxObj(x.hold,y.hold),w:{},world:{},ach:{}};
    for(const w of new Set([...Object.keys(x.w||{}),...Object.keys(y.w||{})])){ r.w[w]={}; const p=(x.w||{})[w]||{}, q=(y.w||{})[w]||{};
      for(const m of new Set([...Object.keys(p),...Object.keys(q)])){ const a=p[m]||[], b=q[m]||[]; r.w[w][m]=[0,1,2,3,4,5].map(i=>Math.max(+a[i]||0,+b[i]||0)); } }
    for(const w of new Set([...Object.keys(x.world||{}),...Object.keys(y.world||{})])) r.world[w]=Object.assign({},(x.world||{})[w],(y.world||{})[w]);
    r.pwm=(x.pwm||y.pwm)?1:0; r.am2=(x.am2||y.am2)?1:0; r.cpb=Math.max(+x.cpb||0,+y.cpb||0); r.pw={};
    for(const wd of new Set([...Object.keys(x.pw||{}),...Object.keys(y.pw||{})])){ const p=(x.pw||{})[wd]||{}, q=(y.pw||{})[wd]||{}, o={enc:maxObj(p.enc,q.enc),kill:maxObj(p.kill,q.kill),leak:maxObj(p.leak,q.leak),rz:maxObj(p.rz,q.rz),hold:maxObj(p.hold,q.hold),mk:maxObj(p.mk,q.mk),w:{}};
      for(const w of new Set([...Object.keys(p.w||{}),...Object.keys(q.w||{})])){ o.w[w]={}; const pa=(p.w||{})[w]||{}, qa=(q.w||{})[w]||{};
        for(const m of new Set([...Object.keys(pa),...Object.keys(qa)])){ const a=pa[m]||[], b=qa[m]||[]; o.w[w][m]=[0,1,2,3,4,5].map(i=>Math.max(+a[i]||0,+b[i]||0)); } }
      r.pw[wd]=o; }
    for(const k of new Set([...Object.keys(x.ach||{}),...Object.keys(y.ach||{})])){ const a=+(x.ach||{})[k]||0, b=+(y.ach||{})[k]||0; r.ach[k]=a&&b?Math.min(a,b):(a||b); }
    /* build 377: claimed award rewards (acc) are a union too, so a reward claimed on any device is never paid again */
    if(x.acc||y.acc){ r.acc={}; for(const k of new Set([...Object.keys(x.acc||{}),...Object.keys(y.acc||{})])){ const a=+(x.acc||{})[k]||0, b=+(y.acc||{})[k]||0; r.acc[k]=a&&b?Math.min(a,b):(a||b); } }
    return r; };
  /* Level stars are per-level bitmasks (1 clear, 2 held at the ozone, 4 featured mob held): OR them so neither device loses a star. */
  const mergeStars=(o,a,b)=>{ const pa=(a&&a.prog)||{}, pb=(b&&b.prog)||{}; o.prog=o.prog||{};
    for(const w of new Set([...Object.keys(pa),...Object.keys(pb)])){ const sa=(pa[w]||{}).stars||{}, sb=(pb[w]||{}).stars||{}, r={};
      for(const n of new Set([...Object.keys(sa),...Object.keys(sb)])) r[n]=((+sa[n]||0)|(+sb[n]||0))&7;
      const qa=pa[w]||{}, qb=pb[w]||{}; o.prog[w]=o.prog[w]||{}; o.prog[w].stars=r;
      o.prog[w].best=Math.max(+qa.best||0,+qb.best||0); o.prog[w].perf=Object.assign({},qb.perf||{},qa.perf||{}); o.prog[w].eclr=Object.assign({},qb.eclr||{},qa.eclr||{}); o.prog[w].bw=maxObj(qa.bw,qb.bw); { const fa=qa.ff||{}, fb=qb.ff||{}, f={}; for(const k of new Set([...Object.keys(fa),...Object.keys(fb)])) f[k]=((+fa[k]||0)|(+fb[k]||0))&3; o.prog[w].ff=f; } if(!o.prog[w].sel) o.prog[w].sel=qa.sel||qb.sel||1; } };
  const merge=(lj,cj)=>{ try{
      const l=JSON.parse(lj||'{}'), c=JSON.parse(cj||'{}'); { const ea=+l.epoch||0, eb=+c.epoch||0; if(ea!==eb) return ea>eb?lj:cj; } const cloudWins=score(cj)>score(lj||'{}'), a=cloudWins?c:l, b=cloudWins?l:c, o=JSON.parse(JSON.stringify(a));
      const maxMap=(k)=>{ o[k]=Object.assign({},b[k]||{},a[k]||{}); for(const i in (b[k]||{})) o[k][i]=Math.max(+(a[k]||{})[i]||0,+(b[k]||{})[i]||0); };
      maxMap('lv'); maxMap('cm'); o.seen=Object.assign({},b.seen||{},a.seen||{}); o.seenW=Object.assign({},b.seenW||{},a.seenW||{}); o.own=Object.assign({},b.own||{},a.own||{}); if(a.wown||b.wown) o.wown=Object.assign({},b.wown||{},a.wown||{}); if(a.cu||b.cu) o.cu=Object.assign({},b.cu||{},a.cu||{}); if(a.cb||b.cb) o.cb=maxObj(a.cb,b.cb);
      o.st=mergeSt(a.st,b.st); mergeStars(o,a,b); { const side=x=>x.ce?{e:x.ce,s:x.cs||{}}:{e:cryLegacy(x),s:{}}, sa=side(a), sb=side(b); o.ce=maxObj(sa.e,sb.e); o.cs=maxObj(sa.s,sb.s); }
      { const ca=a.cmd||{}, cb=b.cmd||{}, tl={}; const rs=maxObj(ca.rs,cb.rs); for(const id of new Set([...Object.keys(ca.tl||{}),...Object.keys(cb.tl||{})])){ const ra=+(ca.rs||{})[id]||0, rb=+(cb.rs||{})[id]||0; tl[id]=ra>rb?Object.assign({},(ca.tl||{})[id]):rb>ra?Object.assign({},(cb.tl||{})[id]):maxObj((ca.tl||{})[id],(cb.tl||{})[id]); } const own=Object.assign({},cb.own||{},ca.own||{}); for(const id in (cb.own||{})) own[id]=Math.max(+(ca.own||{})[id]||0,+cb.own[id]||0); o.tut=Object.assign({},b.tut||{},a.tut||{}); o.cmd=Object.assign({},cb,ca,{eq:ca.eq||cb.eq||'warden',own:own,tl:tl,rs:rs});
        /* talent builds (bd, bi, lost) travel together from the side with the newer build version bv; a side that has builds beats one that has none */
        { const rk=x=>2*(+x.bv||0)+(Array.isArray(x.bd)?1:0), bp=rk(cb)>rk(ca)?cb:ca; if(Array.isArray(bp.bd)){ o.cmd.bd=JSON.parse(JSON.stringify(bp.bd)); o.cmd.bi=+bp.bi||0; o.cmd.lost=+bp.lost||0; o.cmd.bv=+bp.bv||0; } else { delete o.cmd.bd; delete o.cmd.bi; delete o.cmd.lost; delete o.cmd.bv; }
          const bs=Math.max(+ca.bs||0,+cb.bs||0); if(bs) o.cmd.bs=bs; } }
      { const ka=a.skin||{}, kb=b.skin||{}, oa=ka.own||{}, ob=kb.own||{};   /* build 201 skins: owned skins from either side; the equipped pick from the winning side */
        if(a.skin||b.skin) o.skin={own:{t:Object.assign({},ob.t||{},oa.t||{}),r:Object.assign({},ob.r||{},oa.r||{})},t:ka.t||kb.t||'std',r:ka.r||kb.r||'std'}; }
      o.vault={v:1,items:maxObj((a.vault||{}).items,(b.vault||{}).items)}; o.epoch=+a.epoch||0; for(const k in b) if(!(k in o)) o[k]=b[k]; delete o.inv; delete o.frag; delete o.fe; delete o.fs;
      o.pass=Math.max(+a.pass||0,+b.pass||0); o.starter=(a.starter||b.starter)?1:0; o.tester=(a.tester||b.tester)?1:0; o.tw=(a.tw||b.tw)?1:0; o.prem=Object.assign({},b.prem||{},a.prem||{}); { const sa=a.ss||null, sb=b.ss||null; o.ss=sa&&sb&&sa.n===sb.n?{n:sa.n,pts:Math.max(+sa.pts||0,+sb.pts||0),cf:(+sa.cf||0)|(+sb.cf||0),cp:(+sa.cp||0)|(+sb.cp||0)}:((sa&&sb)?((+sa.n||0)>(+sb.n||0)?sa:sb):(sa||sb)); } o.chestDay=[a.chestDay||'',b.chestDay||''].sort().pop(); { const da=a.adDay||'', db=b.adDay||''; o.adDay=da===db?da:(+da.split('-').join('')>+db.split('-').join('')?da:db)||''; o.adN=da===db?Math.max(+a.adN||0,+b.adN||0):(o.adDay===da?(+a.adN||0):(+b.adN||0)); } o.passDay=[a.passDay||'',b.passDay||''].sort().pop();
      /* build 277: Double's once-a-day-per-level marks; the same day's marks from both sides are kept, otherwise the newer day wins */
      { const dn=x=>{ const q=String((x&&x.day)||'').split('-').map(Number); return q.length===3?q[0]*1e4+q[1]*100+q[2]:0; }, da=a.dbd, db=b.dbd;
        if(da||db) o.dbd=(da&&db&&dn(da)===dn(db))?{day:da.day,k:Object.assign({},db.k||{},da.k||{})}:(dn(da)>=dn(db)?da:db); }
      /* build 279: the bought second slot and lifetime XP are kept from either side; the featured level's daily claim from the newer day */
      if(a.eb||b.eb) o.eb=maxObj(a.eb,b.eb);
      { const sa=a.sub, sb=b.sub; if(sa||sb) o.sub=(+((sa||{}).u)||0)>=(+((sb||{}).u)||0)?sa:sb; }   /* build 281: the later-ending pass subscription */   /* build 280: best endless waves per world */
      if(a.vip||b.vip) o.vip=Math.max(+a.vip||0,+b.vip||0); o.vipL=(a.vipL||b.vipL)?1:0; { const dd=x=>{ const q=String(x||'').split('-').map(Number); return q.length===3?q[0]*1e4+q[1]*100+q[2]:0; }; if(a.vipDay||b.vipDay) o.vipDay=dd(a.vipDay)>=dd(b.vipDay)?a.vipDay:b.vipDay; }   /* build 365: VIP from either side */
      /* build 387: login days (ld), the last review day asked (rva), friend invites paid (wgp) and the invite flags only ever rise */
      { const la=a.ld||{}, lb=b.ld||{}; if(a.ld||b.ld) o.ld={d:String(la.d||'')>=String(lb.d||'')?la.d:lb.d,n:Math.max(+la.n||0,+lb.n||0)}; }
      if(a.rva||b.rva) o.rva=Math.max(+a.rva||0,+b.rva||0); if(a.wgp||b.wgp) o.wgp=Math.max(+a.wgp||0,+b.wgp||0);
      for(const f of ['wdone','wpost','wfly']) if(a[f]||b[f]) o[f]=1; if(!o.wby&&(a.wby||b.wby)) o.wby=a.wby||b.wby;
      o.slot2=(a.slot2||b.slot2)?1:0; if(isFinite(+a.xpl)||isFinite(+b.xpl)) o.xpl=Math.max(+a.xpl||0,+b.xpl||0);
      { const fa=String(a.ftd||''), fb=String(b.ftd||''), dd=x=>{ const q=x.split('-').map(Number); return q.length===3?q[0]*1e4+q[1]*100+q[2]:0; }; if(fa||fb) o.ftd=dd(fa)>=dd(fb)?fa:fb; }
      /* build 360: the daily bonus (lgn {d: day of the last claim, n: day of the week}) from the newer claim day; the same day keeps the further week day */
      { const la=a.lgn, lb=b.lgn, dd=x=>{ const q=String((x&&x.d)||'').split('-').map(Number); return q.length===3?q[0]*1e4+q[1]*100+q[2]:0; };
        if(la||lb) o.lgn=(la&&lb&&dd(la)===dd(lb))?{d:la.d,n:Math.max(+la.n||0,+lb.n||0)}:(dd(la)>=dd(lb)?la:lb); }
      o.ledger=[].concat(a.ledger||[],(b.ledger||[]).filter(x=>!(a.ledger||[]).some(y=>y.t===x.t&&y.k===x.k))).sort((x,y)=>x.t-y.t).slice(-100);
      /* build 251 run log: runs from both sides by id (the later-ended copy of a run wins), oldest first, newest 50 kept */
      if(Array.isArray(a.rl)||Array.isArray(b.rl)){ const m={}; for(const x of [].concat(Array.isArray(b.rl)?b.rl:[],Array.isArray(a.rl)?a.rl:[])) if(x&&x.id&&(!m[x.id]||(+x.end||0)>=(+m[x.id].end||0))) m[x.id]=x;
        o.rl=Object.values(m).sort((x,y)=>(+x.t||0)-(+y.t||0)).slice(-50); }
      return JSON.stringify(o); }catch(e){ return score(cj)>score(lj||'{}')?cj:lj; } };
  const code=e=>(e&&e.code)||'error';
  const nice=e=>code(e)==='nd/native-cancel'?'Sign-in was cancelled.':code(e)==='nd/native'?'Google sign-in failed in the app. Check your connection and try again.':code(e)==='nd/ios-gis'?'Google sign-in could not load. Turn off any content blocker or private browsing for this site, then reload.':code(e)==='nd/ios-popup'?'Sign-in was blocked. In Safari, allow pop-ups for this site, or open neon.squatchsquad.games in Safari and sign in there.':code(e).replace('auth/','').replace(/-/g,' ');
  /* Until the new rules (stats + ledger fields) are published, fall back to the plain save so cloud sync never breaks. */
  let slim=false;
  /* gems + gt sit next to the blob so the security rules can cap how fast the balance grows (see firestore.rules).
     gt is the server time of the last gem increase: kept as-is when gems did not rise, set to server time when they did. */
  const gemsOf=j=>{ try{ return Math.max(0,Math.floor(+JSON.parse(j||'{}').gems||0)); }catch(e){ return 0; } };
  /* cb + ct do the same for crystals: cb is the balance of each of the five types, ct the server time of the last rise (any type). */
  const cbOf=j=>{ const r={pow:0,tmp:0,rch:0,cap:0,frt:0}; try{ const x=JSON.parse(j||'{}'); if(x&&x.ce){ for(const t of CRYT) r[t]=Math.max(0,Math.floor((+x.ce[t]||0)-(+((x.cs||{})[t])||0))); } else { const l=cryLegacy(x); for(const t of CRYT) r[t]=Math.max(0,Math.floor(l[t])); } }catch(e){} return r; };
  const cbRose=(n,o)=>!o||CRYT.some(t=>n[t]>(+o[t]||0));
  const withGems=(r,prev)=>{ const cb=cbOf(r.data);
    return Object.assign({},r,{gems:gemsOf(r.data),gt:(prev&&typeof prev.gems==='number'&&prev.gt&&gemsOf(r.data)<=prev.gems)?prev.gt:F.serverTimestamp(),
      cb:cb,ct:(prev&&prev.cb&&prev.ct&&!cbRose(cb,prev.cb))?prev.ct:F.serverTimestamp()}); };
  /* the cloud's gem and crystal balances are the gems and cb fields, not the copies inside the blob (spent counts are kept; earned is set to spent + balance) */
  const cloudData=d=>{ try{ if(typeof d.gems!=='number'&&!d.cb) return d.data; const o=JSON.parse(d.data); if(typeof d.gems==='number') o.gems=d.gems;
    if(d.cb&&typeof d.cb==='object'){ const cs=(o.ce&&o.cs)||{}; o.cs={}; o.ce={}; for(const t of CRYT){ o.cs[t]=Math.max(0,Math.floor(+cs[t]||0)); o.ce[t]=o.cs[t]+Math.max(0,Math.floor(+d.cb[t]||0)); } }
    return JSON.stringify(o); }catch(e){ return d.data; } };
  /* Tries the full record first. Fallbacks: without stats/ledger (older rules), and, while the cloud copy has no crystal fields yet,
     without cb/ct (rules from before crystals moved next to the blob). Once a save carries cb, the rules require it on every write. */
  const put=async(u,r,prev)=>{ r=withGems(r,prev); const strip=ks=>{ const x=Object.assign({},r); ks.forEach(k=>{ delete x[k]; }); return x; }, noCb=!(prev&&prev.cb);
    /* held: the same save with any rise in gems or crystals held back (balances that rose stay at the cloud's, the cloud's gt/ct kept). The rules always
       accept it, so progress, stars and spending still save when a big reward is over the rate cap; the held-back part stays owed and is retried. */
    const held=x=>{ const y=Object.assign({},x); let h=false;
      if(prev&&typeof prev.gems==='number'&&prev.gt&&y.gems>prev.gems){ y.gems=prev.gems; y.gt=prev.gt; h=true; }
      if(prev&&prev.cb&&prev.ct&&y.cb&&cbRose(y.cb,prev.cb)){ const c={}; for(const t of CRYT) c[t]=Math.min(y.cb[t],Math.max(0,Math.floor(+prev.cb[t]||0))); y.cb=c; y.ct=prev.ct; h=true; }
      return h?y:null; };
    const base=[[r,false]]; if(noCb) base.push([strip(['cb','ct']),false]); base.push([strip(['stats','ledger']),true]); if(noCb) base.push([strip(['cb','ct','stats','ledger']),true]);
    const tries=[]; for(const [doc,lean] of base){ tries.push([doc,lean,false]); const hd=held(doc); if(hd) tries.push([hd,lean,true]); }
    let err=null; for(const [doc,lean,hold] of tries){ if(slim&&!lean) continue; try{ await F.setDoc(mine(u),doc); if(lean) slim=true; return {held:hold}; }catch(e){ if(code(e)!=='permission-denied') throw e; err=e; } }
    throw err; };
  /* Owed earnings. The rules cap how fast gems and crystals may rise, so a big clear (or Double rewards right after one) can be refused for a while.
     The refused rise stays in the device copy and is retried every 15 s, but a reload replaces the device copy with the cloud's. So the refused rise is
     also kept here (per account and reset stamp) and added back on top of the cloud copy at the next load, until a save carrying it lands. */
  const OWED='nd-owed-v1';
  const owedKeep=(u,local,d)=>{ try{ const L=JSON.parse(local), nb=cbOf(local), ob=(d&&d.cb)||cbOf(d&&d.data), cry={}; let any=false;
      for(const t of CRYT){ const v=Math.max(0,nb[t]-(+ob[t]||0)); if(v>0){ cry[t]=v; any=true; } }
      const gems=Math.max(0,gemsOf(local)-((d&&typeof d.gems==='number')?d.gems:gemsOf(d&&d.data)));
      if(any||gems>0) localStorage.setItem(OWED,JSON.stringify({uid:u.uid,epoch:+L.epoch||0,cry:cry,gems:gems})); else localStorage.removeItem(OWED); }catch(e){} };
  const owedClear=()=>{ try{ localStorage.removeItem(OWED); }catch(e){} };
  const owedApply=(u,cj)=>{ try{ const w=JSON.parse(localStorage.getItem(OWED)||'null'); if(!w) return cj; const o=JSON.parse(cj);
      if(w.uid!==u.uid||(+w.epoch||0)!==(+o.epoch||0)){ owedClear(); return cj; }
      o.ce=o.ce||{}; o.cs=o.cs||{}; for(const t of CRYT){ const v=Math.max(0,Math.floor(+(w.cry||{})[t]||0)); if(v) o.ce[t]=(+o.ce[t]||0)+v; }
      o.gems=(+o.gems||0)+Math.max(0,Math.floor(+w.gems||0)); return JSON.stringify(o); }catch(e){ return cj; } };
  let timer=null;
  R.enabled=true;
  /* Every write first reads the cloud copy and merges it in, so a stale device can never overwrite what another device earned. Anything new from the cloud is handed to the live game; failures retry until they land. */
  const canon=v=>Array.isArray(v)?v.map(canon):(v&&typeof v==='object')?Object.keys(v).sort().reduce((r,k)=>(r[k]=canon(v[k]),r),{}):v;
  const same=(x,y)=>{ try{ return JSON.stringify(canon(JSON.parse(x)))===JSON.stringify(canon(JSON.parse(y))); }catch(e){ return x===y; } };
  let busy=false, again=false, retry=null, synced=false;
  /* While the device copy is being wiped or replaced and the page reloads, nothing may save: the game's own save-on-close would otherwise write the old progress
     straight back into the device copy, and the next load would upload it into the account again (that is how Reset progress used to bring everything back). */
  const freeze=()=>{ R.hold=true; clearTimeout(timer); clearTimeout(retry); };
  const reload=()=>{ freeze(); location.reload(); };
  const flushNow=async()=>{ const u=auth.currentUser; if(!u) return true; if(R.hold) return false; if(!synced) return false; if(busy){ again=true; return false; } busy=true; let ok=false;
    try{
      let local=localStorage.getItem(SKEY); const snap=await F.getDoc(mine(u));
      /* the cloud save was deleted on the server while this tab was open: drop this device's copy instead of re-uploading it */
      if(!snap.exists()){ wipeLocal(); try{ sessionStorage.removeItem('nd-synced'); }catch(e){} reload(); return false; }
      if(snap.exists()&&snap.data().data&&local){ const m=merge(local,cloudData(snap.data())); if(!same(m,local)){ localStorage.setItem(SKEY,m); local=m; if(window.NDAdopt) window.NDAdopt(m); } }
      let res=null; try{ res=await put(u,rec(local),snap.data()); }catch(e){ if(code(e)==='permission-denied') owedKeep(u,local,snap.data()); throw e; }
      R.status='saved'; ok=true; clearTimeout(retry);
      if(res&&res.held){ owedKeep(u,local,snap.data()); retry=setTimeout(flushNow,15000); } else owedClear();
    }catch(e){ R.status='offline'; clearTimeout(retry); retry=setTimeout(flushNow,15000); }
    busy=false; ping(); if(again){ again=false; setTimeout(flushNow,200); } return ok; };
  R.flush=()=>{ clearTimeout(timer); return flushNow(); };
  /* build 280: endless mode leaderboards, one entry per player per world (leaderboards/{world}/scores/{uid}; public read, score may only rise).
     sk is the equipped turret skin (rule published Dec 24 2026); if a write with sk is ever refused, it is sent again without it. */
  R.lbPost=async(world,rec)=>{ const u=auth.currentUser; if(!u) return false; const ref=F.doc(db,'leaderboards',world,'scores',u.uid);
    try{ const cur=await F.getDoc(ref); if(cur.exists()&&(+cur.data().score||0)>=rec.score) return false; }catch(e){}
    const d={name:String(rec.name||'Pilot').slice(0,24),score:Math.floor(+rec.score||0),wave:Math.floor(+rec.wave||0),ts:Math.floor(+rec.ts||Date.now())}; if(rec.sk) d.sk=String(rec.sk).slice(0,16); if(rec.vip==='s'||rec.vip==='g') d.vip=rec.vip;   /* build 365: VIP name colour (s silver, g gold) */
    try{ await F.setDoc(ref,d); return true; }catch(e){ if(code(e)!=='permission-denied'||!(d.sk||d.vip)) return false; delete d.sk; delete d.vip; try{ await F.setDoc(ref,d); return true; }catch(e2){ return false; } } };
  /* build 387: friend invites. The friend writes wings/{inviter}/f/{own uid} once, on their first level 5 clear; the inviter reads how many came in.
     Needs the wings rule in firestore.rules published (Keith publishes rules in the Firebase console); until then both calls just fail quietly. */
  R.wingPost=async(inviter)=>{ const u=auth.currentUser; if(!u||!inviter||inviter===u.uid) return false; try{ await F.setDoc(F.doc(db,'wings',String(inviter),'f',u.uid),{at:F.serverTimestamp(),lv:5}); return true; }catch(e){ return code(e)==='already-exists'; } };
  R.wingList=async()=>{ const u=auth.currentUser; if(!u) return -1; try{ const r=await F.getDocs(F.collection(db,'wings',u.uid,'f')); return r.size; }catch(e){ return -1; } };
  R.lbTop=async(world,n)=>{ try{ const q=F.query(F.collection(db,'leaderboards',world,'scores'),F.orderBy('score','desc'),F.limit(n||10)); const r=await F.getDocs(q); return r.docs.map(x=>Object.assign({uid:x.id},x.data())); }catch(e){ return null; } };
  /* test accounts only (the game checks the email): delete this account's cloud save and clear the device copy, so the next load starts as a brand-new player on the same sign-in */
  R.reset=async()=>{ const u=auth.currentUser; if(!u) return false; freeze(); for(let i=0;busy&&i<100;i++) await new Promise(r=>setTimeout(r,50)); if(busy){ R.hold=false; return false; } try{ await F.deleteDoc(mine(u)); wipeLocal(); try{ localStorage.removeItem(SKEY); Object.keys(localStorage).filter(k=>/^nd[_-]/.test(k)&&k!==HINT).forEach(k=>localStorage.removeItem(k)); sessionStorage.removeItem('nd-synced'); }catch(e){} reload(); return true; }catch(e){ R.hold=false; return false; } };
  R.token=()=>auth.currentUser?auth.currentUser.getIdToken():Promise.resolve(null);   /* Google-signed ID token; lets the signup-gift service confirm which account is asking */
  R.push=()=>{ if(!auth.currentUser||R.hold) return; clearTimeout(timer); timer=setTimeout(flushNow,1500); };
  addEventListener('online',()=>{ if(auth.currentUser) flushNow(); });
  /* The server copy is the account's source of truth. This device only keeps a cache of it so the game can boot instantly and play offline.
     On every sign-in/load the cloud save replaces the device copy outright. If the account has no cloud save (new account, or the save was
     wiped on the server), the device copy is cleared too, so an old local save can never be uploaded into the account. */
  const LOCAL_KEYS=[SKEY,'nd-backup-v1','nd-seen-v1','rave-rampart-v4','nd-owed-v1'];
  const wipeLocal=()=>{ for(const k of LOCAL_KEYS){ try{ localStorage.removeItem(k); }catch(e){} } };
  async function sync(u){
    try{
      const snap=await F.getDoc(mine(u)), local=localStorage.getItem(SKEY);
      /* Reload loop guard: the save can re-serialize differently on every load, which used to reload forever. Reload at most once per tab session per account. */
      let did=false; try{ did=sessionStorage.getItem('nd-synced')===u.uid; }catch(e){}
      const mark=()=>{ try{ sessionStorage.setItem('nd-synced',u.uid); }catch(e){} };
      if(snap.exists()&&snap.data().data){
        const owed=!!localStorage.getItem(OWED), cloud=owedApply(u,cloudData(snap.data()));
        if(!local||!same(cloud,local)){ localStorage.setItem(SKEY,cloud); localStorage.setItem('nd-backup-v1',cloud); if(!did){ mark(); reload(); return; } if(window.NDAdopt) window.NDAdopt(cloud); }
        mark(); synced=true; R.status='saved'; if(owed&&localStorage.getItem(OWED)) R.push();
      } else {
        if(!did&&LOCAL_KEYS.some(k=>localStorage.getItem(k)!==null)){ wipeLocal(); mark(); reload(); return; }
        mark();
        let fresh=localStorage.getItem(SKEY)||'{}'; try{ const o=JSON.parse(fresh); if(!(+o.epoch>0)){ o.epoch=Date.now(); fresh=JSON.stringify(o); localStorage.setItem(SKEY,fresh); if(window.NDAdopt) window.NDAdopt(fresh); } }catch(e){}
        await put(u,rec(fresh),null); synced=true; R.status='saved';
      }
    }catch(e){ R.status='offline'; }
    ping();
  }
  const provider=a=>{ if(a==='apple'){ const p=new A.OAuthProvider('apple.com'); p.addScope('email'); return p; } return new A.GoogleAuthProvider(); };
  /* Android app (native shell): Google blocks sign-in inside embedded web views, so the shell signs in natively and hands Firebase the Google ID token. */
  const nativeApp=()=>/NeonAPK\//.test(navigator.userAgent)&&!!(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SocialLogin);
  async function nativeGoogle(){
    const SL=Capacitor.Plugins.SocialLogin;
    try{
      await SL.initialize({google:{webClientId:GSI_CLIENT}});
      const r=await SL.login({provider:'google',options:{}});
      const t=r&&r.result&&r.result.idToken; if(!t) throw new Error('no token');
      await A.signInWithCredential(auth,A.GoogleAuthProvider.credential(t));
    }catch(e){
      if(code(e).indexOf('auth/')===0) throw e;
      const m=String((e&&e.message)||e).toLowerCase(), er=new Error('x'); er.code=/cancel/.test(m)?'nd/native-cancel':'nd/native'; try{ console.warn('native google sign-in',e); }catch(_){} throw er;
    }
  }
  async function signIn(a){
    if(a==='google'&&nativeApp()) return nativeGoogle();
    const p=provider(a);
    /* iPhone/iPad: the redirect sign-in loses its state when Safari partitions storage (the "missing initial state" error), so Apple devices always use the popup, even from the Home Screen app. */
    const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(ios&&a==='google'){ const er=new Error('x'); er.code='nd/ios-gis'; throw er; }   /* Firebase's own pop-up/redirect is what produces "missing initial state" on Safari; Apple devices use the Google button only */
    if(standalone()&&!ios) return A.signInWithRedirect(auth,p);
    try{ await A.signInWithPopup(auth,p); }
    catch(e){
      const c=code(e);
      if(ios&&(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'||c==='auth/web-storage-unsupported')){ const er=new Error('x'); er.code='nd/ios-popup'; throw er; }
      if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment') return A.signInWithRedirect(auth,p);
      throw e;
    }
  }
  async function del(){
    const u=auth.currentUser; if(!u) return;
    const go=async()=>{ await F.deleteDoc(mine(u)); await A.deleteUser(u); clearTimeout(timer); localStorage.removeItem(SKEY); reload(); };
    try{ await go(); }
    catch(e){
      if(code(e)!=='auth/requires-recent-login'||standalone()) throw e; // redirect would lose the pending delete
      const pid=(u.providerData[0]||{}).providerId;
      await A.reauthenticateWithPopup(u,provider(pid==='apple.com'?'apple':'google')); await go();
    }
  }
  gate.open('Checking sign-in\u2026',false);
  A.onAuthStateChanged(auth,u=>{
    R.user=u?{email:u.email,name:u.displayName,uid:u.uid}:null;
    if(u){ localStorage.setItem(HINT,'1'); gate.close(); sync(u); try{ window.dispatchEvent(new Event('rr-user')); }catch(e){} }
    else { localStorage.removeItem(HINT); signInScreen(R.error); }
    ping();
  });
  A.getRedirectResult(auth).catch(e=>{ R.error=nice(e); if(!R.user) signInScreen(R.error); ping(); });
  R.gis=async cred=>{ R.error=''; try{ gate.open('Signing in\u2026',false); await A.signInWithCredential(auth,A.GoogleAuthProvider.credential(cred)); }catch(e){ R.error=nice(e); signInScreen(R.error); } };
  R.action=async a=>{
    R.error='';
    try{
      if(a==='google'||(a==='apple'&&APPLE_ENABLED)){ gate.open('Signing in\u2026',false); await signIn(a); }
      else if(a==='out'){
        // flush the save, then clear this device's copy so the next account on this device doesn't inherit it
        clearTimeout(timer);
        try{ let ok=await flushNow(); if(!ok){ await new Promise(r=>setTimeout(r,900)); ok=await flushNow(); } if(!ok) throw new Error('unsynced'); }catch(e){ if(!confirm('Could not save to the cloud (offline?). Sign out anyway and lose unsynced progress on this device?')) return; }
        await A.signOut(auth); localStorage.removeItem(SKEY); try{ sessionStorage.removeItem('nd-synced'); }catch(e){} reload(); return;
      }
      else if(a==='del') await del();
    }catch(e){
      R.error=code(e)==='auth/requires-recent-login'?'please sign out and sign in again, then retry delete':nice(e);
      if(!auth.currentUser) signInScreen(R.error);
    }
    ping();
  };
})();
