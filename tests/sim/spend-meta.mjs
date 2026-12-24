/* Spend-build meta test (Dec 24 2026, Keith: "Test different spend builds and identify the meta"). At equal crystals (power-curve income, or the 7th arg),
   buys upgrades with a build's lines favoured 4x (even, turret, weapons, second, damage, speed) for mortar + <w2>, plays each level with hand aim and an
   endless base, and prints base lost as a share of a normal base (about 50% is the target). Run: NDREPO=<repo> node tests/sim/spend-meta.mjs cryo even 7,14,20 3 [income] */
const {boot,econ,play}=await import(process.env.NDREPO+'/tests/sim/lib.mjs');
const {w,R}=await boot(); const E=econ(R);
const [,,w2,build,levels,seeds,inc]=process.argv;
const LN={turret:['dmg','rate'],mortar:['mortdmg','mortrech','mortrad'],rail:['rdmg','rchg','rwid'],laser:['ldps','lret','lramp'],cryo:['cydps','cyrech','cyrad','cyfrz']};
const B={even:[],turret:LN.turret,weapons:[...LN.mortar,...LN[w2]],mortar:LN.mortar,second:LN[w2],damage:['dmg','mortdmg',LN[w2][0]],speed:['rate','mortrech',LN[w2][1]]}[build];
const bias={}; for(const id of B) bias[id]=4;
const su=R.startLevel; let mh=0; R.startLevel=function(...x){ const r=su.apply(this,x); mh=R.G.maxHp; R.G.hp=R.G.maxHp=1e9; return r; };
const out=[];
for(const n of levels.split(',').map(Number)){ const g=E.loadoutFor(n,+(inc||1.45),w2,bias); let tot=0;
  for(let s=1;s<=+seeds;s++){ play(w,R,n,g.lv,['mortar',w2],s,{hand:{lag:0.15,err:4,react:0.25}},false); tot+=(1e9-R.G.hp)/mh; }
  out.push(`L${n}:${Math.round(100*tot/+seeds)}%/p${E.power(g.lv,g.own)}`); }
console.log(`META ${w2} ${build} inc ${inc||1.45} | ${out.join(' ')}`);
process.exit(0);
