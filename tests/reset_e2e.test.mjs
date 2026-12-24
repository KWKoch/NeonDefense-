/* Reset progress, end to end: the real game page and the real cloud.js in jsdom, with Firebase mocked in memory and page reloads simulated.
   Checks that a reset leaves the cloud copy, the device copy and the live game fresh, on this device and on another open or offline device.
   Needs the jsdom package (npm i jsdom). Run: node tests/reset_e2e.test.mjs   (takes about a minute) */
// End-to-end check of "Reset progress": real index.html + real cloud.js in jsdom, Firebase mocked in memory,
// page reloads simulated (pagehide on the old page, then a fresh page sharing the same localStorage/sessionStorage/cloud).
let JSDOM,VirtualConsole; try{ ({JSDOM,VirtualConsole}=await import('jsdom')); }catch(e){ console.log('SKIP: jsdom is not installed (npm i jsdom)'); process.exit(0); }
import fs from 'fs';
const REPO=process.argv[2]||new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const html=fs.readFileSync(REPO+'/index.html','utf8').replace('/* test hook for headless checks */','window.__P=()=>P;window.__save=()=>save();window.__ra=()=>renderArmory();window.__UI=()=>UI;\n/* test hook for headless checks */');
const email=(html.match(/const TEST_EMAILS=\['([^']+)'/)||[])[1];
const cloudSrc=fs.readFileSync(REPO+'/cloud.js','utf8')
  .replace(/^import \{ firebaseConfig \} from '\.\/firebase-config\.js';/m,"const firebaseConfig={apiKey:'test'};")
  .replace(/\[\{initializeApp:app\},A,F\]=await Promise\.all\(\[[^\]]*\]\);/,'[{initializeApp:app},A,F]=window.__fb;')
  .replace(/location\.reload\(\)/g,'window.__reload()');
if(!cloudSrc.includes('window.__fb')) throw new Error('could not patch cloud.js imports');
const mkStore=()=>{ const m=new Map(); return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size;},_m:m}; };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function device(name,cloud){
  const ls=mkStore(), ss=mkStore(); let win=null, reloads=0, pending=null; const net={off:false};
  const user={uid:'u1',email,displayName:'T'};
  const F={doc:(db,c,id)=>c+'/'+id, getDoc:async p=>{ await sleep(5); if(net.off) throw Object.assign(new Error('offline'),{code:'unavailable'}); const d=cloud.get(p); return {exists:()=>!!d,data:()=>d&&JSON.parse(JSON.stringify(d))}; },
    setDoc:async(p,d)=>{ await sleep(5); if(net.off) throw Object.assign(new Error('offline'),{code:'unavailable'}); cloud.set(p,JSON.parse(JSON.stringify(d,(k,v)=>v&&v.__ts?Date.now():v))); }, deleteDoc:async p=>{ await sleep(5); cloud.delete(p); },
    serverTimestamp:()=>({__ts:1}), getFirestore:()=>({})};
  const A={getAuth:()=>({currentUser:user}), onAuthStateChanged:(a,cb)=>setTimeout(()=>cb(user),0), getRedirectResult:async()=>null};
  const boot=()=>{
    const vc=new VirtualConsole(); vc.on('jsdomError',e=>{ const m=String(e.message||e); if(!/Not implemented|ads\.js|serviceWorker/.test(m)) console.log(name,'jsdomError',m.slice(0,160)); });
    const dom=new JSDOM(html.replace('<script type="module" src="cloud.js"></script>',''),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://neon.squatchsquad.games/index.html',virtualConsole:vc,
      beforeParse(w){ const noop=()=>{};
        const ctx=new Proxy({},{get:(t,k)=>{ if(k==='measureText') return ()=>({width:10}); if(/create(Linear|Radial)Gradient|createPattern/.test(k)) return ()=>({addColorStop:noop}); if(k==='getImageData') return ()=>({data:new Uint8ClampedArray(4)}); return noop; },set:()=>true});
        w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'';
        w.matchMedia=()=>({matches:false,addListener:noop,addEventListener:noop}); w.AudioContext=undefined; w.scrollTo=noop;
        w.Ads=new Proxy({},{get:(t,k)=>k==='busy'||k==='rewardAvailable'?false:noop});
        Object.defineProperty(w,'localStorage',{value:ls}); Object.defineProperty(w,'sessionStorage',{value:ss});
        w.__fb=[{initializeApp:()=>({})},A,F];
        w.__reload=()=>{ if(pending) return; pending=setTimeout(()=>{ pending=null; reloads++; const old=win; try{ old.dispatchEvent(new old.Event('pagehide')); }catch(e){ console.log('pagehide err',e.message); } setTimeout(()=>{ old.close(); boot(); },30); },10); };
      }});
    win=dom.window; win.eval(cloudSrc); };
  boot();
  return {get w(){return win;}, ls, ss, net, get reloads(){return reloads;}, boot};
}
const settle=async(d,ms=4000)=>{ let r=-1; for(;;){ r=d.reloads; await sleep(ms); if(d.reloads===r) return; } };
const rich=()=>JSON.stringify({prog:{belt:{best:20,sel:20,perf:{3:1},eclr:{2:1},stars:{1:7,2:7}}},own:{belt:true},lv:{dmg:12,rate:9,hp:7},gems:500,epoch:0});
const summary=j=>{ try{ const o=JSON.parse(j||'{}'); return {best:((o.prog||{}).belt||{}).best||0, lv:Object.values(o.lv||{}).reduce((a,b)=>a+(+b||0),0)}; }catch(e){ return {err:String(e)}; } };
const report=(tag,cloud,d)=>{ const c=cloud.get('users/u1'); const out={cloud:c?summary(c.data):'none', local:d?summary(d.ls.getItem('rave-rampart-v5')):'-', live:d?{best:((d.w.__P().prog||{}).belt||{}).best||0,lv:Object.values(d.w.__P().lv||{}).reduce((a,b)=>a+b,0)}:'-'}; console.log(tag,JSON.stringify(out)); return out; };
let fail=0; const check=(cond,msg)=>{ console.log((cond?'PASS ':'FAIL ')+msg); if(!cond) fail++; };

