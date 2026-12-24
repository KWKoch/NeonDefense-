/* Ownership retention: the cloud merge must never lose a purchase, in either direction, and an erase must stick. Run: node tests/retention.test.mjs */
import fs from 'fs'; import assert from 'assert';
const src=fs.readFileSync(new URL('../cloud.js',import.meta.url),'utf8');
const a=src.indexOf('const score='), b=src.indexOf('const code=');
const body=src.slice(a,b).replace(/const mine=[^\n]*\n/,'');
const {merge,score}=new Function(body+'; return {merge,score};')();
const base=()=>({lv:{'turret.p':3},cm:{},gems:100,pass:0,starter:0,own:{belt:true},prog:{belt:{best:9,stars:{}}},seen:{},st:{ach:{}},frag:{},cmd:{eq:'warden',own:{warden:0},tl:{}},tut:{},ledger:[],vault:{v:1,items:{}}});
const J=o=>JSON.stringify(o), P=j=>JSON.parse(j);
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('PASS',name); };
t('commander bought on device A survives merge in both directions',()=>{
  const A=base(); A.cmd.own.rook=2; A.gems=10; const B=base(); B.prog.belt.best=12; B.lv['turret.p']=5; /* B is further along but never saw the purchase */
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.strictEqual(m.cmd.own.rook,2); assert.strictEqual(m.lv['turret.p'],5); assert.strictEqual(m.prog.belt.best,12); }
});
t('worlds, vault and unknown fields are unioned',()=>{
  const A=base(); A.own.ice=true; A.vault.items['world:ice']=1; A.extra={x:1}; const B=base(); B.own.lava=true; B.vault.items['cmd:vex']=3;
  const m=P(merge(J(A),J(B))); assert(m.own.ice&&m.own.lava); assert.strictEqual(m.vault.items['cmd:vex'],3); assert.deepStrictEqual(m.extra,{x:1});
});
t('weapons bought on either device are unioned (build 191)',()=>{
  const A=base(); A.wown={mortar:1,saw:1}; const B=base(); B.prog.belt.best=14; B.wown={chain:1};
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.wown,{mortar:1,saw:1,chain:1}); }
  const C=base(), D=base(); assert.strictEqual(P(merge(J(C),J(D))).wown,undefined,'no empty field added');
});
t('commander rarity upgrade on one device wins',()=>{
  const A=base(); A.cmd.own.rook=1; const B=base(); B.cmd.own.rook=3; assert.strictEqual(P(merge(J(A),J(B))).cmd.own.rook,3);
});
t('a talent refund sticks, but concurrent spends still union',()=>{
  const A=base(); A.cmd.own.rook=1; A.cmd.tl.rook={n1:1,n2:2}; const B=JSON.parse(J(A)); B.cmd.tl.rook={}; B.cmd.rs={rook:1};
  assert.deepStrictEqual(P(merge(J(A),J(B))).cmd.tl.rook,{}); assert.deepStrictEqual(P(merge(J(B),J(A))).cmd.tl.rook,{});
  const C=base(); C.cmd.tl.rook={n1:1}; const D=base(); D.cmd.tl.rook={n2:1}; assert.deepStrictEqual(P(merge(J(C),J(D))).cmd.tl.rook,{n1:1,n2:1});
});
t('an erase (newer epoch) is not resurrected by the old cloud copy',()=>{
  const old=base(); old.cmd.own.rook=2; const fresh=base(); fresh.epoch=Date.now(); const m=P(merge(J(fresh),J(old))); assert.strictEqual(m.cmd.own.rook,undefined); assert(m.epoch>0);
  const m2=P(merge(J(old),J(fresh))); assert.strictEqual(m2.cmd.own.rook,undefined);
});
t('spent crystals stay spent: an older copy cannot refill them',()=>{
  const old=base(); old.ce={pow:10}; old.cs={};   /* cloud copy from before an upgrade */
  const now=base(); now.ce={pow:10}; now.cs={pow:4}; now.lv['turret.p']=4;
  for(const [x,y] of [[now,old],[old,now]]){ const m=P(merge(J(x),J(y))); assert.strictEqual(m.ce.pow-m.cs.pow,6); assert.strictEqual(m.cs.pow,4); }
  const other=base(); other.ce={pow:13}; other.cs={};   /* earned 3 more on another device */
  const m=P(merge(J(now),J(other))); assert.strictEqual(m.ce.pow-m.cs.pow,9);
});
t('an old save (per-weapon crystals + shards) converts at forge value and drops the old fields',()=>{
  const legacy=base(); legacy.inv={'turret.pow':[3,1,0,1],'chain.pow':[0,0,2,0],'base.frt':[5,0,0,0]}; legacy.frag={'turret.tmp':9}; legacy.fe={'turret.tmp':10}; legacy.fs={'turret.tmp':1};
  const m=P(merge(J(legacy),J(base())));
  assert.strictEqual(m.ce.pow,3+4+40+25); assert.strictEqual(m.ce.frt,5); assert.strictEqual(m.ce.tmp,3);   /* 9 shards / 4 = 2.25, rounded up */
  assert.strictEqual(m.inv,undefined); assert.strictEqual(m.frag,undefined); assert.strictEqual(m.fe,undefined);
  const now=base(); now.ce={pow:80,tmp:3,frt:5}; now.cs={pow:50};   /* converted earlier, spent 50 since: the old copy must not hand them back */
  const m2=P(merge(J(now),J(legacy))); assert.strictEqual(m2.ce.pow,80); assert.strictEqual(m2.cs.pow,50);
});
t('commander ownership counts toward the progress score',()=>{ const a=base(), b=base(); b.cmd.own.rook=0; assert(score(J(b))>score(J(a))); });
t('merge is stable: merging a save with itself changes nothing',()=>{ const A=base(); A.cmd.own.rook=2; A.vault.items['cmd:rook']=3; const m=P(merge(J(A),J(A))); assert.strictEqual(m.cmd.own.rook,2); assert.strictEqual(m.gems,100); });
/* Commander talent builds (cmd.bd, bi, bs, lost, bv) live next to the old per-commander tl map. The merge used to rebuild cmd from eq/own/tl/rs only,
   so every cloud sync wiped the builds and a spent talent point snapped straight back (Dec 9). */
