/* Ad provider: h5 (Google AdSense H5 Games Ads / Ad Placement API). Used by the site build (neon.squatchsquad.games).
   Docs: https://developers.google.com/ad-placement/apis  https://support.google.com/adsense/answer/9955214
   All providers expose the same interface (see portal/ads-core.js):
     Ads.interstitial(name, done)  Ads.prepareReward()  Ads.rewardAvailable()  Ads.showReward(onGranted)
     Ads.gameplayStart()  Ads.gameplayStop()  Ads.loadingDone()  Ads.boot(main)
     hooks set by the game: Ads.onPause, Ads.onResume, Ads.onChange;  state: Ads.busy, Ads.enabled, Ads.homeAds
   ADS_CLIENT_ID empty => ads off.  ADS_TEST_MODE true => data-adbreak-test="on". */
/* ===== THE AD SWITCH (build 249, Keith Dec 20 2026: "simulated ads with the rotation frequency ... Same for rewarded ads. Make sure it gets changed for the prod versions") =====
   ADS_SIMULATED=true  -> fake test ads with real-ad timing: rotating banners (in the run and on the menus) and a rewarded ad screen for revive, boosts, rerolls,
                          double rewards, the daily chest and energy. Nothing is loaded from any ad network and nothing is earned.
   ADS_SIMULATED=false -> the real AdSense path below.
   Simulated ads only ever run on the testing website and the testing APK (host neon.squatchsquad.games) or a local dev server. Anywhere else this file takes the real path
   even if the switch is left on. The store (production) builds do not use this file at all: build.mjs swaps in portal/<target>.js, which has no simulated ads.
   SIM_BANNER_S: the least time a banner ad stays up before another replaces it (60 s, per Google's banner refresh rules). Applies to every refresh: timer, level start, tab change.
   SIM_REWARD_S: length of the rewarded ad (rewarded videos are usually 15 to 30 s). SIM_SKIP_S: when the close button shows (closing early forfeits the reward).
   SIM_LOAD_MS: how long a rewarded ad takes to "load" before it can show.
   Interstitials: the game asks for one after every fifth win (IST_EVERY in index.html); SIM_INTER_S is when its close button shows. */
