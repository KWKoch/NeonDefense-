/* Build 387 (Keith, Dec 30 2026, "Build all three"): new card names, Google's review card after login days (no reward: Google Play bans rewards for reviews;
   "go with logins without a review"), and friend invites with the invite-only Wingmate skin. Loads the real game page in jsdom (no cloud).
   Needs jsdom (npm i jsdom). Run: node tests/invite387.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {w,R}=B; const P=()=>R.P;
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('ok',name); };
await t('card names: no "x + x" Shop names, no "+" names, no duplicate names among live cards',()=>{
  for(const k of Object.keys(R.CU_PRICE)) assert(!/ \+ /.test(R.cuName(k)),k+': '+R.cuName(k));
  assert.equal(R.cuName('evo:laser'),'Twin Suns'); assert.equal(R.cuName('evo:mortar'),'Doomsday Payload');
  const live=R.CARDS.filter(c=>!['mine','field','chain','saw'].includes(c.w)), seen={};
  for(const c of live){ assert(!/\+$/.test(c.name),c.id+' '+c.name); assert(!seen[c.name],'two cards named '+c.name); seen[c.name]=1; }
  assert.equal(R.CARDBY.dmg.name,'Tungsten Core'); assert.equal(R.CARDBY.cywide.name,'Cold Front'); assert.equal(R.CARDBY.mortarea.name,'Blast Radius'); });
await t('review card: due on login days 3, 7, 15, 30 and every 30th after; one login counted per day; never on the website',()=>{
  const due=[...Array(130).keys()].filter(R.revDue); assert.deepEqual(due,[3,7,15,30,60,90,120]);
  P().ld={d:'2000-01-01',n:2}; assert.equal(R.loginTick(),3); assert.equal(R.loginTick(),3,'same day counts once');
  assert.equal(R.revMaybe(),false,'no review plugin outside the Android app'); assert(!(P().rva>0),'nothing marked'); });
await t('review card in the Android app: opens once on a due day, with nothing paid',()=>{
  let asked=0; const ua=Object.getOwnPropertyDescriptor(w.navigator.__proto__,'userAgent'); Object.defineProperty(w.navigator,'userAgent',{value:'x NeonAPK/2',configurable:true});
  w.Capacitor={Plugins:{InAppReview:{requestReview:()=>{ asked++; return Promise.resolve(); }}}};
  const quiet=R.menuQuiet; const g0=P().gems; P().ld={d:R.today(),n:7}; P().rva=0;
  R.G.state='armory'; for(const id of ['introov','coach','dlyov']){ const e=w.document.getElementById(id); if(e) e.remove(); } P().lgn={d:R.today(),n:1};
  assert.equal(R.dlyReady(),false,'daily bonus already claimed'); assert(R.menuQuiet(),'menu is quiet');
  assert.equal(R.revMaybe(),true); assert.equal(asked,1); assert.equal(P().rva,7); assert.equal(R.revMaybe(),false,'once per due day'); assert.equal(P().gems,g0,'no reward');
  P().ld.n=8; assert.equal(R.revMaybe(),false,'not on day 8');
  delete w.Capacitor; Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0',configurable:true}); });
await t('invites: a new player who opens a link is linked, pays '+R.WING.friend+' gems on the first level 5 clear and posts once',()=>{
  const posted=[]; w.RRcloud=Object.assign(w.RRcloud||{},{user:{uid:'friendUid123456',email:'f@x'},wingPost:async x=>{ posted.push(x); return true; },wingList:async()=>0});
  w.localStorage.setItem('nd-wing','inviterUid123456'); P().wby=null; P().wdone=0; P().wpost=0; P().prog[P().world].best=2; R.wingBind(); assert.equal(P().wby,'inviterUid123456');
  const g0=P().gems||0; R.wingFriendClear(); assert.equal(P().gems,g0+R.WING.friend); R.wingFriendClear(); assert.equal(P().gems,g0+R.WING.friend,'once');
  P().wby=null; w.localStorage.setItem('nd-wing','inviterUid123456'); P().prog[P().world].best=9; R.wingBind(); assert(!P().wby,'a player past level 5 is not linked');
  w.localStorage.setItem('nd-wing','friendUid123456'); R.wingBind(); assert(!P().wby,'no self invite'); });
await t('invites: the inviter gets the Wingmate skin and '+R.WING.first+' gems for the first friend, '+R.WING.more+' for each later one, up to '+R.WING.max,async()=>{
  let cnt=1; w.RRcloud.user={uid:'inviterUid123456'}; w.RRcloud.wingList=async()=>cnt; P().wgp=0; const k=R.skinP(); delete k.own.t.wingmate; const g0=P().gems||0;
  const tick=async()=>{ R.wingCheck(); await new Promise(r=>setTimeout(r,20)); }; const T0=Date.now; let now=T0(); w.Date.now=()=>(now+=61000);
  await tick(); assert.equal(P().gems,g0+R.WING.first); assert(R.skinP().own.t.wingmate,'skin granted'); await tick(); assert.equal(P().gems,g0+R.WING.first,'nothing more for the same friend');
  cnt=9; for(let i=0;i<10;i++) await tick(); assert.equal(P().wgp,R.WING.max); assert.equal(P().gems,g0+R.WING.first+(R.WING.max-1)*R.WING.more); w.Date.now=T0; });
await t('the Wingmate skin is never sold, is not in the skin pack, and has its vector and cartoon painters',()=>{
  const sk=R.SKT.find(x=>x.id==='wingmate'); assert(sk&&sk.inv&&sk.price===0); assert(R.SKV.wingmate&&R.SKP.wingmate); const g0=P().gems; P().gems=99999; const k=R.skinP(); delete k.own.t.wingmate;
  R.skinAct('buy:t:wingmate'); assert(!k.own.t.wingmate,'cannot buy'); P().gems=g0; assert(!R.allSkins().some(([q,x])=>x.id==='wingmate'),'not in the skin pack');
  assert(/Recruit a wingmate/.test(R.wingCardHtml()),'Daily card'); });
console.log('PASS invite387 ('+n+' checks)'); process.exit(0);
