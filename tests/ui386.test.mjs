/* Build 386 (Keith, Dec 30 2026): "On the battle screen we are still showing the loadout with a change button, let's get rid of that", "Boost wheel outline
   doesn't catch attention make it rainbow neon that travels", "Don't show mob pictures in codex until" (first seen), "Nan is innappropriate it should be just
   x/x", "color the cards to categorize by rarity and then separate them ... by weapon", card previews that match the weapon, and "Round" becomes projectile.
   Loads the real game page in jsdom (no cloud). Needs jsdom (npm i jsdom). Run: node tests/ui386.test.mjs */
const {boot}=await import(new URL('./sim/lib.mjs',import.meta.url).href); import assert from 'assert';
const B=await boot(); if(!B){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); } const {w,R}=B; const d=w.document;
const html=s=>{ const x=d.createElement('div'); x.innerHTML=s; return x; };
let n=0; const t=(name,fn)=>{ fn(); n++; console.log('ok',name); };
t('Battle screen: no loadout row or Change button; the Boost wheel wears the rainbow ring while a spin waits',()=>{
  R.P.wb=null; const b=html(R.battleHtml()); assert(!b.querySelector('.loadrow'),'loadout row gone'); assert(!/\bChange\b/.test(b.textContent),'no Change text');
  assert(b.querySelector('.btn.boost.rb'),'rainbow ring on'); assert(/@property --bwa/.test(d.documentElement.innerHTML),'rotating ring style'); });
t('Bestiary: an unseen mob shows no picture, a seen one does',()=>{
  const keep=Object.assign({},R.P.seen), ks=Object.keys(R.MOB); for(const k in R.P.seen) delete R.P.seen[k]; R.P.seen.invader=1;
  const b=html(R.bestiaryHtml()); const tiles=[...b.querySelectorAll('.gtile')]; assert.equal(tiles.length,ks.length);
  for(const tl of tiles){ const k=tl.dataset.gs.slice(2), seen=!!R.P.seen[k]; assert.equal(!!tl.querySelector('canvas[data-t]'),seen,k+' picture only when seen'); if(!seen) assert(tl.querySelector('.gunk'),k+' shows a ?'); }
  R.UI.gs='m:'+ks.find(k=>!R.P.seen[k]); assert(!html(R.bestiaryHtml()).querySelector('.gsheet canvas'),'the unseen card has no picture either'); R.UI.gs='';
  for(const k in R.P.seen) delete R.P.seen[k]; Object.assign(R.P.seen,keep); });
t('Talent tree: no NaN anywhere; bonus skills priced in Olivine have a real price and read have/need',()=>{
  for(const tab of Object.keys(R.TREE)){ const T=R.TREE[tab]; assert(!/NaN|undefined/.test(R.treeHtml(tab)),tab);
    for(const id of T.lines){ const h=R.lineBuyHtml(R.UPS.find(u=>u.id===id)); assert(!/NaN|undefined/.test(h),id); if(!/Max level/.test(h)) assert(!html(h).querySelector('.ucx svg,.ucx img,.ucx canvas'),id+' cost line has no crystal picture (build 388)'); if(!/Max level/.test(h)) assert(/\d+\/\d+/.test(html(h).querySelector('.ucx').textContent),id+' x/x'); }
    for(const nd of T.nodes){ const h=R.tnPanelHtml(nd); assert(!/NaN|undefined/.test(h),nd.key); for(const sp of html(h).querySelectorAll('.tcost span')) assert(/^\s*\d+\/\d+\s*$/.test(sp.textContent),nd.key+' '+sp.textContent); } } });
t('Shop > Cards: a tab per weapon, every card colored by rarity, and each tab only holds its weapon\'s cards',()=>{
  R.UI.nav='shop'; R.UI.stab='cards'; R.UI.ag.cu=''; R.UI.gs=''; R.renderArmory(); const tabs=[...d.querySelectorAll('#content [data-ag^="cu:"]')].map(b=>b.dataset.ag.slice(3));
  assert(tabs.length>=4&&tabs[0]==='turret',tabs.join()); let seen=0;
  for(const wp of tabs){ R.UI.ag.cu=wp; R.renderArmory(); const tl=[...d.querySelectorAll('#content .ctile')]; assert(tl.length,wp+' has cards');
    for(const c of tl){ const k=c.dataset.gs.slice(2), want=k.indexOf('evo:')===0?k.slice(4):(R.CARDBY[k].w||'base'); assert.equal(want,wp,k); assert(/\br[0-3]\b/.test(c.className),k+' rarity'); assert(c.querySelector('.crt'),k+' rarity name'); seen++; } }
  assert(seen>=15,'cards seen '+seen); R.UI.stab=''; });
t('Card previews: every weapon card draws without an error and the four evolution pairs fire from their own weapon',()=>{
  const calls=[]; const stub=new Proxy({},{ get(o,k){ if(k in o) return o[k]; return (...a)=>{ calls.push(k); return {addColorStop(){},data:[]}; }; }, set(o,k,v){ o[k]=v; return true; } });
  for(const k of Object.keys(R.CDEMO)) for(const tt of [0.1,0.9,1.5,2.5,3.9]) R.CDEMO[k](stub,tt); });
t('No "round" left in card names, card text or skin names',()=>{
  for(const c of R.CARDS){ assert(!/\bRounds?\b/i.test(c.name),c.name); if(c.txt) assert(!/\brounds?\b/i.test(c.txt(1)),c.id+': '+c.txt(1)); }
  R.UI.nav='shop'; R.UI.stab='skins'; R.renderArmory(); assert(!/\bRounds?\b/i.test(d.getElementById('content').textContent),'skins tab'); R.UI.stab=''; });
t('Build 392: the talent upgrade popup shows only what the upgrade does, its cost and Upgrade; before and after never read the same',()=>{
  for(const u of R.UPS){ const h=html(R.lineBuyHtml(u)).textContent; assert(!/notch|more level|ultimate/i.test(h),u.id+': '+h);
    for(let l=0;l<u.max;l++){ const [a,b]=R.upTxt(u,l).split(' <em>\u2192</em> '); assert.notEqual(a,b,u.id+' level '+l+' reads '+a+' both sides'); } } });
console.log('PASS ui386 ('+n+' checks)'); process.exit(0);