const ADS_SIMULATED=true;
const SIM_BANNER_S=60, SIM_REWARD_S=15, SIM_SKIP_S=5, SIM_LOAD_MS=1200;
const SIM_INTER_S=5;   /* build 252: a test interstitial (full-screen ad between levels) can be closed after this many seconds */
(function(){
  const h=location.hostname||'';
  if(!ADS_SIMULATED||!(h==='neon.squatchsquad.games'||h==='localhost'||h==='127.0.0.1')) return;
  const ADS=[
    {n:'Galaxy Gardens',t:'Grow a farm on the moon',c:'#3ddc84',b:'Play free'},
    {n:'Turbo Kart Rush',t:'Drift through 200 neon tracks',c:'#ff5c8a',b:'Install'},
    {n:'Word Orchard',t:'One puzzle a day keeps you sharp',c:'#f5b942',b:'Install'},
    {n:'Pocket Kingdoms',t:'Build, trade and defend your realm',c:'#7a8cff',b:'Play now'},
    {n:'Deep Sea Idle',t:'Your submarine works while you sleep',c:'#2ec4d6',b:'Install'},
    {n:'Chef Blitz',t:'Can you serve 100 orders?',c:'#ff8a3c',b:'Play free'},
    {n:'Stack Tower 3D',t:'Tap, stack, reach the clouds',c:'#c06bff',b:'Install'},
    {n:'Fitly',t:'10 minute workouts that fit any day',c:'#4fd1a5',b:'Get the app'}];
  let k=Math.floor(Math.random()*ADS.length);
  const esc=x=>String(x).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
  const pick=()=>ADS[(k++)%ADS.length];
  const creative=(a,big)=>'<div class="simad'+(big?' big':'')+'" style="--ac:'+a.c+'"><span class="sa-tag">Test ad</span><span class="sa-ic">'+esc(a.n.charAt(0))+'</span><span class="sa-tx"><b>'+esc(a.n)+'</b><i>'+esc(a.t)+'</i></span><span class="sa-cta">'+esc(a.b)+'</span></div>';
  const st=document.createElement('style');
  st.textContent='.simad{position:relative;display:flex;align-items:center;gap:8px;height:50px;width:100%;box-sizing:border-box;padding:0 8px;border-radius:8px;background:linear-gradient(90deg,color-mix(in srgb,var(--ac) 30%,#0b0f1a),#0b0f1a);border:1px solid color-mix(in srgb,var(--ac) 55%,transparent);color:#fff;text-align:left;cursor:pointer;font-family:inherit;animation:saIn .35s ease}'
   +'.simad .sa-tag{position:absolute;top:1px;right:4px;font-size:8px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}'
   +'.simad .sa-ic{flex:none;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-weight:800;font-size:18px;background:var(--ac);color:#0b0f1a}'
   +'.simad .sa-tx{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}.simad .sa-tx b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.simad .sa-tx i{font-style:normal;font-size:10px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'.simad .sa-cta{flex:none;font-size:11px;font-weight:700;padding:5px 9px;border-radius:6px;background:var(--ac);color:#0b0f1a}'
   +'@keyframes saIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}'
   +'#simrw{position:fixed;inset:0;z-index:9999;background:#05070d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;font-family:inherit;text-align:center;padding:24px;box-sizing:border-box}'
   +'#simrw .rw-top{position:absolute;top:max(12px,env(safe-area-inset-top));left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;font-size:12px}'
   +'#simrw .rw-tag{letter-spacing:.1em;text-transform:uppercase;opacity:.65}'
   +'#simrw .rw-x{min-width:36px;height:36px;border-radius:18px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}'
   +'#simrw .rw-art{width:min(80vw,320px);aspect-ratio:1;border-radius:24px;display:grid;place-items:center;font-size:96px;font-weight:900;color:#0b0f1a;background:radial-gradient(circle at 30% 25%,#fff8,transparent 40%),var(--ac);animation:saPulse 2.4s ease-in-out infinite}'
   +'@keyframes saPulse{50%{transform:scale(1.04) rotate(-2deg)}}'
   +'#simrw h2{margin:0;font-size:24px}#simrw p{margin:0;opacity:.8;font-size:14px}'
   +'#simrw .rw-bar{width:min(80vw,320px);height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#simrw .rw-bar i{display:block;height:100%;width:0;background:var(--ac)}'
   +'#simrw .rw-cta{font-size:15px;font-weight:800;padding:10px 22px;border-radius:10px;border:0;background:var(--ac);color:#0b0f1a}'
   +'#simrw .rw-ask{position:absolute;inset:0;background:rgba(0,0,0,.78);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}'
   +'#simrw .rw-ask button{min-width:200px;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font-size:14px;cursor:pointer}#simrw .rw-ask button.go{background:#fff;color:#05070d;border:0;font-weight:700}';
  (document.head||document.documentElement).appendChild(st);
  const before=()=>{ A.busy=true; try{ A.onPause(); }catch(e){} };
  const after=()=>{ A.busy=false; try{ A.onResume(); }catch(e){} };
  const A=window.Ads={name:'sim',sim:true,enabled:true,test:true,busy:false,homeAds:true,onPause(){},onResume(){},onChange(){},onSimTap(){},
    SIM_BANNER_S,SIM_REWARD_S,SIM_SKIP_S,SIM_LOAD_MS,SIM_INTER_S,
    gameplayStart(){}, gameplayStop(){}, loadingDone(){}, boot(main){ main(); }};
  /* banners: fill a box with a test creative; rotate() swaps it every SIM_BANNER_S seconds while the box is on screen and the page is visible */
  A.simBanner=box=>{ if(!box) return; box.innerHTML=creative(pick()); box.dataset.simAt=Date.now(); const ad=box.firstChild; ad.onclick=ev=>{ ev.stopPropagation(); try{ A.onSimTap(); }catch(e){} }; };
  /* build 252 (Keith, Dec 22 2026: "we need to comply with the rotation frequency"): an ad stays up at least SIM_BANNER_S seconds. A level start or a tab change
     keeps the ad already showing until it has had its 60 s; only then does a new one load. */
  A.simAge=box=>Date.now()-(+box.dataset.simAt||0);
  A.simRotate=box=>{ if(!box) return ()=>{}; if(!box.querySelector('.simad')||A.simAge(box)>=SIM_BANNER_S*1000) A.simBanner(box);
    const iv=setInterval(()=>{ if(!box.isConnected){ clearInterval(iv); return; } if(document.hidden||box.closest('[hidden]')) return; if(A.simAge(box)>=SIM_BANNER_S*1000) A.simBanner(box); },1000);
    return ()=>clearInterval(iv); };
  /* interstitial: one full-screen test ad at a natural break. Close shows after SIM_INTER_S seconds; done() runs when it closes. The game decides when to ask. */
  A.interstitial=(name,done)=>{ let called=false; const fin=()=>{ if(called) return; called=true; try{ done&&done(); }catch(e){} };
    if(A.busy) return fin(); before();
    const a=pick(), el=document.createElement('div'); el.id='simrw'; el.className='inter'; el.style.setProperty('--ac',a.c);
    el.innerHTML='<div class="rw-top"><span class="rw-tag">Test ad</span><span class="rw-cd"></span><button class="rw-x" type="button" aria-label="Close ad" hidden>\u00d7</button></div>'
      +'<div class="rw-art">'+esc(a.n.charAt(0))+'</div><h2>'+esc(a.n)+'</h2><p>'+esc(a.t)+'</p><button class="rw-cta" type="button">'+esc(a.b)+'</button>';
    document.body.appendChild(el);
    const cd=el.querySelector('.rw-cd'), x=el.querySelector('.rw-x'), t0=Date.now();
    const tick=()=>{ const l=SIM_INTER_S-(Date.now()-t0)/1000; if(l<=0){ cd.textContent=''; x.hidden=false; clearInterval(iv); } else cd.textContent='Close in '+Math.ceil(l)+' s'; };
    const iv=setInterval(tick,200); tick();
    el.querySelector('.rw-cta').onclick=()=>{ try{ A.onSimTap(); }catch(e){} };
    x.onclick=()=>{ clearInterval(iv); el.remove(); after(); fin(); };
  };
  /* rewarded: "loads" for SIM_LOAD_MS, then one full-screen ad of SIM_REWARD_S seconds. Close shows after SIM_SKIP_S; closing before the end forfeits the reward. */
  let ready=false, loading=false;
  A.prepareReward=()=>{ if(ready||loading||A.busy) return; loading=true; setTimeout(()=>{ loading=false; ready=true; try{ A.onChange(); }catch(e){} },SIM_LOAD_MS); };
  A.rewardAvailable=()=>ready;
  A.showReward=onGranted=>{
    if(!ready||A.busy) return false; ready=false; before();
    const a=pick(), el=document.createElement('div'); el.id='simrw'; el.style.setProperty('--ac',a.c);
    el.innerHTML='<div class="rw-top"><span class="rw-tag">Test ad</span><span class="rw-cd"></span><button class="rw-x" type="button" aria-label="Close ad" hidden>\u00d7</button></div>'
      +'<div class="rw-art">'+esc(a.n.charAt(0))+'</div><h2>'+esc(a.n)+'</h2><p>'+esc(a.t)+'</p><button class="rw-cta" type="button">'+esc(a.b)+'</button><div class="rw-bar"><i></i></div>';
    document.body.appendChild(el);
    const cd=el.querySelector('.rw-cd'), x=el.querySelector('.rw-x'), bar=el.querySelector('.rw-bar i'), t0=Date.now(); let done=false, held=0, heldAt=0;
    const left=()=>Math.max(0,SIM_REWARD_S-(Date.now()-t0-held)/1000);
    const finish=granted=>{ clearInterval(iv); el.remove(); after(); if(granted){ try{ onGranted&&onGranted(); }catch(e){} } try{ A.onChange(); }catch(e){} };
    const tick=()=>{ if(heldAt) return; const l=left(); bar.style.width=(100*(1-l/SIM_REWARD_S))+'%';
      if(l<=0){ if(!done){ done=true; cd.textContent='Reward earned'; x.hidden=false; } return; }
      cd.textContent='Reward in '+Math.ceil(l)+' s'; if(SIM_REWARD_S-l>=SIM_SKIP_S) x.hidden=false; };
    const iv=setInterval(tick,200); tick();
    el.querySelector('.rw-cta').onclick=()=>{ try{ A.onSimTap(); }catch(e){} };
    x.onclick=()=>{ if(done) return finish(true);
      heldAt=Date.now(); const ask=document.createElement('div'); ask.className='rw-ask';
      ask.innerHTML='<p>Close the ad? You will not get the reward.</p><button class="go" type="button">Keep watching</button><button class="no" type="button">Close ad</button>'; el.appendChild(ask);
      ask.querySelector('.go').onclick=()=>{ held+=Date.now()-heldAt; heldAt=0; ask.remove(); };
      ask.querySelector('.no').onclick=()=>finish(false); };
    return true;
  };
})();
if(!(window.Ads&&window.Ads.sim))
(function(){
  const ADS_CLIENT_ID='ca-pub-4954431316761739';
  const ADS_TEST_MODE=false;     // set true to see test ads while developing
  const FREQ_HINT='120s';        // minimum average time between interstitials (data-ad-frequency-hint)
  const INTERSTITIAL_EVERY=1;    // build 252: the game itself asks only after every fifth win (IST_EVERY in index.html); Google's own frequency cap still applies
  const qs=new URLSearchParams(location.search);
  const client=ADS_CLIENT_ID, test=ADS_TEST_MODE||qs.get('adtest')==='on';
  const A=window.Ads={name:'h5',enabled:false,test,busy:false,homeAds:true,onPause(){},onResume(){},onChange(){},
    interstitial(name,done){ done&&done(); }, prepareReward(){}, rewardAvailable(){ return false; }, showReward(){ return false; },
    gameplayStart(){}, gameplayStop(){}, loadingDone(){}, boot(main){ main(); }};
  if(!client) return;
  A.enabled=true;
  window.adsbygoogle=window.adsbygoogle||[];
  window.adBreak=window.adConfig=function(o){ window.adsbygoogle.push(o); };
  const s=document.createElement('script');
  s.async=true; s.crossOrigin='anonymous';
  s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);
  s.setAttribute('data-ad-client',client);
  s.setAttribute('data-ad-frequency-hint',FREQ_HINT);
  if(test) s.setAttribute('data-adbreak-test','on');
  // If the script is blocked/offline, adsbygoogle stays a plain array: calls queue harmlessly and no callbacks fire.
  s.onerror=()=>{ A.failed=true; ready=false; A.onChange(); };
  document.head.appendChild(s);
  adConfig({preloadAdBreaks:'on',sound:'on'});
  const before=()=>{ A.busy=true; try{ A.onPause(); }catch(e){} };
  const after=()=>{ A.busy=false; try{ A.onResume(); }catch(e){} };
  let ends=0;
  // Interstitial at a natural break (after a level ends, before the next screen). done() always runs.
  A.interstitial=(name,done)=>{
    let called=false; const fin=()=>{ if(called) return; called=true; done&&done(); };
    if(A.failed||A.busy||(++ends%INTERSTITIAL_EVERY)!==0) return fin();
    const t=setTimeout(fin,4000); // never block the game if the API never answers
    try{ adBreak({type:'next',name,beforeAd:before,afterAd:after,adBreakDone:()=>{ clearTimeout(t); fin(); }}); }catch(e){ clearTimeout(t); fin(); }
  };
  // Rewarded: ask the API; the button is shown only once beforeReward hands us showAdFn.
  let show=null, grant=null, ready=false;
  A.prepareReward=nm=>{
    if(A.failed||A.busy||ready) return;
    try{ adBreak({type:'reward',name:nm||'energy_refill',beforeAd:before,afterAd:after,
      beforeReward:fn=>{ show=fn; ready=true; A.onChange(); },
      adViewed:()=>{ try{ grant&&grant(); }catch(e){} },
      adDismissed:()=>{},
      adBreakDone:()=>{ show=null; ready=false; A.onChange(); }}); }catch(e){}
  };
  A.rewardAvailable=()=>ready;
  A.showReward=onGranted=>{ if(!show) return false; grant=onGranted; const f=show; show=null; ready=false; f(); return true; };
})();
