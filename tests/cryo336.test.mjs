/* Build 336 (Keith, Dec 27 2026: "Brittle yes, but cryo should have some base damage too. Never authed it to just be pure cc. Balance it so it's not op,
   but needs some damage"). Cryo aims at a boss when nothing is near the base, a cryo hit deals real damage to a boss (an impact plus a cold burn), and a
   chilled boss takes CY_BOSS.brit times the damage from every other weapon. Needs jsdom. Run: node tests/cryo336.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B; const errs=[]; w.addEventListener('error',e=>errs.push(String(e.message)));
const bossFight=(lv,world,elite)=>{ R.P.world=world; R.P.prog=Object.assign({belt:{best:80,sel:lv,perf:{},eclr:{},stars:{}}},{[world]:{best:80,sel:lv,perf:{},eclr:{},stars:{}}}); R.P.own={belt:true,[world]:true};
  R.startLevel(lv,world,!!elite); const G=R.G; G.teachQ=[]; G.state='playing'; G.enemies.length=0; R.startWave(G.NW); for(const ev of G.events) ev.fn(); G.events=[]; G.nextT=1e9; G.hp=G.maxHp=1e9; G.teachQ=[]; { const o=w.document.getElementById('teachov'); if(o) o.remove(); } G.state='playing'; return G; };
const tick=(s)=>{ for(let i=0;i<s*30;i++){ if(R.G.state!=='playing'){ R.G.teachQ=[]; R.G.state='playing'; } R.update(1/30); } };

const armed=lv=>{ R.P.wown=Object.assign(R.P.wown||{},{cryo:1}); if(R.loadout().indexOf('cryo')<0) R.toggleEquip('cryo'); const G=bossFight(lv,'belt'); R.MAN.ai=false; tick(6); G.enemies.splice(0,G.enemies.length,...G.enemies.filter(e=>e===G.boss||e.host)); return G; };
await t('cryo aims at the boss when nothing is near the base', async()=>{
  const G=armed(40), b=G.boss; b.cy=null; const p=R.cryoAim(); assert(p,'it has a target'); assert(Math.abs(p.y-b.y)<5&&Math.abs(p.x-b.x)<b.r+80,'on the boss'); R.MAN.ai=true;
});
await t('a cryo hit deals real damage to a boss: an impact, then a cold burn while it stays chilled', async()=>{
  const G=armed(40), b=G.boss; const h0=b.hp; R.cryoChill(b,1); const h1=b.hp; assert(h1<h0,'impact'); assert(b.cy&&b.cy.t>=1.5&&b.cy.dps>0,'chilled long enough to burn: '+(b.cy&&b.cy.t));
  tick(1); assert(b.hp<h1,'cold burn'); R.MAN.ai=true;
});
await t('a chilled boss is brittle: other weapons hit it harder; cryo itself does not stack on that', async()=>{
  const G=armed(40), b=G.boss; b.cy=null; b.res=Object.assign({},b.res); const h0=b.hp; R.hurt(b,100,'k',false,0,'turret'); const plain=h0-b.hp;
  b.cy={t:5,dps:0,sh:0}; const h1=b.hp; R.hurt(b,100,'k',false,0,'turret'); const brit=h1-b.hp; assert(Math.abs(brit/plain-R.CY_BOSS.brit)<0.02,'x'+(brit/plain).toFixed(2));
  const h2=b.hp; R.hurt(b,100,'e',false,0,'cryo'); const c1=h2-b.hp; b.cy=null; const h3=b.hp; R.hurt(b,100,'e',false,0,'cryo'); const c0=h3-b.hp; assert(Math.abs(c1-c0)<1e-6,'cryo not brittle-boosted');
  R.MAN.ai=true; assert.deepStrictEqual(errs,[]);
});
console.log('All '+n+' passed'); process.exit(0);