t('a spent talent point survives the sync merge in both directions',()=>{
  const A=base(); A.cmd.bd=[{tl:{heavy:2}},{tl:{}},{tl:{}}]; A.cmd.bi=0; A.cmd.bs=1; A.cmd.lost=0; A.cmd.bv=3;  /* this device just spent */
  const B=base();  /* the cloud copy, from before the spend (or already stripped by the old merge) */
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.cmd.bd[0].tl,{heavy:2}); assert.strictEqual(m.cmd.bi,0); assert.strictEqual(m.cmd.bv,3); }
});
t('the newer talent build wins, and the build slot count and active build carry over',()=>{
  const A=base(); A.cmd.bd=[{tl:{heavy:1}},{tl:{}},{tl:{}}]; A.cmd.bi=0; A.cmd.bs=1; A.cmd.lost=0; A.cmd.bv=2;
  const B=base(); B.cmd.bd=[{tl:{}},{tl:{wide:1}},{tl:{}}]; B.cmd.bi=1; B.cmd.bs=2; B.cmd.lost=4; B.cmd.bv=5;  /* wiped build 1 later, switched to build 2 */
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.cmd.bd,B.cmd.bd); assert.strictEqual(m.cmd.bi,1); assert.strictEqual(m.cmd.lost,4); assert.strictEqual(m.cmd.bs,2); }
});
t('best waves cleared on a lost level keep the higher count from either device',()=>{
  const A=base(); A.prog.belt.bw={7:3,e4:2}; const B=base(); B.prog.belt.bw={7:5,9:1};
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.prog.belt.bw,{7:5,e4:2,9:1}); }
});
t('fail-forward milestones claimed on either device stay claimed (bits OR together)',()=>{
  const A=base(); A.prog.belt.ff={7:1,e3:3}; const B=base(); B.prog.belt.ff={7:2,9:1};
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.prog.belt.ff,{7:3,e3:3,9:1}); }
});
/* Test-only buttons (Reset progress, Demo ad) must never show in the store app or on any other host. */
{ const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'); const m=html.match(/const TEST_BUILD=(\(\(\)=>\{[\s\S]*?\}\)\(\));/);
  const gate=(loc,cap)=>new Function('window','location','return '+m[1])(cap?{Capacitor:{}}:{},loc);
  t('reset and demo ad buttons: testing site and local dev only; in the store app only Reset progress, and only for the owner test account',()=>{
    assert(m,'TEST_BUILD not found in index.html');
    assert.strictEqual(gate({hostname:'neon.squatchsquad.games',port:''}),true);
    assert.strictEqual(gate({hostname:'127.0.0.1',port:'8123'}),true);
    assert.strictEqual(gate({hostname:'localhost',port:''}),false);          /* Capacitor Android serves https://localhost */
    assert.strictEqual(gate({hostname:'localhost',port:'8124'},true),false); /* any Capacitor shell */
    assert.strictEqual(gate({hostname:'squatchsquad.games',port:''}),false);
    assert.strictEqual(gate({hostname:'html5.gamedistribution.com',port:''}),false);
    /* Reset progress: the testing site, or the owner's test account (by email) anywhere, like "Reset this test account". Demo ad: testing site only. */
    /* build 270: Reset progress lives in Settings (Keith: "Move account controls to the settings button"), behind the same gate */
    assert(/rs=TEST_BUILD\|\|isTestAcct\(\)/.test(html)&&/if\(rs\) h\+=confirmReset\?/.test(html),'Reset progress in Settings must be behind TEST_BUILD or the test account');
    assert(/const dm=TEST_BUILD\?'<button type="button" class="oreplay oacct" data-act="ad"/.test(html)&&/if\(TEST_BUILD\) rewardFlow\('energy_refill'/.test(html),'the Demo ad button (Settings, builds 271/275) must be behind TEST_BUILD');
    assert(/a==='reset2'&&TEST_BUILD\)/.test(html)&&/a==='reset2'&&isTestAcct\(\)/.test(html),'the erase action must check TEST_BUILD or the test account');
    assert(/a==='reset'\)\{ if\(TEST_BUILD\|\|isTestAcct\(\)\)/.test(html),'the reset prompt must check TEST_BUILD or the test account');
  }); }
t('skins bought on either device are unioned, and the equipped skin comes from the winning save (build 201)',()=>{
  const A=base(); A.skin={own:{t:{ember:1},r:{plasma:1}},t:'ember',r:'plasma'}; const B=base(); B.prog.belt.best=14; B.skin={own:{t:{volt:1},r:{}},t:'volt',r:'std'};
  for(const [x,y] of [[A,B],[B,A]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.skin.own.t,{ember:1,volt:1}); assert.deepStrictEqual(m.skin.own.r,{plasma:1}); assert.strictEqual(m.skin.t,'volt','B is further along, so its pick wins'); }
  const C=base(); C.skin={own:{t:{reaper:1},r:{}},t:'reaper',r:'std'}; const D=base(); D.prog.belt.best=14;
  for(const [x,y] of [[C,D],[D,C]]){ const m=P(merge(J(x),J(y))); assert.deepStrictEqual(m.skin.own.t,{reaper:1},'a save with no skins never erases the other side\'s'); assert.strictEqual(m.skin.t,'reaper'); }
  const E=base(), F=base(); assert.strictEqual(P(merge(J(E),J(F))).skin,undefined,'no empty skin field added');
});
console.log(n+' passed');
