/* build 344: cartoon alien art behind the TOON switch; geo keeps classic art (Keith, Dec 28 2026) */
import fs from 'fs'; import assert from 'assert'; import {JSDOM,VirtualConsole} from 'jsdom';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').replace('<script type="module" src="cloud.js"></script>','').replace('window.__rr={','window.__rr={drawShell:drawShell,TOON:TOON,TOON_SVG:TOON_SVG,toonKey:toonKey,toonDraw:toonDraw,shape:shape,');
const noop=()=>{}, vc=new VirtualConsole(); vc.on('jsdomError',noop);
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/index.html',virtualConsole:vc,beforeParse(w){ const st={}; const ctx=new Proxy({},{get:(t,k)=>k in st?st[k]:k==='measureText'?()=>({width:10}):/create(Linear|Radial)Gradient|createPattern/.test(k)?()=>({addColorStop:noop}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):noop,set:(t,k,v)=>{ st[k]=v; return true; }}); w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop; w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop}); }});
await new Promise(r=>setTimeout(r,600)); const R=dom.window.__rr; let pass=0; const ok=(c,m)=>{ assert.ok(c,m); pass++; };
ok(R.TOON.on===true,'cartoon art is on by default');
for(const k of ['rock','small','chunk']) ok(R.toonKey(k,{})===null,k+' (geo) keeps classic art');
ok(R.toonKey('invader',{brood:'shard'})===null,'ice shard (geo) keeps classic art');
ok(R.toonKey('boss',{bk:'haul'})==='boss_haul','Rock Hauler ship has cartoon art');
ok(R.toonKey('boss',{bk:'car'})===null,'Hive Carrier keeps classic art');
for(const k of ['invader','swarm','shield','brute','drop','dart','phantom','orb','leech','tender','egg','regen','hatch']) ok(R.toonKey(k,{})===k&&R.TOON_SVG[k],k+' has cartoon art');
for(const b of ['sac','mite','wasp','cent','beetle','ray','jelly']) ok(R.toonKey('invader',{brood:b})===b,b+' has cartoon art');
for(const b of [undefined,'cmd','hive','dread','idr','prism','lev','sov']) ok(R.TOON_SVG[R.toonKey('boss',{bk:b})],'boss '+(b||'mothership')+' has cartoon art');
let drew=0; const g=new Proxy({},{get:(t,k)=>k==='drawImage'?()=>{ drew++; }:k==='globalAlpha'?1:noop,set:()=>true});
R.TOON.img.invader={}; R.TOON.wh.invader={};
ok(R.toonDraw(g,'invader',14,{t:1,vx:0,vy:1})===true&&drew===1,'cartoon draws the bitmap when loaded');
R.TOON.on=false; drew=0; R.shape(g,'invader',14,{color:'#9cff5c',flash:0,t:1,rot:0,vx:0,vy:1,bs:1,lw:2.2,col:0}); ok(drew===0,'switch off draws classic art');
{ let dash=0, arcs=0; const c2=dom.window.document.querySelector('canvas'); const g2=c2&&c2.getContext('2d'); if(g2){ const sd=g2.setLineDash, ar=g2.arc; g2.setLineDash=()=>{ dash++; }; g2.arc=()=>{ arcs++; }; R.drawShell({t:0.2,dur:1,tx:100,ty:100,x:80,y:300}); g2.setLineDash=sd; g2.arc=ar; ok(dash===0&&arcs<=1,'build 348: a mortar shell draws no dashed landing ring or target marker'); } }
console.log('toon344: '+pass+' passed'); process.exit(0);
