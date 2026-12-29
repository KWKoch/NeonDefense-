/* build 352 (Keith, Dec 28 2026: "we need teach bubbles or notification icons when new weapons become available"): a dot on the Arsenal button and on the
   weapon's tab once the account level opens it, cleared by opening that tab, which shows a one-time bubble on what the weapon is for. Needs jsdom.
   Run: node tests/wnew352.test.mjs */
import assert from 'assert';
import { boot } from './sim/lib.mjs';
let n=0; const t=async(name,fn)=>{ await fn(); n++; console.log('PASS',name); };
const B0=await boot(); if(!B0){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
const {w,R}=B0, d=w.document, P=R.P;
const home=()=>{ R.G.state='armory'; w.document.getElementById('armory').hidden=false; };
await t('a weapon the account level has not opened shows no dot; the laser (open from level 1, build 362) waits for the mortar', async()=>{ P.xpl=0; P.wav={}; P.wown={}; assert(!R.wNew('cryo')&&!R.wNew('rail')&&!R.wNew('laser')&&!R.anyWNew()); P.wown={mortar:1}; assert(R.wNew('laser')&&!R.wNew('cryo')); });
await t('once the level opens the laser, the Arsenal button and the Laser tab show a dot', async()=>{
  P.xpl=1e9; P.wav={}; P.wown={mortar:1}; home(); R.UI.nav='battle'; R.renderArmory();
  assert(R.wNew('laser')&&R.wNew('cryo')&&R.wNew('rail'),'all three open at a high level');
  assert(d.querySelector('.nav [data-nav="arsenal"] .nbd'),'dot on the Arsenal button');
  R.UI.nav='arsenal'; R.tab='turret'; R.renderArmory();
  for(const wp of ['laser','cryo','rail']) assert(d.querySelector('.wpn[data-tab="'+wp+'"] .nbd'),'dot on the '+wp+' tab'); assert(!d.querySelector('.wteach'),'no bubble until the tab is opened'); });
await t('opening the tab shows the bubble once and clears its dot', async()=>{
  R.tab='rail'; R.renderArmory(); const b=d.querySelector('.wteach'); assert(b&&/Railgun is ready/.test(b.textContent)&&/armor breaker/.test(b.textContent),'rail bubble'); assert(!d.querySelector('.wpn[data-tab="rail"] .nbd'),'rail dot gone');
  assert(P.wav.rail===1,'remembered'); R.renderArmory(); assert(!d.querySelector('.wteach'),'shown only once');
  b && d.body.appendChild(b); b.querySelector('[data-wtx]').click(); assert(!b.isConnected,'Got it closes it');
  assert(d.querySelector('.wpn[data-tab="laser"] .nbd'),'the laser still has its dot'); });
await t('a weapon already owned is never announced', async()=>{ P.wav={}; P.wown={laser:1}; assert(!R.wNew('laser')); });
await t('every bubble says what its weapon is for, in its lane', async()=>{ assert(/single target/i.test(R.WNEW_TXT.laser)&&/Energy/.test(R.WNEW_TXT.laser)); assert(/area/i.test(R.WNEW_TXT.cryo)&&/damages/.test(R.WNEW_TXT.cryo)); assert(/armor breaker/.test(R.WNEW_TXT.rail)&&/Physical/.test(R.WNEW_TXT.rail)); });
console.log('All '+n+' passed'); process.exit(0);