/* Scenario 1: one device, tap Reset progress then Erase */
{ const cloud=new Map([['users/u1',{data:rich(),score:1}]]);
  const d=device('dev1',cloud); await settle(d);
  const a=report('before reset',cloud,d); check(a.live.best===20&&a.live.lv===28,'device loaded the saved progress first');
  d.w.__P().lv.dmg=13; d.w.__save();; await sleep(200);   // a change still waiting on the 1.5 s cloud sync when Erase is tapped
  const $=s=>d.w.document.querySelector(s);
  d.w.__UI().nav='arsenal'; d.w.__ra();
  { const tb=$('.wpn[data-tab="turret"]'); if(tb&&tb.getAttribute('aria-selected')!=='true'){ tb.click(); await sleep(50); } }   // the first-run tour may have opened the Command tab, which has no Reset button
  { const g=$('#gearBtn'); if(g){ g.click(); if(!$('#orb')) g.click(); } }   // build 270: Reset progress lives in Settings
  let b=$('[data-act="reset"]'); check(!!b,'Reset progress button is showing'); if(b) b.click(); await sleep(50);
  b=$('[data-act="reset2"]'); check(!!b,'Erase confirm is showing'); if(b) b.click();
  await settle(d,5000); await sleep(17000); await settle(d,3000);   // ride out the 15 s retry window too
  const z=report('after reset',cloud,d);
  check(z.cloud!=='none'&&z.cloud.best===0&&z.cloud.lv===0,'cloud copy starts fresh');
  check(z.local.best===0&&z.local.lv===0,'device copy starts fresh');
  check(z.live.best===0&&z.live.lv===0,'game in memory starts fresh');
  d.boot(); await settle(d); const y=report('after a later reload',cloud,d); check(y.cloud.best===0&&y.live.best===0&&y.live.lv===0,'still fresh after reopening');
}
/* Scenario 2: a second device (phone app) is open with the old save while the reset happens elsewhere */
{ const cloud=new Map([['users/u1',{data:rich(),score:1}]]);
  const d1=device('dev1',cloud), d2=device('dev2',cloud); await settle(d1); await settle(d2);
  await d1.w.eval('RRcloud.reset()'); await settle(d1,5000);
  d2.w.__save(); await settle(d2,5000); await sleep(3000); await settle(d2,3000); await settle(d1,3000);
  const z=report('two devices',cloud,d2);
  check(z.cloud!=='none'&&z.cloud.best===0&&z.cloud.lv===0,'other open device does not put the old save back in the cloud');
  check(z.live.best===0&&z.live.lv===0,'other open device starts fresh too');
}
/* Scenario 3: the phone is offline with the old save during the reset, then comes back online */
{ const cloud=new Map([['users/u1',{data:rich(),score:1}]]);
  const d1=device('dev1',cloud), d2=device('dev2',cloud); await settle(d1); await settle(d2);
  d2.net.off=true; await d1.w.eval('RRcloud.reset()'); await settle(d1,5000);
  check(d1.w.__P().epoch>0,'fresh save carries a reset stamp in the live game');
  d2.w.__P().lv.dmg=14; d2.w.__save(); await sleep(2500); d2.net.off=false; d2.w.dispatchEvent(new d2.w.Event('online')); await settle(d2,5000);
  const z=report('offline phone back online',cloud,d2);
  check(z.cloud.best===0&&z.cloud.lv===0,'offline phone coming back does not merge the old progress into the fresh account');
}
console.log(fail?fail+' FAILED':'ALL PASSED'); process.exit(fail?1:0);
