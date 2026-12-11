/* Big rewards over the cloud's rate cap, end to end: the real game page and the real cloud.js in jsdom, with Firebase mocked in memory and the
   firestore.rules gem and crystal rate checks applied to every write. A first clear of a late level pays more crystals than the rules let rise
   at once (2 per second since the last rise). Checks that the clear's progress still saves, that the crystals survive a reload while the cloud
   holds them back, and that they land in the cloud once enough time has passed. Build 184 lost them on the next reload.
   Needs the jsdom package (npm i jsdom). Run: node tests/crystal_rate_e2e.test.mjs   (takes about a minute) */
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
    setDoc:async(p,d)=>{ await sleep(5); if(net.off) throw Object.assign(new Error('offline'),{code:'unavailable'}); const now=clock(); const n=JSON.parse(JSON.stringify(d,(k,v)=>v&&v.__ts?{__t:now}:v)); const why=rules(n,cloud.get(p),now); if(why){ denied.push(why); throw Object.assign(new Error('denied'),{code:'permission-denied'}); } cloud.set(p,n); }, deleteDoc:async p=>{ await sleep(5); cloud.delete(p); },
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
/* the rate checks of firestore.rules (update rule), with timestamps as {__t: ms} */
let skew=0; const clock=()=>Date.now()+skew; const denied=[]; const CR=['pow','tmp','rch','cap','frt'], T=x=>x&&x.__t;
function rules(n,o,now){
  if(!o) return null; const sec=t=>Math.floor((now-T(t))/1000);
  if(!((n.gems<=o.gems&&T(n.gt)===T(o.gt))||(n.gems>o.gems&&T(n.gt)===now&&n.gems-o.gems<=300&&n.gems-o.gems<=sec(o.gt)))) return 'gems';
  if(o.cb){ if(!n.cb||!n.ct) return 'cb missing'; const rise=CR.reduce((a,k)=>a+Math.max(0,n.cb[k]-(o.cb[k]||0)),0);
    if(!((rise===0&&T(n.ct)===T(o.ct))||(rise>0&&T(n.ct)===now&&rise<=5000&&rise<=2*sec(o.ct)))) return 'crystals'; }
  return null; }
let fail=0; const check=(cond,msg)=>{ console.log((cond?'PASS ':'FAIL ')+msg); if(!cond) fail++; };
const cbOf=o=>{ const r={}; for(const k of CR) r[k]=Math.max(0,((o.ce||{})[k]||0)-((o.cs||{})[k]||0)); return r; };
const tot=c=>CR.reduce((a,k)=>a+(+(c||{})[k]||0),0);
const save0={prog:{belt:{best:19,sel:20,perf:{},eclr:{},stars:{1:7,2:7,3:7}}},own:{belt:true},lv:{dmg:20,rate:15,hp:10},gems:400,epoch:0,
  ce:{pow:900,tmp:800,rch:300,cap:300,frt:0},cs:{pow:600,tmp:600,rch:100,cap:100,frt:0},tut:{tour:1,run:1,grab:1,cmdrun:1,command:1},intro:true};
const cloud=new Map([['users/u1',{data:JSON.stringify(save0),score:1,updated:1,gems:400,gt:{__t:Date.now()-5000},cb:cbOf(save0),ct:{__t:Date.now()-5000}}]]);
const d=device('dev1',cloud); await settle(d);
const before=tot(cloud.get('users/u1').cb);
{ const R=d.w.__rr; R.startLevel(20,'belt',false); await sleep(100); R.G.hp=R.G.maxHp; R.win(); }
const earned=tot(cbOf(d.w.__P()))-before;
check(earned>2*30,'a first clear of level 20 pays more than the rules let rise right away (+'+earned+')');
await sleep(4000);
let c=cloud.get('users/u1'), cp=JSON.parse(c.data);
check(denied.length>0,'the cloud refused the full rise');
check(((cp.prog||{}).belt||{}).best===20,'the clear itself still saved to the cloud');
check(tot(c.cb)===before,'the cloud held the crystals back');
d.boot(); await settle(d);
check(tot(cbOf(d.w.__P()))-before===earned,'after a reload the device still has the crystals from the clear');
skew=600000; await sleep(17000);   // ten minutes later the rules allow the rise; the 15 s retry lands it
c=cloud.get('users/u1');
check(tot(c.cb)-before===earned,'the crystals land in the cloud once the rules allow it');
check(d.ls.getItem('nd-owed-v1')===null,'nothing is left owed after it lands');
d.boot(); await settle(d);
check(tot(cbOf(d.w.__P()))-before===earned,'and they are still there after another reload');
console.log(fail?fail+' FAILED':'ALL PASS'); process.exit(fail?1:0);
