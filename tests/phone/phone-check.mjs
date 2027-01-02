// Phone smoke test for Neon Defense: plays the opening of Level 1 on emulated iPhones and an Android phone.
// Usage (from this folder):  npm run check            -> tests the repo's own files on a local server
//                            npm run check:live       -> tests https://neon.squatchsquad.games/
//                            node phone-check.mjs --only=pixel-7   (one device)
// Screenshots and report.json land in tests/phone/out/. Exit code 1 if any check fails.
//
// Test-only behaviour (nothing here changes the game or the site):
//  - Firebase is blocked in the test browser, so cloud.js takes its existing offline path and the game runs on a
//    local save. No account is signed in, nothing is written to Firestore.
//  - Ad scripts are blocked so automated runs never request or show real ads.
//  - The notch and home-bar insets of an installed iPhone app are simulated by swapping the CSS env() fallbacks
//    for the real inset sizes (desktop browsers report 0 for env(safe-area-inset-*)).
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { chromium, webkit, devices } from 'playwright';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(HERE, 'out');
const LIVE = 'https://neon.squatchsquad.games/';
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k)); return a ? (a.split('=')[1] ?? true) : undefined; };

// insets: top/bottom/left/right in CSS px, as the phone reports them in portrait
const DEVICES = [
  { id: 'iphone-15-app', label: 'iPhone 15 (installed app)', browser: webkit,
    ctx: { ...devices['iPhone 15'], viewport: { width: 393, height: 852 } }, insets: { top: 59, bottom: 34, left: 0, right: 0 } },
  { id: 'iphone-se', label: 'iPhone SE (Safari, smallest screen)', browser: webkit,
    ctx: devices['iPhone SE (3rd gen)'], insets: { top: 0, bottom: 0, left: 0, right: 0 } },
  { id: 'pixel-7', label: 'Pixel 7 (Chrome)', browser: chromium,
    ctx: devices['Pixel 7'], insets: { top: 0, bottom: 0, left: 0, right: 0 } },
];

const BLOCK = [/gstatic\.com\/firebasejs\//, /googlesyndication\.com/, /doubleclick\.net/, /googletagservices\.com/, /adservice\.google/, /google-analytics\.com/];

function repoBuild() { try { return +fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/const BUILD=(\d+)/)[1]; } catch { return null; } }

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css', '.txt': 'text/plain' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: `http://127.0.0.1:${srv.address().port}/` })));
}

// build 299 (Keith, Dec 25 2026: "Make sure that new enemy announcement artwork fits inside the space provided. The splitter is too zoomed to fit"):
// open every new-enemy card in turn and check its art leaves the 3 px border of its frame empty and is not blank
async function enemyCardsFit(page) {
  return page.evaluate(async () => { const R = __rr, G = R.G, bad = [], types = Object.keys(R.MOB).filter(k => R.MOB[k].spawn || k === 'boss' || k === 'drop');
    const close = () => { const b = document.querySelector('#teachov .tcard button'); if (b) { b.disabled = false; b.click(); } const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; };
    for (const k of types) { close(); G.teachQ = [{ kind: 'mob', type: k }]; R.openTeach(); await new Promise(r => setTimeout(r, 260));
      const cv = document.getElementById('tpic'); if (!cv) { bad.push(k + ': no art'); continue; }
      const W = cv.width, d = cv.getContext('2d').getImageData(0, 0, W, W).data; let edge = 0, any = 0;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { any++; if (x < 3 || y < 3 || x >= W - 3 || y >= W - 3) edge++; }
      if (!any) bad.push(k + ': blank'); else if (edge) bad.push(k + ': touches the frame (' + edge + ' px)'); }
    close(); return types.length + '|' + bad.join('; '); });
}
const showEnemyCard = (page, k) => page.evaluate(k => { const R = __rr, G = R.G; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.teachQ = [{ kind: 'mob', type: k }]; R.openTeach(); }, k);
const closeEnemyCard = page => page.evaluate(() => { const b = document.querySelector('#teachov .tcard button'); if (b) { b.disabled = false; b.click(); } const o = document.getElementById('teachov'); if (o) o.remove(); __rr.G.state = 'playing'; });

async function runDevice(d, url, expectBuild) {
  const checks = []; const shots = []; const errors = [];
  const chk = (name, pass, info = '') => { checks.push({ name, pass: !!pass, info: String(info) }); console.log(`  ${pass ? 'PASS' : 'FAIL'} ${name}${info ? ' (' + info + ')' : ''}`); };
  const note = (name, info) => { checks.push({ name, pass: null, info: String(info) }); console.log(`  INFO ${name}: ${info}`); };
  const dir = path.join(OUT, d.id); fs.mkdirSync(dir, { recursive: true });
  const shot = async (page, name) => { const f = path.join(dir, name + '.png'); await page.screenshot({ path: f }); shots.push(path.relative(OUT, f));
    // PHONE_LOG_SHOTS=1 also prints a small JPEG of each step into the log, for reviewers who can't download artifacts
    if (process.env.PHONE_LOG_SHOTS) { const j = await page.screenshot({ type: 'jpeg', quality: 40, scale: 'css' }); console.log(`SHOT ${d.id}/${name} ${j.toString('base64')}`); } };

  let browser;
  try { browser = await d.browser.launch(); }
  catch (e) { chk('browser starts', false, e.message.split('\n')[0]); return { id: d.id, label: d.label, checks, shots, errors }; }
  const ctx = await browser.newContext({ ...d.ctx, serviceWorkers: 'block', locale: 'en-US', timezoneId: 'America/Los_Angeles' });
  // returning-player hint: with Firebase blocked, cloud.js lets the game run on a local save (its offline path)
  // __forceTeach: the game hides its tips from automated browsers unless this is set (see coachOn in index.html)
  // build 361: WebGL is the only drawing path; this runner has no graphics chip, so pin the lowest quality level (nd-q 2, locked) as a slow phone would settle on
  await ctx.addInitScript(() => { window.__forceTeach = true; try { localStorage.setItem('nd-signed-in', '1'); localStorage.setItem('nd-q', '2'); localStorage.setItem('nd-qlock', '1'); } catch (e) {} });
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (BLOCK.some(rx => rx.test(u))) return route.abort();
    if (route.request().resourceType() === 'document' && (d.insets.top || d.insets.bottom || d.insets.left || d.insets.right)) {
      const r = await route.fetch(); let body = await r.text();
      for (const s of ['top', 'bottom', 'left', 'right']) body = body.replaceAll(`env(safe-area-inset-${s},0px)`, `${d.insets[s]}px`).replaceAll(`env(safe-area-inset-${s})`, `${d.insets[s]}px`);
      return route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html' } });
    }
    return route.continue();
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/firebasejs|ERR_FAILED|Failed to load resource|cloud init failed/i.test(m.text())) errors.push('console: ' + m.text()); });
  const W = d.ctx.viewport.width, H = d.ctx.viewport.height, I = d.insets;

  // --- load ---
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  await page.waitForFunction(() => window.__rr && window.__rr.G, null, { timeout: 30000 });
  note('load time', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const build = await page.evaluate(() => { const m = (document.getElementById('buildtag') || {}).textContent || ''; return +(m.match(/\d+/) || [0])[0]; });
  chk('build number', expectBuild ? build === expectBuild : build > 0, `site shows build ${build}${expectBuild ? ', expected ' + expectBuild : ''}`);
  await page.waitForFunction(() => document.getElementById('gate').hidden, null, { timeout: 15000 }).catch(() => {});
  chk('reaches the game without a sign-in wall (offline path)', await page.evaluate(() => document.getElementById('gate').hidden));
  // build 360: hold back the daily bonus screen during the walkthrough (step 06a opens it on purpose)
  await page.evaluate(() => { const d = new Date(); __rr.P.lgn = { d: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), n: 0 }; });
  chk('no sideways scrolling', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), await page.evaluate(() => document.documentElement.scrollWidth + ' vs ' + innerWidth));

  // --- intro ---
  const intro = page.locator('#introov button', { hasText: 'Skip' });  // the opening cinematic has Skip and (after 33 s) Begin
  if (await intro.isVisible().catch(() => false)) {
    await shot(page, '01-intro');
    // build 318: one screenshot per beat of the 2099 moon base cinematic (Earth, envoy launch, beam, rocks, RAVE, title)
    for (const [sec, nm] of [[3, '01a-cine-earth'], [10, '01b-cine-envoy'], [15.8, '01c-cine-envoy-taken'], [19.5, '01d-cine-rocks'], [26.5, '01e-cine-rave'], [31, '01f-cine-defend']]) {
      await page.evaluate(x => window.__cineSeek && window.__cineSeek(x), sec); await page.waitForTimeout(800); await shot(page, nm); }
    await intro.tap();
    chk('tap on Skip ends the cinematic', await page.waitForFunction(() => !document.getElementById('introov'), null, { timeout: 5000 }).then(() => true, () => false));
  } else chk('opening cinematic shows for a new player', false, 'no Skip button');

  // --- home screen: a new player gets the tour card pointing at Battle ---
  const tour = await page.waitForFunction(() => document.querySelector('#coach .ccard'), null, { timeout: 5000 }).then(() => true, () => false);
  await page.waitForTimeout(500);
  await shot(page, '02-home');
  chk('home tour points a new player at Battle', tour, tour ? await page.evaluate(() => document.querySelector('#coach h3').textContent) : 'no tour card');
  const clip = await page.evaluate(({ W, H, I }) => {
    const bad = [];
    for (const el of document.querySelectorAll('#armory button, #armory [data-act], #coach .ccard, #coach button')) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (el.closest('[hidden]')) continue;
      // only judge things a player sees without scrolling
      if (r.bottom < 0 || r.top > H) continue;
      const scroller = el.closest('[style*="overflow"], .scroll, #content');
      const off = r.left < I.left - 1 || r.right > W - I.right + 1 || (!scroller && (r.top < I.top - 1 || r.bottom > H - I.bottom + 1));
      if (off) bad.push(`${(el.textContent || el.dataset.act || el.className).trim().slice(0, 24)} @ ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return bad;
  }, { W, H, I });
  chk('home screen buttons clear of notch, home bar and screen edges', clip.length === 0, clip.slice(0, 6).join('; '));

  // --- deploy level 1 (the tour points at the Battle button) ---
  const deploy = page.locator('.pvwrap [data-act="deploy"]').first();
  let started = false;
  if (await deploy.isVisible().catch(() => false)) {
    await deploy.tap();
    started = await page.waitForFunction(() => ['playing', 'teach', 'cards'].includes(__rr.G.state), null, { timeout: 6000 }).then(() => true, () => false);
  }
  chk('tap on Battle starts Level 1', started, started ? '' : 'state ' + await page.evaluate(() => __rr.G.state));
  if (!started) { await shot(page, '03-not-started'); await browser.close(); return { id: d.id, label: d.label, build, checks, shots, errors }; }
  chk('it is Level 1', await page.evaluate(() => __rr.G.n === 1), 'level ' + await page.evaluate(() => __rr.G.n));

  // --- first in-battle tip must freeze the field ---
  const tipUp = await page.waitForFunction(() => __rr.G.state === 'teach' && (document.querySelector('#coach .ccard') || document.getElementById('teachov')), null, { timeout: 8000 }).then(() => true, () => false);
  chk('first battle tip appears', tipUp);
  if (tipUp) {
    // G.time is the animation clock and always runs; G.waveT is the battle clock that drives spawns and waves
    const snap = () => page.evaluate(() => { const G = __rr.G; return { state: G.state, time: G.waveT, wave: G.wave, n: G.enemies.length, pos: G.enemies.filter(e => !e.dead).map(e => [Math.round(e.x), Math.round(e.y)]).join('|') }; });
    const a = await snap();
    // watch the 2 s window in the page so a brief unfreeze between two cards is caught too
    const trace = await page.evaluate(() => new Promise(res => { const G = __rr.G, seen = []; let lastKey = ''; const t0 = performance.now(); const iv = setInterval(() => {
      const ov = document.querySelector('#coach h3') ? 'tip "' + document.querySelector('#coach h3').textContent + '"' : document.querySelector('#teachov h2') ? 'card "' + document.querySelector('#teachov h2').textContent + '"' : 'no tip';
      const k = G.state + ' / ' + ov; if (k !== lastKey) { seen.push(`${Math.round(performance.now() - t0)}ms ${k} clock ${G.waveT.toFixed(2)}`); lastKey = k; }
      if (performance.now() - t0 > 2000) { clearInterval(iv); res(seen); } }, 25); }));
    const b = await snap();
    await shot(page, '03-tip');
    chk('field is frozen while the tip is up', a.state === 'teach' && b.state === 'teach' && a.time === b.time && a.wave === b.wave && a.pos === b.pos && a.n === b.n,
      `over 2 s: battle clock ${a.time?.toFixed?.(2)}->${b.time?.toFixed?.(2)}, wave ${a.wave}->${b.wave}, mobs ${a.n}->${b.n}${a.pos === b.pos ? '' : ', mobs moved'}; ${trace.join(' > ')}`);
    const card = await page.evaluate(({ W, H, I }) => { const c = document.querySelector('#coach .ccard') || document.querySelector('#teachov .tcard'); if (!c) return null; const r = c.getBoundingClientRect(); return { ok: r.left >= I.left - 1 && r.right <= W - I.right + 1 && r.top >= I.top - 1 && r.bottom <= H - I.bottom + 1, r: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}` }; }, { W, H, I });
    if (card) chk('tip card fits on screen, clear of notch and home bar', card.ok, card.r);
  }

  // --- dismiss every tip with taps, then the battle must run ---
  // more tips can follow a moment later (Fire a weapon, new enemy cards), so wait for 3 s of clear play
  // build 278 (Keith, Dec 24 2026: "turret shouldn't turn, the turret should slide"): the aiming tip as a phone player sees it
  let aimTip = '', tipsSeen = [];
  const taps = await clearTips(page, 1500, async title => { if (tipsSeen.at(-1) !== title) tipsSeen.push(title); if (title === 'Hold the line' && !aimTip) { await page.locator('#coach button[data-c="next"]').tap({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(500); title = await page.evaluate(() => { const h = document.querySelector('#coach h3'); return h ? h.textContent.trim() : ''; }); if (tipsSeen.at(-1) !== title) tipsSeen.push(title); }
    if (title === 'Move the turret' && !aimTip) { await page.waitForTimeout(1600); aimTip = await page.evaluate(() => { const c = document.querySelector('#coach .ccard, #teachov .tcard'); return c ? c.textContent : ''; }); await shot(page, '03b-aim-tip-phone'); } });
  chk('aiming tip names both ways to aim on a phone (drag, or tap a spot)', /Drag, or tap a spot/.test(aimTip), aimTip.slice(0, 120) || 'aim tip not seen; tips: ' + tipsSeen.join(' > '));
  const running = await page.waitForFunction(() => __rr.G.state === 'playing', null, { timeout: 8000 }).then(() => true, () => false);
  const whatsUp = () => page.evaluate(() => { const t = document.querySelector('#coach h3, #teachov h2'); const bs = [...document.querySelectorAll('#coach button, #teachov button')].map(b => { const r = b.getBoundingClientRect(); return `${b.textContent.trim()}${b.disabled ? ' (disabled)' : ''} @ ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; }); return (t ? '"' + t.textContent + '"' : 'no tip') + (bs.length ? ', buttons: ' + bs.join(', ') : '') + ', screen ' + innerWidth + 'x' + innerHeight; });
  chk('tips close with taps and the battle resumes', running, `${taps} taps, state ${await page.evaluate(() => __rr.G.state)}${running ? '' : ', showing ' + await whatsUp()}`);
  if (!running) await shot(page, '04-stuck');
  if (running) {
    const c0 = await page.evaluate(() => __rr.G.waveT);
    // FPS / stutter over 4 s of live play
    const perf = await page.evaluate(() => new Promise(res => { const ts = []; const t0 = performance.now(); const f = t => { ts.push(t); if (t - t0 < 4000) requestAnimationFrame(f); else { const d = ts.slice(1).map((t, i) => t - ts[i]); res({ fps: Math.round(d.length / ((ts.at(-1) - ts[0]) / 1000)), long: d.filter(x => x > 50).length, worst: Math.round(Math.max(...d)) }); } }; requestAnimationFrame(f); }));
    const c1 = await page.evaluate(() => ({ time: __rr.G.waveT, mobs: __rr.G.enemies.filter(e => !e.dead).length, state: __rr.G.state }));
    chk('battle clock runs after the tips', c1.time > c0 + 0.05, `clock ${c0.toFixed(2)}->${c1.time.toFixed(2)}, ${c1.mobs} mobs on field`);
    note('frame rate (emulated on a server with no graphics chip, not a real phone)', `${perf.fps} fps, ${perf.long} frames over 50 ms, worst ${perf.worst} ms`);
    await clearTips(page, 1000);
    await shot(page, '04-battle');
    const hud = await page.evaluate(({ W, H, I }) => { const bad = []; for (const el of document.querySelectorAll('#hud button, #hud > *, #dock button, #dock .tool:not([hidden]), #cmdDock button, #pauseBtn, #spdBtn')) { const r = el.getBoundingClientRect(); if (!r.width || !r.height || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue; if (r.left < I.left - 1 || r.right > W - I.right + 1 || r.top < I.top - 1 || r.bottom > H - I.bottom + 1) bad.push(`${(el.id || el.className || el.tagName).toString().slice(0, 20)} @ ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`); } return bad; }, { W, H, I });
    chk('battle controls clear of notch, home bar and screen edges', hud.length === 0, hud.slice(0, 6).join('; '));
    // level-up picks fly over the paused battle (build 180, Keith Dec 10 2026): force one open, the field must stay in view above the panel
    await page.evaluate(() => { __rr.G.pickQ = Math.max(1, __rr.G.pickQ); });
    const lvUp = await page.waitForFunction(() => __rr.G.state === 'cards' && document.querySelector('#shop.fly .pk'), null, { timeout: 6000 }).then(() => true, () => false);
    chk('level-up picks open', lvUp, lvUp ? '' : 'state ' + await page.evaluate(() => __rr.G.state));
    if (lvUp) {
      await page.waitForTimeout(400);
      const lc0 = await page.evaluate(() => __rr.G.waveT);
      const fly = await page.evaluate(({ W, H, I }) => { const s = document.getElementById('shop'), p = document.getElementById('play'), sr = s.getBoundingClientRect(), pr = p.getBoundingClientRect(), bg = getComputedStyle(s).backgroundColor;
        const shown = Math.max(0, Math.min(pr.bottom, sr.top) - pr.top) / pr.height;
        const bad = [...s.querySelectorAll('.pk, button')].map(b => b.getBoundingClientRect()).filter(r => r.left < I.left - 1 || r.right > W - I.right + 1 || r.top < I.top - 1 || r.bottom > H - I.bottom + 1).length;
        return { shown: Math.round(shown * 100), cards: s.querySelectorAll('.pk').length, bad, panel: `${Math.round(sr.top)}..${Math.round(sr.bottom)} of ${H}`, field: `${Math.round(pr.top)}..${Math.round(pr.bottom)}`, solid: bg === 'rgb(0, 0, 0)' }; }, { W, H, I });
      chk('level-up panel leaves the field in view', fly.shown >= 50 && !fly.solid, `${fly.shown}% of the field visible above the panel, panel ${fly.panel}, field ${fly.field}`);
      chk('level-up cards fit on screen, clear of notch and home bar', fly.cards > 0 && fly.bad === 0, `${fly.cards} cards, ${fly.bad} off screen`);
      await shot(page, '04b-levelup');
      // build 380 (Keith, Dec 30 2026: "I don't want the required weapon shown"): a fixed offer of three weapon cards (a mortar card that needs the laser,
      // a laser card, a turret card that needs the laser) shows no required weapon
      const needs = await page.evaluate(() => { const R = __rr, G = R.G, old = G.offer.slice(); G.offer = ['mhot', 'lpow', 'amig'].map(k => R.CARDBY[k]); R.renderCards();
        const out = [...document.querySelectorAll('#shop .pk')].map(b => (b.querySelector('.pneed') ? 'line ' : '') + (/\bNeeds\b/.test(b.textContent) ? b.textContent : '')); window.__oldOffer = old; return out; });
      await shot(page, '04c-cards-needs');
      chk('weapon cards show no required weapon', needs.length === 3 && needs.every(t => t === ''), JSON.stringify(needs));
      await page.evaluate(() => { __rr.G.offer = window.__oldOffer; __rr.renderCards(); });
      const lc1 = await page.evaluate(() => __rr.G.waveT);
      chk('battle is paused while picking', lc1 === lc0, `clock ${lc0.toFixed(2)}->${lc1.toFixed(2)}`);
      await page.locator('#shop .pk').first().tap({ timeout: 4000 }).catch(() => {});
      const back = await page.waitForFunction(() => __rr.G.state !== 'cards', null, { timeout: 4000 }).then(() => true, () => false);
      chk('tap on a card picks it and closes the panel', back && await page.evaluate(() => document.getElementById('shop').hidden || __rr.G.state !== 'cards'), 'state ' + await page.evaluate(() => __rr.G.state));
      await clearTips(page, 500);
    }
    // build 204: the cryo cloud draws as drifting mist, and the shatter tick flashes blue-white (screenshots for review)
    const cyOk = await page.evaluate(() => { try { const R = __rr, G = R.G; if (G.state !== 'playing') return 'state ' + G.state; G.tools.cryo = true; R.P.seen = R.P.seen || {}; R.P.seen.rock = 1;   /* build 320: level 1 opens on invaders now, so the first rock would pop its new-enemy card and pause the field */
      for (let i = 0; i < 6; i++) { const e = R.spawn('rock', 260 + (i % 3) * 40, 360 + (i / 3 | 0) * 40, { cr: 0 }); e.vy = 0; e.vx = 0; e.hp = e.maxhp = 1e6; }
      R.cryoHit(300, 380); return G.cyc.length ? '' : 'no cloud'; } catch (e) { return e.message; } });
    if (!cyOk) { await page.waitForTimeout(700); await shot(page, '04c-cryo-cloud');
      await page.evaluate(() => { for (const e of __rr.G.enemies) if (e.cy) e.cy.t = 0.001; });
      await page.waitForFunction(() => __rr.G.enemies.every(e => !e.cy), null, { timeout: 3000 }).catch(() => {});
      var cyFl = await page.evaluate(() => (__rr.G.cyf || []).length > 0 || __rr.G.cyc.some(c => c.fl > 0)); await shot(page, '04d-cryo-flash'); }
    chk('cryo cloud draws, and its shatter flashes', !cyOk && cyFl, cyOk || 'no flash');
    // build 222: the cryo jet takes off on a slant like a real jet, not straight up. Three jets at points of the climb-out, for review.
    const tkOk = await page.evaluate(() => { try { const R = __rr, G = R.G; G.cyb = []; const dp = R.defPos('cryo');
      for (const t of [0.12, 0.42, 0.75, 1.0]) G.cyb.push({ sx: dp.x, sy: dp.y - 11, tx: 150, ty: 380, t: t, dur: 1e9, ex: 670, face: 0 });
      const h = R.cyPath(G.cyb[0], 0.4), q = R.cyPath(G.cyb[0], 0.9), a = Math.atan2(-q.dy, q.dx) * 180 / Math.PI;
      return Math.abs(h.x - dp.x) > 1 ? 'hover drifts' : !(a > 8 && a < 50) ? 'angle ' + a.toFixed(1) : ''; } catch (e) { return e.message; } });
    await page.waitForTimeout(150); await shot(page, '04e-cryo-takeoff'); await page.evaluate(() => { __rr.G.cyb = []; __rr.G.cryoT = 0; });
    await page.waitForTimeout(150); await shot(page, '04f-cryo-pad');
    chk('cryo jet lifts straight up off its pad, then flies off at an angle', !tkOk, tkOk);
    // build 229: the laser is an emitter with a focusing bell, and energy gathers at the bell's mouth (screenshots for review)
    const lzOk = await page.evaluate(() => { try { const R = __rr, G = R.G; G.tools.laser = true; const e = R.spawn('rock', 340, 330, { cr: 0 }); e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e7;
      G.las = { e: e, t: 2.4, man: true }; const p = R.defPos('laser'), q = R.lasTip(), d = Math.hypot(q.x - p.x, q.y - (p.y - R.LAS_PIV));
      return Math.abs(d - R.LAS_LEN) > 0.5 ? 'tip ' + d.toFixed(1) : q.x <= p.x ? 'not aimed' : ''; } catch (e) { return e.message; } });
    await page.waitForTimeout(150); await shot(page, '04g-laser-firing');
    await page.evaluate(() => { const G = __rr.G; G.las = null; G.lasT = 0.6; }); await page.waitForTimeout(120); await shot(page, '04h-laser-charging');
    await page.evaluate(() => { const G = __rr.G; G.las = null; G.las2 = null; delete G.tools.laser; });
    chk('laser beam leaves the mouth of its focusing bell', !lzOk, lzOk);
    // build 398 (Keith, Dec 30 2026: "Laser is still retargetting inside .5sec", picked "Emitter holds still"): at 1x speed, in real time, the laser kills a
    // mob and moves to the next one. The emitter must hold still for the wait and the beam must not reach the next mob before 0.5 s after the kill.
    const lzT = await page.evaluate(() => new Promise(res => { try { const R = __rr, G = R.G; G.speed = 1; if (G.state !== 'playing') G.state = 'playing'; G.paused = false; G.tools.laser = true; G.las = null; G.las2 = null; G.lasOH = false; G.lasH = 0;
      const keep = () => { G.enemies = G.enemies.filter(e => e === A || e === B); G.pickQ = 0; if (G.state !== 'playing') G.state = 'playing'; };
      const A = R.spawn('rock', 150, 300, { cr: 0 }), B = R.spawn('rock', 470, 330, { cr: 0 }); for (const e of [A, B]) { e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e7; e.res = { k: 1, b: 1, e: 1 }; }
      A.hp = A.maxhp = 2e7; keep(); G.las = R.lasNew(A); G.lasT = 0; const t0 = performance.now(); let kill = 0, a0 = 0, turn = 0, on = 0, out = {}, gk = 0, fr = 0, X = null, onAt = 0, lastOn = 0;
      const tick = () => { keep(); const now = performance.now(), b = G.las;
        if (!X && b && b.on) { X = b.e; onAt = now; } if (X && !kill && !X.dead && now - onAt > 300) R.killEnemy(X, true, 'laser');
        fr++; if (X && !kill && b && b.on && b.e === X) lastOn = now; if (X && !kill && X.dead) { kill = now; a0 = G.lasA; gk = G.time; }
        if (kill && !turn && Math.abs(G.lasA - a0) > 0.01) turn = now;
        if (kill && b && b.on && b.e !== X) { on = now; out = { turn: Math.round(turn - kill), beam: Math.round(on - kill), gameBeam: +(G.time - gk).toFixed(3), off: Math.round(on - (lastOn || kill)), fps: Math.round(fr / ((now - t0) / 1000)), tgt: b.e === B ? 'B' : b.e === A ? 'A' : b.e.type }; }
        if (on) { A.dead = true; B.hp = 0; B.dead = true; G.las = null; delete G.tools.laser; return res(out); }
        if (now - t0 > 30000) { delete G.tools.laser; return res({ err: kill ? 'no new beam' : 'no kill', state: G.state, las: b ? (b.e === A ? 'A' : b.e === B ? 'B' : b.e.type) + (b.on ? ' on' : ' wait') + ' h' + (b.hold || 0).toFixed(2) : 'none', fps: Math.round(fr / 30) }); }
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick); } catch (e) { res({ err: e.message }); } }));
    console.log('LASER-RETARGET ' + JSON.stringify(lzT));
    if (await page.evaluate(() => (__rr.G.las, true) && __rr.LAS_SETTLE >= 0.5)) chk('after a kill the laser beam is fully off for at least 0.5 s before it fires on the next mob (real time, 1x; build 433)', !lzT.err && lzT.gameBeam >= 0.5 && lzT.beam >= 480 && lzT.off >= 480 && (!lzT.turn || lzT.turn >= 480), JSON.stringify(lzT));   // build 433: game time from G.time (G.waveT resets when a new wave starts, which made the old reading negative)
    // build 230: spaceships stop just above the ozone and fire at the city (screenshot for review)
    const shOk = await page.evaluate(() => { try { const R = __rr, G = R.G; G.teachQ = []; const ms = [];
      for (const [ty, x] of [['dart', 140], ['brute', 300], ['shield', 460]]) { const e = R.spawn(ty, x, R.ozY(x) - 30, { cr: 0 }); e.hp = e.maxhp = 1e7; ms.push(e); }
      window.__ships = ms; return ''; } catch (e) { return e.message; } });
    const clearTeach = () => page.evaluate(() => { const G = __rr.G; G.teachQ = []; if (G.state === 'playing') G.pickQ = 0; const to = document.getElementById('teachov'); if (to) to.remove(); if (G.state === 'teach') G.state = 'playing'; if (G.state === 'cards' && __rr.pickCard) __rr.pickCard(0); if (__rr.coachNow && __rr.coachNow()) __rr.coachEnd(); });   /* build 323: a level-up panel or the first-run walkthrough's last card (build 318) can open mid-wait and freeze the ships (flaky 'parked' count) */
    for (let i = 0; i < 16; i++) { await clearTeach(); await page.waitForTimeout(300); }
    const shPk = await page.evaluate(() => { const ms = window.__ships || []; return ms.filter(e => !e.dead && e.park && e.y < __rr.ozY(e.x)).length; });
    const shSt = await page.evaluate(() => { const G = __rr.G; return G.state + ' w' + G.wave + '/' + G.NW + ' ' + (window.__ships || []).map(e => e.type + (e.dead ? ' dead' : '') + (e.park ? ' parked' : '') + ' y' + Math.round(e.y) + '/' + Math.round(__rr.ozY(e.x))).join(', '); });
    await shot(page, '04i-ships-firing');
    await page.evaluate(() => { for (const e of (window.__ships || [])) e.dead = true; __rr.G.enemies = __rr.G.enemies.filter(e => !e.dead); __rr.G.eshots = []; });
    await clearTeach();
    for (let i = 0; i < 4 && await page.evaluate(() => __rr.G.state === 'cards'); i++) {
      await page.locator('#shop .pk').first().tap({ timeout: 4000 }).catch(() => {});
      await page.waitForFunction(() => __rr.G.state !== 'cards', null, { timeout: 3000 }).catch(() => {});
    }
    chk('spaceships stop above the ozone and fire', !shOk && shPk >= 2, shOk || ('parked ' + shPk + ' (' + shSt + ')'));
    // build 231: every base defense goes for the mob closest to the ozone, even mid-field (Keith's level 18 screenshot): laser must leave a ship near the top
    const fcErr = await page.evaluate(() => { try { const R = __rr, G = R.G; G.enemies = G.enemies.filter(e => e.dead); G.bullets = []; G.eshots = [];
      const mk = (ty, x, y) => { const e = R.spawn(ty, x, y, { cr: 0 }); e.hp = e.maxhp = 1e7; e.vy = 0; e.vx = 0; return e; };
      const top = mk('brute', 470, 90), top2 = mk('brute', 330, 70), mid = mk('brute', 200, R.ozY(200) - 170);
      G.tools.laser = true; G.las = { e: top, t: 2 }; window.__fc = { top, top2, mid }; return ''; } catch (e) { return e.message; } });
    for (let i = 0; i < 8; i++) { await page.evaluate(() => { const G = __rr.G; G.teachQ = []; const to = document.getElementById('teachov'); if (to) to.remove(); if (G.state === 'teach') G.state = 'playing'; G.pickQ = 0; if (G.nextT !== null) G.nextT = 999; for (const e of G.enemies) { if (e.vy !== undefined && window.__fc && (e === window.__fc.top || e === window.__fc.mid)) { e.vy = 0; e.vx = 0; } } }); await page.waitForTimeout(150); }
    const fcOn = await page.evaluate(() => { const G = __rr.G, f = window.__fc; return !!(f && G.las && G.las.e === f.mid) + '|' + (G.las && G.las.e && Math.round(G.las.e.y)) + '|' + G.state; });
    await shot(page, '04j-focus-lowest');
    await page.evaluate(() => { const f = window.__fc; if (f) { f.top.dead = true; f.top2.dead = true; f.mid.dead = true; } const G = __rr.G; G.enemies = G.enemies.filter(e => !e.dead); G.las = null; });
    chk('laser leaves a ship near the top for the mob closest to the ozone', !fcErr && fcOn.startsWith('true'), fcErr || fcOn);
    // build 245: ad space above the battle HUD, current/max inside the base health bar, and a level intro that keeps the level number on screen
    await page.evaluate(() => { const R = __rr; R.startLevel(8, 'belt', false); const G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; });
    await page.waitForTimeout(1900);
    const ui245 = await page.evaluate(() => { const ad = document.getElementById('playad'), hud = document.getElementById('hud'), b = document.getElementById('banner'), t = document.getElementById('hpTxt'), play = document.getElementById('play');
      if (!ad || ad.hidden) return 'no ad space'; const ar = ad.getBoundingClientRect(), hr = hud.getBoundingClientRect(), pr = play.getBoundingClientRect();
      if (ar.height < 40) return 'ad space too short ' + ar.height; if (ar.bottom > hr.top + 1) return 'ad space overlaps the top bar'; if (ar.bottom > pr.top + 1) return 'ad space overlaps the field';
      if (!/^\d+\/\d+$/.test(t.textContent)) return 'health text "' + t.textContent + '"';
      if (!/Level 8/.test(b.textContent)) return 'level number gone from the intro at 1.9 s: ' + b.textContent.slice(0, 60);
      if (!b.querySelector('.bnm')) return 'no level name under the number'; return ''; });
    await shot(page, '04k-level-intro');
    chk('ad space above the top bar, health number in the bar, level number stays in the intro', !ui245, ui245);
    // build 271 (Keith, Dec 24 2026): retro arcade touches. A staged field: a formation that lost ships, a Splitter's medium and small rocks, the bonus courier
    // and a kill breaking into line debris, shot with Vector art on and again with it off (the switch in Settings).
    const lvl14 = async () => { await page.evaluate(() => { const R = __rr; R.P.seen = R.P.seen || {}; for (const k in R.MOB) R.P.seen[k] = 1; R.startLevel(14, 'belt', false); const G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.events = []; G.nextT = 999; G.bonusT = -1; });
      await page.waitForTimeout(3600); };   // let the level intro finish
    const stage = () => page.evaluate(() => { const R = __rr, G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.enemies.length = 0; G.bullets.length = 0; G.parts.length = 0;
      R.spawnFormation(5, 2, 0, 0, { warp: 0 }); const ms = G.enemies.filter(e => e.type === 'invader'); ms.forEach((e, i) => { if (i % 3 === 0) e.dead = true; }); ms[0].form.oy = 170; ms[0].form.vx = 0;
      const c = R.spawn('chunk', 150, 330, {}); c.vy = 0; R.killEnemy(c, true, 'turret'); const mids = G.enemies.filter(e => e.brk); R.killEnemy(mids[0], true, 'turret');
      for (const e of G.enemies) if (e.type === 'small') { e.vy = 2; e.vx *= 0.15; } const k = R.spawn('chunk', 450, 330, {}); k.vy = 2; const d = R.spawn('dart', 300, 300, {}); d.vy = 1;
      R.bonusSpawn(); G.bonus.x = 300; G.bonus.vx = 6; const x = R.spawn('dart', 420, 270, {}); R.killEnemy(x, true, 'turret'); G.floats.length = 0;
      const a = document.getElementById('achToast'); if (a) a.style.display = 'none'; return R.VEC.on; });
    await page.evaluate(() => __rr.vecSet(true, false)); await lvl14(); const rOn = await stage(); await page.waitForTimeout(220); await shot(page, '04r-retro-on');
    await page.evaluate(() => __rr.vecSet(false, false)); await stage(); await page.waitForTimeout(220); await shot(page, '04s-retro-off');
    const rOk = await page.evaluate(() => { const G = __rr.G; return !!G.bonus && G.enemies.some(e => e.brk) && G.enemies.some(e => e.type === 'invader'); });
    // build 437 (Keith, Jan 1 2027: "There is still a weird flip mechanic on spawn ... I want them to warp in, in final march position"): an invader
    // formation warping in, shot frame by frame (classic look, then Vector), so how the ships appear can be judged.
    for (const vec of [false, true]) {
      await page.evaluate(v => { const R = __rr, G = R.G; R.vecSet(v, false); G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.speed = 1;
        G.enemies.length = 0; G.warps.length = 0; G.bullets.length = 0; G.parts.length = 0; G.rings.length = 0; G.events = []; G.nextT = 1e9; G.bonus = null; G.floats.length = 0;
        R.spawnFormation(5, 2, 30, 0, { rx: 0.5 }); const a = document.getElementById('achToast'); if (a) a.style.display = 'none'; }, vec);
      let t0 = 0; for (const [ms, nm] of [[250, 'a'], [550, 'b'], [850, 'c'], [1100, 'd'], [1250, 'e'], [1500, 'f'], [2200, 'g']]) { await page.waitForTimeout(ms - t0); t0 = ms;
        const st = await page.evaluate(() => { const G = __rr.G; const s = G.enemies.filter(e => e.type === 'invader'); return G.warps.length + ' warping, ' + s.length + ' in play' + (s[0] ? ', first at ' + Math.round(s[0].x) + ',' + Math.round(s[0].y) + ' form ' + Math.round(s[0].form.ox) + ',' + Math.round(s[0].form.oy) + ' dir ' + s[0].form.dir : ''); });
        note('warp-in ' + (vec ? 'vector ' : 'classic ') + ms + ' ms', st); await shot(page, '04w-warp-' + (vec ? 'v' : 'c') + '-' + nm); } }
    // build 443 (Keith, Jan 1 2027: "isolate where the flip animation is and destroy it"): a level 9 row (health factor 6.75) warping in, shot on the
    // game's own renderer from the frame before it lands through 1.5 s of marching. 'old' puts the health factor back in the hit-recoil field the way builds
    // 426-442 did (the ship was drawn squashed by its square, upside down, and flipped back); 'new' is the game as built. Printed as SHOTZ lines.
    for (const mode of ['old', 'new']) {
      await page.evaluate(m => { const R = __rr, G = R.G; R.toonSet(true); R.vecSet(false, false); G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.speed = 1;
        G.enemies.length = 0; G.warps.length = 0; G.bullets.length = 0; G.parts.length = 0; G.rings.length = 0; G.events = []; G.nextT = 1e9; G.bonus = null; G.floats.length = 0; G.n = 9;
        R.spawnFormation(5, 2, 30, 0, { rx: 0.03 }); if (m === 'old') for (const q of G.warps) { const c = q.cb; q.cb = e => { if (c) c(e); e.hk = e.hxk; }; }
        const a = document.getElementById('achToast'); if (a) a.style.display = 'none'; }, mode);
      let t0 = 0; for (const ms of [1100, 1230, 1300, 1380, 1480, 1600, 1800, 2100, 2700]) { await page.waitForTimeout(ms - t0); t0 = ms;
        const st = await page.evaluate(() => { const G = __rr.G, R = __rr; const s = G.enemies.filter(e => e.type === 'invader'); return (R.WGL && R.WGL.on ? 'webgl ' : 'canvas ') + G.warps.length + 'w/' + s.length + 'p' + (s[0] ? ' hk' + (s[0].hk || 0).toFixed(2) + ' hxk' + (s[0].hxk || 0).toFixed(2) : ''); });
        const j = await page.screenshot({ type: 'jpeg', quality: 70, clip: { x: 0, y: 160, width: 260, height: 200 } });
        if (process.env.PHONE_LOG_SHOTS) console.log(`SHOTZ ${d.id}/04x-${mode}-${String(ms).padStart(4, '0')} ${st.replace(/ /g, '_')} ${j.toString('base64')}`); } }
    await page.evaluate(() => __rr.toonSet(true));
    await page.evaluate(() => __rr.vecSet(true, false));
    // build 274 (Keith, Dec 24 2026: "Make each unique ... the round skins can be more than just colors. Think fun shapes that still pass as rounds."):
    // each pair below is a turret skin and a round skin, staged with rounds in flight among a few mobs, so the shapes can be judged next to what they hit
    const skinField = (tid, rid) => page.evaluate(([tid, rid]) => { const R = __rr, G = R.G, k = R.skinP(); k.t = tid; k.r = rid; G.cm = null; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove();
      G.state = 'playing'; G.enemies.length = 0; G.bullets.length = 0; G.parts.length = 0; if (G.splash) G.splash.length = 0; G.bonus = null; G.floats.length = 0;
      for (const [x, y] of [[140, 210], [330, 170], [470, 240]]) { const e = R.spawn('rock', x, y, { cr: 0 }); e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e6; }
      const tx = R.T.x, ty = 560; for (let i = 0; i < 9; i++) { const a = -1.5708 + (i - 4) * 0.16, d = 90 + (i % 3) * 120; G.bullets.push({ x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, dmg: 1, pierce: 0, hits: [], sp: 0 }); }
      const a2 = document.getElementById('achToast'); if (a2) a2.style.display = 'none'; return R.VEC.on && !!R.SKV[tid] && !!R.RV[rid]; }, [tid, rid]);
    let skOk = true; const skE0 = errors.length;
    for (const [tid, rid] of [['solar', 'prism'], ['reaper', 'star'], ['volt', 'plasma'], ['glacier', 'comet'], ['ember', 'crimson'], ['phantom', 'violet'], ['bastion', 'toxic'], ['dracula', 'bat'], ['frank', 'galv'], ['mummy', 'scarab'], ['s1nova', 'w2coal'], ['w2snowman', 'w2snow']]) {
      skOk = (await skinField(tid, rid)) && skOk; await page.waitForTimeout(160); await shot(page, '04t-skins-' + tid + '-' + rid); }
    await page.evaluate(() => { const k = __rr.skinP(); k.t = 'std'; k.r = 'std'; __rr.G.bullets.length = 0; });
    chk('every vector turret skin and round shape draws in battle', skOk && errors.length === skE0, 'drawn ' + skOk + (errors.length > skE0 ? ', ' + errors.slice(skE0).join(' | ') : ''));
    chk('retro arcade field draws with Vector art on and off (formation, rock break, bonus courier)', rOn && rOk, 'retro ' + rOn + ', field ' + rOk);
    { const r = await enemyCardsFit(page); const [n, bad] = r.split('|'); chk('every new-enemy card fits its art inside the frame (' + n + ' mobs)', !bad, bad);
      await showEnemyCard(page, 'chunk'); await page.waitForTimeout(400); await shot(page, '04t-new-enemy-splitter'); await closeEnemyCard(page); }
    // build 379 (Keith, Dec 29 2026: "The first time the bonus ship shows up it needs a teacher card to explain what it is")
    { await page.evaluate(() => { const R = __rr, G = R.G; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.teachQ = [{ kind: 'bonus' }]; R.openTeach(); });
      await page.waitForTimeout(400); await shot(page, '04u-bonus-ship-card');
      const bt = await page.evaluate(() => { const o = document.getElementById('teachov'); const c = o && o.querySelector('.tcard'); const r = c && c.getBoundingClientRect(); return { ok: !!c && /BONUS SHIP/.test(c.textContent) && /free card/.test(c.textContent), fit: !!r && r.top >= 0 && r.bottom <= innerHeight }; });
      chk('bonus ship card explains it and fits the screen', bt.ok && bt.fit, JSON.stringify(bt)); await closeEnemyCard(page); }
    // build 300 (Keith, Dec 25 2026): a shield drone moving a mob shows a tractor beam pulling it, in both looks
    const tbStage = () => page.evaluate(() => { const R = __rr, G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.enemies.length = 0; G.bonus = null; G.parts.length = 0;
      const d = R.spawn('shield', 300, 230, {}, true); d.vy = 3; d.vx = 0; const b = R.spawn('brute', 268, 184, { vx: 0, lead: d, ax: -32, ay: -46 }, true); const c = R.spawn('chunk', 332, 184, { vx: 0, lead: d, ax: 32, ay: -46 }, true);
      return R.tractorPairs().length; });
    await page.evaluate(() => __rr.vecSet(true, false)); const tb1 = await tbStage(); await page.waitForTimeout(300); await shot(page, '04u-tractor-beam-vector');
    await page.evaluate(() => __rr.vecSet(false, false)); const tb2 = await tbStage(); await page.waitForTimeout(300); await shot(page, '04v-tractor-beam-classic');
    await page.evaluate(() => __rr.vecSet(true, false));
    chk('shield drone shows a tractor beam to each mob it moves, vector and classic look', tb1 === 2 && tb2 === 2, tb1 + ' and ' + tb2 + ' beams');
    // build 305 (Keith, Dec 25 2026: "Make the artwork for mobs that have ignite or burn, more pronounced so you can see it"): burning mobs wear flames, in both looks
    const brStage = () => page.evaluate(() => { const R = __rr, G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.enemies.length = 0; G.bonus = null; G.parts.length = 0; G.floats.length = 0;
      const set = [['rock', 110, 200, 1], ['dart', 230, 230, 1], ['chunk', 360, 200, 1], ['phantom', 480, 230, 1], ['swarm', 170, 330, 1], ['rock', 400, 340, 0]];
      for (const [ty, x, y, b] of set) { const e = R.spawn(ty, x, y, { cr: 0 }, true); e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e6; if (b) e.ign = { dps: 0.001, until: G.time + 999, acc: 0 }; }
      return G.enemies.filter(R.ignBurning).length; });
    const brE0 = errors.length;
    await page.evaluate(() => __rr.vecSet(true, false)); const br1 = await brStage(); await page.waitForTimeout(300); await shot(page, '04w-burning-vector');
    await page.evaluate(() => __rr.vecSet(false, false)); const br2 = await brStage(); await page.waitForTimeout(300); await shot(page, '04x-burning-classic');
    await page.evaluate(() => { __rr.vecSet(true, false); __rr.G.enemies.length = 0; });
    chk('burning mobs draw flames in both looks (5 burning, 1 not)', br1 === 5 && br2 === 5 && errors.length === brE0, br1 + ' and ' + br2 + ' burning' + (errors.length > brE0 ? ', ' + errors.slice(brE0).join(' | ') : ''));
    // build 395 (Keith, Dec 30 2026: "The burn graphics on larger targets looks wonky. Need to make it more realistic without changing the feel"): big mobs, before and after
    const bgStage = (old) => page.evaluate((old) => { const R = __rr, G = R.G; R.BURN_LOOK.old = old ? 1 : 0; G.state = 'playing'; G.enemies.length = 0; G.bonus = null; G.parts.length = 0; G.floats.length = 0; G.eshots = [];
      const set = [['boss', 270, 190, { cr: 0, r: 56 }], ['brute', 110, 400, { cr: 0 }], ['drop', 300, 420, { cr: 0 }], ['chunk', 450, 400, { cr: 0 }], ['rock', 200, 540, { cr: 0 }], ['dart', 380, 560, { cr: 0 }]];
      for (const [ty, x, y, o] of set) { const e = R.spawn(ty, x, y, o, true); e.vx = 0; e.vy = 0; e.hp = e.maxhp = 1e6; e.ign = { dps: 0.001, until: G.time + 999, acc: 0 }; }
      G.teachQ = []; const ov = document.getElementById('teachov'); if (ov) ov.remove(); return G.enemies.filter(R.ignBurning).length; }, old);
    const bgE0 = errors.length;
    const bg1 = await bgStage(true); await page.waitForTimeout(300); await page.evaluate(() => { for (const e of __rr.G.enemies) { e.vx = 0; e.vy = 0; } }); await shot(page, '395-burn-big-before');
    const bg2 = await bgStage(false); await page.waitForTimeout(300); await shot(page, '395-burn-big-after');
    await page.evaluate(() => __rr.vecSet(false, false)); const bg3 = await bgStage(false); await page.waitForTimeout(300); await shot(page, '395-burn-big-after-classic');
    await page.evaluate(() => { __rr.vecSet(true, false); __rr.BURN_LOOK.old = 0; });
    { const src = await page.evaluate(() => { const b = __rr.G.enemies.find(e => e.type === 'boss'); return b ? __rr.burnShape(b, b.r).src : 'no boss'; }); console.log('  INFO the boss burn follows its ' + src + ' outline'); }
    chk('big burning mobs draw their flames, before and after, with no script error', bg1 >= 5 && bg2 >= 5 && bg3 >= 5 && errors.length === bgE0, bg1 + '/' + bg2 + '/' + bg3 + ' burning' + (errors.length > bgE0 ? ', ' + errors.slice(bgE0).join(' | ') : ''));
    // build 255 (Keith, Dec 23 2026: "Still covering up the level name"): the intro sits on its own dark panel above shots and beams, with no WAVE line under it
    await page.evaluate(() => { const R = __rr; R.P.seen = R.P.seen || {}; for (const k in R.MOB) R.P.seen[k] = 1; R.startLevel(18, 'belt', false); const G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; });
    const intro = async () => page.evaluate(() => { const b = document.getElementById('banner'), cs = getComputedStyle(b), bg = cs.backgroundColor.match(/[\d.]+/g) || [];
      if (!b.classList.contains('intro')) return 'no intro panel'; if (!(+cs.zIndex >= 6)) return 'intro under the field, z ' + cs.zIndex;
      if (!(bg.length === 4 && +bg[3] >= 0.8)) return 'panel see-through ' + cs.backgroundColor; if (__rr.tagShown()) return 'WAVE line drawn under the intro';
      if (!/Level 18/.test(b.textContent)) return 'level number gone: ' + b.textContent.slice(0, 50); return ''; });
    await page.waitForTimeout(700); const in07 = await intro(); await page.waitForTimeout(1300); const in20 = await intro();
    await shot(page, '04l-level18-intro');
    chk('level 18 intro readable: own panel over shots, no WAVE line under it (0.7 s and 2 s)', !in07 && !in20, in07 || in20);
    await page.evaluate(() => { const G = __rr.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; });   // level 18 meets new mobs; close their tips so the Pause tap below is a clean check
    const pause = page.locator('#pauseBtn');
    if (await pause.isVisible().catch(() => false)) {
      const err = await pause.tap({ timeout: 5000 }).then(() => '', e => e.message.split('\n').find(l => /intercepts|not visible|outside/.test(l)) || 'tap timed out');
      await page.waitForTimeout(400);
      const ps = await page.evaluate(() => __rr.G.state);
      chk('tap on Pause registers', !err && ps === 'paused', (err || 'state ' + ps).trim());
      await shot(page, '05-paused');
    }
  }
  // currency screens: crystals (5 types), crates, upgrades and commander ranks, on a throwaway local save
  const cur = await page.evaluate(() => { try {
    // build 259: three crystals; 'rch' (old Verdant) now reads the merged Olivine, so it is not summed on its own
    const R = __rr, P = R.P, T = ['pow', 'tmp', 'cap', 'frt'], sum = () => T.reduce((a, t) => a + R.cry(t), 0), o = {};
    window.__forceTeach = false; P.tut = Object.assign({}, P.tut, { v2: 1, tour: 1, nav_arsenal: 1, nav_shop: 1, nav_codex: 1, nav_worlds: 1, nav_battle: 1, command: 1 });
    const L = R.cryLegacy({ inv: { 'turret.pow': [3, 1, 0, 1] }, frag: { 'chain.tmp': 8 } }); o.legacy = L.pow === 47 && L.tmp === 2;
    const s0 = sum(), got = R.awardCards(10, 20, 1, false), paid = Object.values(got).reduce((a, b) => a + b, 0); o.drops = paid >= 11 && sum() === s0 + paid;
    R.cryAdd('pow', 600); const u = R.UPS.find(x => x.tab === 'turret' && x.ty === 'pow'), lv0 = P.lv[u.id] || 0, c0 = R.cry('pow'), need = R.upCost(u, lv0);
    o.upgrade = R.buyUp(u.id) && R.cry('pow') === c0 - need && (P.lv[u.id] || 0) === lv0 + 1;
    P.gems = Math.max(P.gems || 0, 200 * R.GEMX); R.UI.pt = 'frt'; const TY = ['pow', 'tmp', 'cap', 'frt'], tot = () => TY.reduce((a, t) => a + R.cry(t), 0), f0 = tot(), g0 = P.gems; R.openPack('m'); o.crate = tot() === f0 + 38 && P.gems === g0 - 150 * R.GEMX;
    const c = R.CMDS.find(x => x.id === 'rook'), r0 = c.tier | 0, pr = R.cmdPrice(c, -1, r0); o.mix = Object.keys(pr).map(t => t + ' ' + pr[t]).join(', ');
    if (!Object.keys(pr).length) {
      // test builds (testing site, local server) make commanders and ranks free since build 116; the store app still charges
      const s1 = sum(); o.mix = 'free (test build)'; o.cmd = R.cmdBuy('rook', r0) && R.cmdP().own.rook === r0 && sum() === s1;
    } else {
      o.short = (R.cmdBuy('rook', r0) || R.cmdP().own.rook !== undefined) ? 'bought without crystals' : '';
      for (const t in pr) R.cryAdd(t, pr[t]); o.cmd = R.cmdBuy('rook', r0) && R.cmdP().own.rook === r0 && !o.short;
    }
    P.prog.belt.best = Math.max(P.prog.belt.best || 0, 6); R.toArmory(); return o; } catch (e) { return { err: e.message }; } });
  chk('crystals: old saves convert, drops, upgrades, crates and commanders pay the right amounts', cur.legacy && cur.drops && cur.upgrade && cur.crate && cur.cmd, cur.err || JSON.stringify(cur));
  const scr = async (name, fn, arg) => { await page.evaluate(fn, arg); await page.waitForTimeout(350);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); chk(name + ': no sideways scrolling', sw); await shot(page, name); };
  if (!cur.err) {
    // build 360 (Keith: "Also let's add a daily login bonus"): the 7-day claim screen fits the phone, and tapping Claim pays day 1
    await scr('06a-daily-bonus', () => { for (const id of ['gainov', 'packov']) { const g = document.getElementById(id); if (g) g.remove(); } delete __rr.P.lgn; __rr.UI.nav = 'battle'; __rr.renderArmory(); __rr.dlyOpen(); });
    const dlyFit = await page.evaluate(() => { const b = document.querySelector('#dlyov .dbox'); if (!b) return 'no claim screen'; const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1) return 'box off screen ' + Math.round(r.top) + '-' + Math.round(r.bottom);
      const n = document.querySelectorAll('#dlyov .dt').length; return n === 7 ? '' : n + ' day tiles'; });
    chk('Daily bonus: the 7-day screen fits on screen', !dlyFit, dlyFit);
    const g0 = await page.evaluate(() => __rr.P.gems || 0); await page.locator('#dlyov [data-dly="claim"]').tap(); await page.waitForTimeout(300); await shot(page, '06a2-daily-bonus-claimed');
    const dlyPaid = await page.evaluate(g => (__rr.P.gems || 0) - g, g0); chk('Daily bonus: tapping Claim pays day 1 (10 gems)', dlyPaid === 10, 'paid ' + dlyPaid);
    await page.locator('#dlyov [data-dly="close"]').tap(); chk('Daily bonus: Continue closes it', await page.evaluate(() => !document.getElementById('dlyov')));
    // build 384 (Keith: quick patrol on 3-star levels): Patrol sits beside Battle without covering it, the flyover then the results fit, no bonus offer
    await scr('06p-patrol-button', () => { const R = __rr, q = R.P.prog[R.P.world]; q.best = Math.max(q.best || 0, 6); q.stars = q.stars || {}; q.stars[3] = 7; R.P.sel = 3; R.UI.elite = false; R.UI.endless = false; R.UI.nav = 'battle'; R.P.en = Math.max(R.P.en | 0, 20); R.renderArmory(); });
    const patFit = await page.evaluate(() => { const p = document.querySelector('#armory [data-act="patrol"]'), g = document.querySelector('#armory .pvgo'); if (!p) return 'no Patrol button'; if (!g) return 'no Battle button';
      const a = p.getBoundingClientRect(), b = g.getBoundingClientRect(); if (a.left < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight) return 'Patrol off screen'; const w = document.querySelector('#armory .pvwrap').getBoundingClientRect(); if (a.top < w.top || a.bottom > w.bottom + 1) return 'Patrol cut off by the preview edge'; if (a.top < b.bottom) return 'Patrol not under Battle'; return (a.top < b.bottom && a.bottom > b.top && a.left < b.right && a.right > b.left) ? 'Patrol overlaps Battle' : ''; });
    chk('Patrol: the button shows beside Battle on a 3-star level and fits', !patFit, patFit);
    if (!patFit) { await page.locator('#armory [data-act="patrol"]').tap(); await page.waitForTimeout(600); await shot(page, '06p2-patrol-flyover'); await page.waitForTimeout(1400); await shot(page, '06p3-patrol-results');
      const pr = await page.evaluate(() => { const b = document.querySelector('#patov .pcard'); if (!b) return 'no results'; const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1) return 'results off screen';
        return /Bonus crystals/i.test(b.textContent) ? 'bonus offer shown' : (b.querySelector('[data-pt="done"]') ? '' : 'no Done'); });
      chk('Patrol: results fit on screen with no bonus offer', !pr, pr); await page.locator('#patov [data-pt="done"]').tap().catch(() => {}); }
    // build 389 (Keith: "Still have level text that explains the mobs instead of the plot. Review all levels and fix."): the line under Battle tells the story, normal and elite, and fits
    for (const el of [false, true]) {
      await scr('06s-level19-story' + (el ? '-elite' : ''), el => { const R = __rr, q = R.P.prog[R.P.world]; for (const id of ['patov', 'gainov', 'packov']) { const g = document.getElementById(id); if (g) g.remove(); }
        q.best = Math.max(q.best || 0, 19); q.eclr = q.eclr || {}; for (let i = 1; i <= 19; i++) q.eclr[i] = 1; R.P.sel = 19; R.UI.elite = el; R.UI.endless = false; R.UI.nav = 'battle'; R.renderArmory(); }, el);
      const st = await page.evaluate(() => { const b = document.querySelector('#armory .brief'); if (!b) return 'no line'; const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) return 'line off screen';
        return b.textContent === __rr.STORY.belt[19] ? '' : 'shows: ' + b.textContent; });
      chk('Level 19' + (el ? ' elite' : '') + ': the line under Battle is its story line and fits', !st, st);
    }
    await scr('06-shop', () => { __rr.UI.nav = 'shop'; __rr.renderArmory(); });
    // build 365 (Keith: VIP like Galaxy Defense's ad removal, then "Both"): the VIP card on Gems, the VIP reward on Daily and a pop-up offer fit the phone
    const inView = sel => page.evaluate(q => { const b = document.querySelector(q); if (!b) return 'missing ' + q; const r = b.getBoundingClientRect(); return (r.left < 0 || r.right > innerWidth + 1 || r.width < 40) ? q + ' off screen ' + Math.round(r.left) + '-' + Math.round(r.right) : ''; }, sel);
    await scr('06c-shop-vip', () => { __rr.P.vip = 0; __rr.P.vipL = 0; __rr.UI.nav = 'shop'; __rr.UI.stab = 'gems'; __rr.renderArmory(); const c = document.querySelector('.vipc'); if (c) c.scrollIntoView({ block: 'center' }); });
    { const v = await inView('.vipc'); chk('VIP card shows on Shop > Gems and fits', !v, v); }
    await scr('06d-shop-vip-reward', () => { __rr.P.vip = Date.now() + 864e5; __rr.P.vipDay = ''; __rr.UI.nav = 'shop'; __rr.UI.stab = 'daily'; __rr.renderArmory(); const c = document.querySelector('.vipc'); if (c) c.scrollIntoView({ block: 'center' }); });
    { const v = await inView('.vipc .vipd'); chk('VIP reward card shows on Shop > Daily with the crystal picks', !v, v); }
    await scr('06e-offer', () => { __rr.P.vip = 0; __rr.UI.nav = 'battle'; __rr.renderArmory(); const o = __rr.ofrEl; o.innerHTML = __rr.ofrHtml(__rr.ofrPick()); o.hidden = false; });
    { const v = await page.evaluate(() => { const b = document.querySelector('#ofrov .ocard'); if (!b) return 'no offer'; const r = b.getBoundingClientRect(); return (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1) ? 'offer off screen' : ''; }); chk('Pop-up offer fits on screen', !v, v); }
    await scr('06f-offer-gems', () => { const o = __rr.ofrEl; __rr.P.prem = __rr.P.prem || {}; const had = __rr.P.prem[__rr.seasonNo()]; __rr.P.prem[__rr.seasonNo()] = 1; o.innerHTML = __rr.ofrHtml(__rr.ofrPick()); if (!had) delete __rr.P.prem[__rr.seasonNo()]; o.hidden = false; });
    { const v = await page.evaluate(() => { const b = document.querySelector('#ofrov .ocard'); if (!b) return 'no offer'; const r = b.getBoundingClientRect(); return (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1) ? 'gem offer off screen' : ''; }); chk('Gem pack offer fits on screen', !v, v); }
    await page.evaluate(() => { __rr.ofrClose(); __rr.UI.stab = ''; __rr.renderArmory(); });
    // build 238: in-run card previews play on the Shop's card list
    await scr('06b-shop-cards', () => { for (const id of ['gainov', 'packov']) { const g = document.getElementById(id); if (g) g.remove(); } __rr.UI.nav = 'shop'; __rr.UI.stab = 'cards'; const t0 = Object.keys(__rr.CU_PRICE).find(k => __rr.CDEMO[k]); __rr.UI.gs = 'c:' + t0; __rr.renderArmory(); const c = document.querySelector('canvas[data-cd]'); if (c) c.scrollIntoView({ block: 'start' }); });
    const cdOk = await page.evaluate(async () => { const c = document.querySelector('canvas[data-cd]'); if (!c) return 'no preview'; await new Promise(r => setTimeout(r, 300)); const d = c.getContext('2d').getImageData(150, 75, 300, 150).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 120) lit++; return lit > 50 ? '' : 'preview looks empty (' + lit + ' lit px)'; });
    chk('Shop card previews draw', !cdOk, cdOk);
    // build 386 (Keith, Dec 30 2026): pictures for review of Shop > Cards (rarity colors, weapon tabs, each weapon card's preview), the Battle screen,
    // the Bestiary and a talent-tree bonus skill priced in Olivine
    for (const k of ['grid', 'grid-laser', 'mburn', 'recho', 'larc', 'cyperm', 'evo:laser', 'evo:cryo', 'evo:rail', 'evo:mortar', 'lprism', 'cyblizz', 'rult', 'mortnap']) {
      await page.evaluate(k => { for (const id of ['gainov', 'packov', 'dlyov']) { const g = document.getElementById(id); if (g) g.remove(); } const R = __rr; R.UI.nav = 'shop'; R.UI.stab = 'cards'; R.UI.ag = R.UI.ag || {};
        R.UI.ag.cu = k === 'grid' ? 'turret' : k === 'grid-laser' ? 'laser' : (k.indexOf('evo:') === 0 ? k.slice(4) : (R.CARDBY[k] || {}).w); R.UI.gs = k.indexOf('grid') === 0 ? '' : 'c:' + k; R.renderArmory();
        const c = document.querySelector('canvas[data-cd]'); if (c) c.scrollIntoView({ block: 'center' }); }, k);
      await page.waitForTimeout(k.indexOf('grid') === 0 ? 250 : 1100); await shot(page, '386-cards-' + k.replace(':', '-'));
    }
    await scr('386-battle', () => { const R = __rr; R.UI.gs = ''; R.UI.nav = 'battle'; R.UI.elite = false; R.UI.endless = false; R.renderArmory(); });
    await scr('386-codex', () => { const R = __rr; R.UI.nav = 'codex'; R.UI.cx = 'mobs'; R.UI.gs = ''; R.renderArmory(); });
    await scr('386-tree-hybrid', () => { const R = __rr; R.UI.nav = 'arsenal'; R.renderArmory(); const b = document.querySelector('.wpn[data-tab="turret"]'); if (b) b.click(); R.UI.uc = ''; R.UI.tn = 'turret_px'; R.renderArmory(); });
    // build 388 (Keith: "Oversized crystal in the upgrade don't need the crystal image"): a talent line's upgrade panel is the explainer, have/need and Upgrade
    await scr('388-upgrade-panel', () => { const R = __rr; R.UI.tn = ''; R.UI.uc = R.TREE.turret.lines[0]; R.renderArmory(); });
    { const v = await page.evaluate(() => { const p = document.querySelector('.tpanel'); if (!p) return 'no upgrade panel'; const big = [...p.querySelectorAll('svg,img,canvas')].find(e => e.getBoundingClientRect().height > 40); return big ? 'a picture ' + Math.round(big.getBoundingClientRect().height) + ' px tall' : ''; }); chk('Upgrade panel has no oversized picture', !v, v); }
    // build 392 (Keith: "Just what the upgrade does. And make the flyover as small as possible while maintaining readability")
    await scr('392-upgrade-panel', () => {});
    { const v = await page.evaluate(() => { const p = document.querySelector('.tpanel'); if (!p) return 'no upgrade panel'; const r = p.getBoundingClientRect(), t = p.textContent, b = p.querySelector('.ubuy').getBoundingClientRect(), fs = parseFloat(getComputedStyle(p.querySelector('.uv')).fontSize);
      const bad = []; if (/notch|more level|ultimate/i.test(t)) bad.push('notch text'); if (r.height > 150) bad.push(Math.round(r.height) + ' px tall'); if (b.height < 36) bad.push('button ' + Math.round(b.height) + ' px'); if (fs < 13) bad.push('text ' + fs + ' px'); return bad.join('; '); });
      chk('Upgrade popup is small, readable and has no notch text', !v, v); }
    await page.evaluate(() => { __rr.UI.tn = ''; __rr.UI.nav = 'shop'; __rr.UI.stab = ''; __rr.renderArmory(); });
    // build 239: season pass boosts wait in the Shop with a Turn on button; an active one counts down in real time
    await scr('06c-shop-boosts', () => { const P = __rr.P; P.binv = { dmg25: 1, vmech4: 2 }; P.bact = { dmg15: Date.now() + 47 * 60000 }; P.rev = 2; P.cu = Object.assign(P.cu || {}, { elance: 1 }); __rr.UI.nav = 'shop'; __rr.UI.stab = 'boosts'; __rr.renderArmory(); const c = [...document.querySelectorAll('.card .cn')].find(x => /Boosts and rewards/.test(x.textContent)); if (c) c.closest('.card').scrollIntoView({ block: 'start' }); });
    const bOk = await page.evaluate(() => { const b = document.querySelector('[data-boost="dmg25"]'); if (!b) return 'no Turn on button'; b.click(); const a = __rr.P.bact.dmg25 - Date.now(); const ok = a > 1.9 * 3600e3 && a <= 2 * 3600e3 && !(__rr.P.binv.dmg25 > 0); __rr.P.binv = {}; __rr.P.bact = {}; __rr.P.rev = 0; __rr.renderArmory(); return ok ? '' : 'boost did not start'; });
    chk('Season boosts turn on with a real-time timer', !bOk, bOk);
    // build 241: the Shop has a tab per category, and the season pass is a sideways track with a picture for every reward
    await scr('06d-shop-season', () => { const s = __rr.ssCur(); s.pts = 1250; s.cf = 0b1111111; s.cp = 0; __rr.UI.nav = 'shop'; __rr.UI.stab = 'season'; __rr.UI.spx = null; for (const id of ['gainov', 'packov']) { const g = document.getElementById(id); if (g) g.remove(); } __rr.renderArmory(); const t = document.querySelector('.stabs'); if (t) t.scrollIntoView({ block: 'start' }); });
    const spOk = await page.evaluate(() => { const t = document.getElementById('sptrack'); if (!t) return 'no track'; const cols = t.querySelectorAll('.spcol').length, art = t.querySelectorAll('.sprw svg.ra').length; if (cols !== 30) return 'cols ' + cols; if (art < 60) return 'art ' + art; if (!(t.scrollWidth > t.clientWidth + 100)) return 'does not scroll sideways'; if (!(t.scrollLeft > 0)) return 'not scrolled to the current tier'; return ''; });
    chk('Season pass is a sideways track with reward art', !spOk, spOk);
    const tabOk = await page.evaluate(() => { const n = document.querySelectorAll('.stabs .stab').length; const b = document.querySelector('[data-stab="crates"]'); if (!b) return 'no tabs'; b.click(); return n >= 6 && document.querySelector('[data-pack]') && !document.getElementById('sptrack') ? '' : 'tab switch failed'; });
    chk('Shop tabs switch sections', !tabOk, tabOk);
    // build 267 (Keith: "The crystals purchase is off the screen and needs scrolled to"): every tab and every crate is on screen with no scrolling
    await scr('06e-shop-crystals', () => { for (const id of ['gainov', 'packov']) { const g = document.getElementById(id); if (g) g.remove(); } const P = __rr.P; P.gems = Math.max(P.gems || 0, 200); __rr.UI.nav = 'shop'; __rr.UI.stab = 'crates'; __rr.renderArmory(); document.getElementById('content').scrollTop = 0; });
    const crOk = await page.evaluate(() => { const vw = innerWidth, nav = document.querySelector('#armory .nav'), bottom = nav ? nav.getBoundingClientRect().top : innerHeight;
      for (const t of document.querySelectorAll('.stabs .stab')) { const r = t.getBoundingClientRect(); if (r.left < -1 || r.right > vw + 1) return 'tab off screen: ' + t.dataset.stab; }
      const st = document.querySelector('.stabs'); if (st.scrollWidth > st.clientWidth + 1) return 'tabs scroll sideways';
      for (const c of document.querySelectorAll('[data-pack]')) { const r = c.getBoundingClientRect(); if (r.left < -1 || r.right > vw + 1 || r.bottom > bottom + 1 || r.top < 0) return 'crate off screen: ' + c.dataset.pack + ' bottom ' + Math.round(r.bottom) + ' nav ' + Math.round(bottom); }
      const c = document.getElementById('content'); c.scrollTop = 400; const h = document.querySelector('.shead').getBoundingClientRect(), top = c.getBoundingClientRect().top; c.scrollTop = 0;
      return Math.abs(h.top - top) < 2 ? '' : 'tabs not pinned'; });
    chk('Shop: all tabs and crystal crates on screen without scrolling', !crOk, crOk);
    // build 268 (Keith: "the crystal visual in the shop and season pass suck ... make it feel modern retro"): vector crystal and crate art on the season track
    await scr('06f-season-crates', () => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'season'; __rr.UI.spx = null; __rr.renderArmory(); const t = document.getElementById('sptrack'), c = t && [...t.querySelectorAll('.sprw')].find(b => /crate/i.test(b.getAttribute('aria-label') || '')); if (c) { t.scrollLeft = Math.max(0, c.closest('.spcol').offsetLeft - t.offsetLeft - 8); } const st = document.querySelector('.stabs'); if (st) st.scrollIntoView({ block: 'start' }); });
    const artOk = await page.evaluate(() => { const t = document.getElementById('sptrack'); const n = t ? t.querySelectorAll('svg.ra polygon').length : 0; const cr = document.querySelectorAll('.crart svg.cart').length; return n > 100 ? '' : 'season art polygons ' + n + ', crate art ' + cr; });
    chk('Crystal and crate art draws on the season track', !artOk, artOk);
    // build 269 (Keith: "be able to revert the vector if I don't like it", "Update all menu items to have the same vector style artwork feel"): menus in the vector skin,
    // and the Settings switch brings the old art back
    await scr('06h-codex', () => { __rr.UI.nav = 'codex'; __rr.renderArmory(); });
    const vOff = await page.evaluate(() => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'crates'; __rr.renderArmory(); return document.body.classList.contains('vec'); });
    await scr('06j-vector-off', () => { const g = document.getElementById('gearBtn'); g.click(); if (!document.querySelector('[data-vec]')) g.click(); document.querySelector('[data-vec]').click(); const o = document.getElementById('orbScrim'); if (o) o.dispatchEvent(new PointerEvent('pointerdown')); __rr.UI.nav = 'shop'; __rr.UI.stab = 'crates'; __rr.renderArmory(); });
    const vBack = await page.evaluate(() => { const off = !document.body.classList.contains('vec') && !document.querySelector('.crart svg.cart:not(.tka)');   /* build 367: the cartoon crate art (.tka) shows in either vector setting */ const g = document.getElementById('gearBtn'); g.click(); if (!document.querySelector('[data-vec]')) g.click(); document.querySelector('[data-vec]').click(); const o = document.getElementById('orbScrim'); if (o) o.dispatchEvent(new PointerEvent('pointerdown')); __rr.renderArmory(); return off && document.body.classList.contains('vec') && !!document.querySelector('.crart svg.cart'); });
    chk('Vector art switch turns the old art on and back off', vOff && vBack, 'on at start ' + vOff + ', off then on ' + vBack);
    await scr('07-arsenal', () => { __rr.UI.nav = 'arsenal'; __rr.UI.uc = __rr.UPS.find(x => x.tab === 'turret' && x.ty === 'pow').id; __rr.renderArmory(); const b = document.querySelector('.wpn[data-tab="turret"]'); if (b) b.click(); const u = document.querySelector('.uh[data-uc]'); if (u && u.getAttribute('aria-expanded') !== 'true') u.click(); });
    // menu ad: pinned above the top bar, outside the scrolling content, so scrolling the menu never moves it (Keith, Dec 9 2026)
    const ad = await page.evaluate(() => { const a = document.getElementById('adban'), arm = document.getElementById('armory'), c = document.getElementById('content'), tb = arm && arm.querySelector('.topbar');
      if (__rr.passActive()) return { skip: 'season pass holder, no ad' }; if (!a) return { err: 'no ad slot on Arsenal' };
      const t0 = a.getBoundingClientRect().top; c.scrollTop = c.scrollHeight; const t1 = a.getBoundingClientRect().top; c.scrollTop = 0;
      return { first: a === arm.firstElementChild, outside: !a.closest('.content'), still: Math.abs(t1 - t0) < 1, above: a.getBoundingClientRect().bottom <= tb.getBoundingClientRect().top + 1, onScreen: t0 >= 0 }; });
    chk('menu ad sits at the very top and stays put when the menu scrolls', !!ad.skip || (ad.first && ad.outside && ad.still && ad.above && ad.onScreen), ad.skip || ad.err || JSON.stringify(ad));
    // build 376 (Keith: "Remove the world indicator from the arsenal screen", "remove the load out bar from the arsenal we have aloadout screen", "Remove the record tab")
    const ars376 = await page.evaluate(() => { __rr.UI.nav = 'arsenal'; __rr.renderArmory(); const a = { chip: !!document.querySelector('.topbar .wchip'), slots: document.querySelectorAll('#armory .lslot').length };
      __rr.UI.nav = 'codex'; __rr.renderArmory(); a.record = !!document.querySelector('[data-cx="record"]'); __rr.UI.nav = 'battle'; __rr.renderArmory(); a.chipBattle = !!document.querySelector('.topbar .wchip'); __rr.UI.nav = 'arsenal'; __rr.renderArmory(); return a; });
    chk('No menu has a world label (build 383); Arsenal has no loadout bar; Codex has no Record tab', !ars376.chip && !ars376.slots && !ars376.record && !ars376.chipBattle, JSON.stringify(ars376));
    // build 390 (Keith: "Achievements should not be shown during a match show them in post match screen"): an award won in a match shows no pop-up,
    // and the win screen lists it and fits the phone
    await scr('17-results-award', () => { const R = __rr; R.startLevel(3, 'belt', false); R.G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); R.G.state = 'playing';
      const st = R.P.st; delete st.ach['lv10@belt']; if (st.acc) delete st.acc['lv10@belt']; R.P.prog.belt.best = Math.max(R.P.prog.belt.best || 0, 10); R.achCheck(true); window.__popMid = !!(document.getElementById('achToast') || {}).classList?.contains('on'); R.win(); });
    const res389 = await page.evaluate(() => { const b = document.querySelector('#overlay .achres'); if (!b) return 'no award list on the results'; if (window.__popMid) return 'pop-up during the match';
      const r = b.getBoundingClientRect(); return r.bottom > innerHeight + 1 ? 'award list below the screen' : ''; });
    chk('build 390: no award pop-up in a match; the win screen lists it and fits', !res389, res389);
    await page.evaluate(() => __rr.toArmory());
    // build 393 (Keith: "Lv 20 boss needs to drop rocks from top of screen if players are to have a chance to break them up. Also, breaking them up should count
    // towards the boss encounter health"): the Rock Hauler drops its massive rock from the top of this phone's screen, and the boss bar drains as the rock breaks
    await scr('18-hauler-rock-top', () => { const R = __rr; R.P.seen = R.P.seen || {}; for (const k in R.MOB) R.P.seen[k] = 1; R.startLevel(20, 'belt', false); const G = R.G; G.teachQ = [];
      const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; G.enemies.length = 0; R.startWave(G.NW); for (const ev of G.events) ev.fn(); G.events = []; G.nextT = 1e9; G.hp = G.maxHp;
      const b = G.boss; let i = 0; while (b && !(b.hq >= 1) && i < 30 * 30) { if (G.state !== 'playing') { G.teachQ = []; G.state = 'playing'; } R.update(1 / 30); i++; }
      const gi = G.enemies.find(e => !e.dead && e.gr === 3 && e.hr === 1); window.__h392 = !b ? 'no boss' : b.bk !== 'haul' ? 'boss is ' + b.bk : !gi ? 'no rock dropped' : '';
      if (gi) { window.__h392top = { top: Math.round(gi.y - gi.r), screenTop: -R.TOPX, f0: R.bossBarF(b) }; R.killEnemy(gi, true); for (const p of G.enemies.filter(e => !e.dead && e.hr === 1 && e.gr === 2).slice(0, 1)) R.killEnemy(p, true);
        window.__h392top.f1 = R.bossBarF(b); for (let k = 0; k < 6; k++) R.update(1 / 30); } G.speed = 1; });
    const h392 = await page.evaluate(() => { if (window.__h392) return window.__h392; const h = window.__h392top; if (!(h.top < h.screenTop + 110)) return 'rock top ' + h.top + ' vs screen top ' + h.screenTop;
      if (!(h.f1 < h.f0)) return 'bar did not drop as the rock broke: ' + h.f0 + ' -> ' + h.f1; return ''; });
    chk('build 393: the Hauler drops its rock from the top of the screen and breaking it drains the boss bar', !h392, h392 || JSON.stringify(await page.evaluate(() => window.__h392top)));
    await page.evaluate(() => __rr.toArmory());
    // build 270 (Keith: "Move account controls to the settings button"): Reset progress and the account live in Settings; the Arsenal keeps only the test Demo ad
    chk('test build: Arsenal shows no account, reset or demo controls (they live in Settings)', await page.evaluate(() => !document.querySelector('#content [data-act="reset"], #content [data-acct], #content .foot [data-act="ad"]')));
    await scr('13-settings', () => { const g = document.getElementById('gearBtn'); g.click(); if (!document.getElementById('orb')) g.click(); });
    // build 275 (Keith, Dec 24 2026: "The settings opens up too big and the phones bottom controls interfere with its function. Make sure it's centered and fits the screen"):
    // Settings is centred and every control sits inside the safe area, with nothing to scroll, in the browser and with the Android app's bar reserve (html.apk)
    const orbFit = () => page.evaluate(() => { const o = document.getElementById('orb'); if (!o) return { err: 'Settings did not open' };
      const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:env(safe-area-inset-top,0px);bottom:max(env(safe-area-inset-bottom,0px),var(--sbf));left:0;width:1px;pointer-events:none'; document.body.appendChild(pr);
      const sr = pr.getBoundingClientRect(); pr.remove(); const vh = window.visualViewport ? visualViewport.height : innerHeight, top = sr.top, bot = sr.bottom, r = o.getBoundingClientRect();
      const bad = []; for (const el of o.querySelectorAll('button,input,a')) { const b = el.getBoundingClientRect(); if (b.top < top || b.bottom > bot || b.left < 0 || b.right > innerWidth) bad.push((el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 20) + ' ' + Math.round(b.top) + '-' + Math.round(b.bottom));
        else { const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (!hit || !el.contains(hit) && hit !== el) bad.push((el.textContent || el.tagName).trim().slice(0, 20) + ' covered'); } }
      return { bad: bad, scroll: o.scrollHeight - o.clientHeight, dx: Math.round(Math.abs((r.left + r.right) / 2 - innerWidth / 2)), dy: Math.round(Math.abs((r.top + r.bottom) / 2 - (top + bot) / 2)), h: Math.round(r.height), area: Math.round(bot - top), vh: Math.round(vh) }; });
    const of1 = await orbFit();
    chk('Settings is centred and every button sits inside the safe area (no scrolling)', !of1.err && !of1.bad.length && of1.scroll <= 1 && of1.dx <= 2 && of1.dy <= 2, JSON.stringify(of1));
    await page.evaluate(() => document.documentElement.classList.add('apk')); await page.waitForTimeout(150); await shot(page, '13b-settings-app-bars');
    const of2 = await orbFit(); await page.evaluate(() => { if (!/NeonAPK\//.test(navigator.userAgent)) document.documentElement.classList.remove('apk'); });
    chk('Settings fits above the Android app\'s navigation buttons too', !of2.err && !of2.bad.length && of2.scroll <= 1 && of2.dx <= 2, JSON.stringify(of2));
    chk('Settings holds Reset progress, the Demo ad and the account section', await page.evaluate(() => { const o = document.getElementById('orb'); const ok = !!o && !!o.querySelector('[data-act="reset"]') && !!o.querySelector('[data-act="ad"]') && [...o.querySelectorAll('.osec')].some(e => e.textContent === 'Account'); const sc = document.getElementById('orbScrim'); if (sc) sc.dispatchEvent(new PointerEvent('pointerdown')); return ok; }));
    // build 271 (Keith: "Redesign arsenal so it fits on screen without a scroll", "Do your best so that all menu screens fit without scroll"): every menu screen and tab
    const MENUS = [['battle', {}], ['arsenal-turret', { nav: 'arsenal', tab: 'turret' }], ['arsenal-laser', { nav: 'arsenal', tab: 'laser' }], ['arsenal-cryo', { nav: 'arsenal', tab: 'cryo' }], ['arsenal-rail', { nav: 'arsenal', tab: 'rail' }], ['arsenal-mortar', { nav: 'arsenal', tab: 'mortar' }],
      ['codex-mobs', { nav: 'codex', cx: 'mobs' }], ['codex-awards', { nav: 'codex', cx: 'awards' }],
      ['shop-daily', { nav: 'shop', stab: 'daily' }], ['shop-crystals', { nav: 'shop', stab: 'crates' }], ['shop-pass', { nav: 'shop', stab: 'season' }], ['shop-cards', { nav: 'shop', stab: 'cards' }], ['shop-boosts', { nav: 'shop', stab: 'boosts' }], ['shop-skins', { nav: 'shop', stab: 'skins' }], ['shop-gems', { nav: 'shop', stab: 'gems' }]];
    for (const [label, o] of MENUS) {
      await page.evaluate((o) => { for (const id of ['gainov', 'packov', 'orb', 'orbScrim', 'teachov']) { const g = document.getElementById(id); if (g) g.remove(); } const U = __rr.UI; U.nav = o.nav || 'battle'; if (o.cx) U.cx = o.cx; if (o.stab) U.stab = o.stab; U.uc = ''; U.tn = ''; U.gs = ''; __rr.renderArmory();
        if (o.tab) { const b = document.querySelector('.wpn[data-tab="' + o.tab + '"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); } const c = document.getElementById('content'); if (c) c.scrollTop = 0; }, o);
      await page.waitForTimeout(300);
      const over = await page.evaluate(() => { const c = document.getElementById('content'); return c ? Math.max(0, c.scrollHeight - c.clientHeight) : -1; });
      await shot(page, 'fit-' + label);
      chk('menu fits without scrolling: ' + label, over <= 1, over + ' px past the screen');
    }
    // build 278: the aiming trainer, frame by frame, for a phone (drag, then tap) and for a mouse (click). The turret slides; it never turns.
    for (const [mode, touch, times] of [['phone', true, [0.6, 1.6, 3.0, 4.6, 5.9, 7.2]], ['web', false, [0.5, 1.2, 1.9, 2.5, 3.2, 3.9]]]) {
      await page.evaluate(([touch, times]) => { const R = __rr; R.AIM.touch = touch; const o = document.createElement('div'); o.id = 'aimstrip';
        o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px';
        for (const t of times) { const c = document.createElement('canvas'); c.width = 600; c.height = 300; c.style.cssText = 'width:240px;height:120px;border:1px solid #234'; const g = c.getContext('2d'); g.scale(2, 2); R.DEMO.steer(g, t); o.appendChild(c); }
        document.body.appendChild(o); }, [touch, times]);
      await page.waitForTimeout(200); await shot(page, '03c-aim-trainer-' + mode);
      await page.evaluate(() => { document.getElementById('aimstrip').remove(); __rr.AIM.touch = null; });
    }
    await scr('fit-sheet-mob', () => { __rr.UI.nav = 'codex'; __rr.UI.cx = 'mobs'; __rr.UI.gs = 'm:rock'; __rr.renderArmory(); });
    await scr('fit-sheet-skin', () => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'skins'; __rr.UI.gs = 's:t:ember'; __rr.renderArmory(); });
    await scr('fit-sheet-round', () => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'skins'; __rr.UI.gs = 's:r:prism'; __rr.renderArmory(); });
    for (const k of ['t:dracula', 't:frank', 't:mummy', 'r:bat']) await scr('fit-sheet-' + k.replace(':', '-'), "__rr.UI.nav = 'shop'; __rr.UI.stab = 'skins'; __rr.UI.gs = 's:" + k + "'; __rr.renderArmory();");
    await scr('fit-sheet-coal', () => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'skins'; __rr.UI.gs = 's:r:w2coal'; __rr.renderArmory(); });   // build 308: Krampus removed (Keith), its Coal round stays   // build 284: winter shop skin, with its season line
    await page.evaluate(() => { __rr.UI.gs = ''; __rr.UI.s2 = 0; });   // build 358: both slots open from the start, so the locked slot's sheet is gone
    // build 288: the loadout screen before a level, with the locked second slot as a plus, then its level 15 / price sheet; Start and every button on screen
    const preFit = () => page.evaluate(() => { const p = document.getElementById('pre'); if (!p || p.hidden) return { err: 'loadout screen not shown' }; const bad = [];
      for (const b of p.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) bad.push((b.textContent || b.dataset.p).trim().slice(0, 16)); } return { bad }; });
    await scr('fit-pre-level', () => { const R = __rr; R.P.slot2 = 0; R.P.wown = Object.assign({}, R.P.wown, { mortar: 1, laser: 1 }); R.P.en = Math.max(R.P.en | 0, 20); R.UI.nav = 'battle'; R.renderArmory(); R.preOpen(5, false); });
    const pf1 = await preFit(); chk('loadout screen before a level fits the screen', !pf1.err && !pf1.bad.length, JSON.stringify(pf1));
    await scr('fit-pre-level-two', () => { const R = __rr; for (const x of R.loadout().slice()) R.toggleEquip(x); R.preRender(); for (const w of ['mortar', 'laser']) { const b = document.querySelector('#pre [data-p="eq"][data-w="' + w + '"]'); if (b && !b.classList.contains('on')) b.click(); } });   // build 358: both slots filled
    const pf2 = await preFit(), nLo = await page.evaluate(() => __rr.loadout().length); chk('loadout screen with both slots filled fits the screen', !pf2.err && !pf2.bad.length && nLo === 2, JSON.stringify(pf2) + ' slots used ' + nLo);
    await page.evaluate(() => __rr.preClose());
    // build 302 (Keith: "replace the icons for the weapons in the menu with actual artwork"): Arsenal tabs, Battle loadout chips and the loadout screen
    // show each weapon as the battle draws it, in both looks; every art canvas has drawn pixels
    const wartChk = (where) => page.evaluate((where) => { const cs = [...document.querySelectorAll(where + ' canvas.wart')]; let blank = [];
      for (const c of cs) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) on++; if (on < 30) blank.push(c.dataset.wart); }
      return { n: cs.length, blank, icons: document.querySelectorAll(where + ' .wpn[data-tab] svg.ic').length }; }, where);
    const vecWas = await page.evaluate(() => __rr.VEC.on);
    for (const look of ['vector', 'classic']) {
      await page.evaluate((on) => __rr.vecSet(on, false), look === 'vector');
      await page.evaluate(() => { const R = __rr; R.P.wown = Object.assign({}, R.P.wown, { mortar: 1, laser: 1 }); }); await page.evaluate(() => __rr.preClose());
      await scr('wart-pre-' + look, () => { const R = __rr; if (!R.loadout().includes('mortar')) R.toggleEquip('mortar'); R.UI.nav = 'battle'; R.renderArmory(); R.preOpen(5, false); }); await page.waitForTimeout(300);
      const w1 = await wartChk('#pre'); chk('loadout screen shows weapon artwork (' + look + ')', w1.n >= 3 && !w1.blank.length, JSON.stringify(w1));
      await page.evaluate(() => __rr.preClose());
      await scr('wart-arsenal-' + look, () => { __rr.UI.nav = 'arsenal'; __rr.UI.uc = ''; __rr.renderArmory(); const b = document.querySelector('.wpn[data-tab="mortar"]'); if (b) b.click(); }); await page.waitForTimeout(300);
      const w2 = await wartChk('#content'); chk('Arsenal tabs show weapon artwork, no old icons (' + look + ')', w2.n >= 3 && !w2.blank.length && !w2.icons, JSON.stringify(w2));
    }
    await page.evaluate(() => { const R = __rr; if (R.loadout().includes('mortar')) R.toggleEquip('mortar'); }); await page.evaluate((on) => __rr.vecSet(on, false), vecWas);
    // build 293: the boost wheel flies over the Battle screen; every button and the odds list on screen
    // build 294: crates you can afford lit, the rest dimmed with their price and what's missing; a crate opens a crystal type pick
    await scr('fit-crates-mixed', () => { const R = __rr; R.P.gems = 160 * R.GEMX; R.P.pk = { s: 0, m: 0, l: 0, f: 1 }; R.UI.gs = ''; R.UI.nav = 'shop'; R.UI.stab = 'crates'; R.renderArmory(); });
    await scr('fit-crates-type', () => { const b = document.querySelector('[data-pack="m"]'); if (b) b.click(); });
    chk('crate tap opens the crystal type pick', await page.evaluate(() => document.querySelectorAll('.gsheet [data-pkt]').length === 3));
    await page.evaluate(() => { __rr.UI.gs = ''; __rr.renderArmory(); });
    await scr('fit-wheel', () => { const R = __rr; R.P.wb = ''; R.P.spins = 2; R.UI.nav = 'battle'; R.renderArmory(); const b = document.querySelector('[data-act="wheel"]'); if (b) b.click(); });
    const wf = await page.evaluate(() => { const o = document.getElementById('wheelov'); if (!o || o.hidden) return { err: 'wheel not shown' }; const bad = [];
      for (const el of o.querySelectorAll('button, .wodds div')) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) bad.push((el.textContent || '').trim().slice(0, 16)); }
      const c = o.querySelector('.wcard'); return { bad, scroll: c ? c.scrollHeight - c.clientHeight : -1 }; });
    chk('boost wheel fits the screen with its odds', !wf.err && !wf.bad.length && wf.scroll <= 1, JSON.stringify(wf));
    await page.evaluate(() => { __rr.P.wb = ''; __rr.wheelSpin(10); }); await page.waitForTimeout(3400); await shot(page, 'fit-wheel-result');
    await page.evaluate(() => { __rr.wheelClose(); __rr.P.wb = ''; __rr.P.spins = 0; });
    await scr('fit-sheet-nova', () => { __rr.UI.nav = 'shop'; __rr.UI.stab = 'skins'; __rr.UI.gs = 's:t:s1nova'; __rr.renderArmory(); });
    await page.evaluate(() => { __rr.UI.gs = ''; __rr.renderArmory(); });
    await scr('08-command', () => { const b = document.querySelector('.wpn[data-tab="command"]'); if (b) b.click(); });
    await scr('09-commander', () => { Object.assign(__rr.UI, { cmm: 'vex', cmw: 'cmd', cmv: 'info' }); __rr.renderArmory(); });
    await scr('10-reward', () => { Object.assign(__rr.UI, { cmm: '' }); __rr.showGain('Supply crate', { pow: 12, tmp: 8, rch: 7, cap: 6, frt: 5 }); });
    // loss screen: a lost run shows how far its crystals carried the player toward the next upgrade (build 187), plus waves cleared against the player's best (build 188) and the one-time halfway bonus (build 189)
    await scr('11-loss', () => { const g = document.getElementById('gainov'); if (g) g.remove(); const R = __rr;
      for (const t of ['pow', 'tmp', 'rch', 'cap']) R.crySpend(t, R.cry(t)); R.cryAdd('pow', 1);
      R.startLevel(3, R.P.world, false); R.G.wave = 5; R.G.state = 'playing'; R.gameOver(); });
    const loss = await page.evaluate(() => { const ov = document.getElementById('overlay'), c = ov.querySelector('.closer:not(.lprog)'), b = ov.querySelector('[data-o="upgrade"]');
      const r = { shown: !ov.hidden, closer: !!c, levelProgress: !!ov.querySelector('.lprog .clbar'), head: c ? c.querySelector('.clh').textContent : '', bar: !!(c && c.querySelector('.clbar .b1')) };
      if (b) { b.click(); r.arsenal = __rr.UI.nav === 'arsenal' && __rr.G.state === 'armory'; } return r; });
    chk('loss screen shows level progress and progress toward an upgrade', loss.shown && loss.closer && loss.levelProgress && loss.bar && loss.arsenal !== false, JSON.stringify(loss));
    // build 251: the loss just played saved one run summary into the save, read back from storage
    const rl = await page.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('rave-rampart-v5') || '{}'), r = (s.rl || [])[(s.rl || []).length - 1]; return r || null; } catch (e) { return { err: e.message }; } });
    if (rl) console.log('  RUNLOG ' + JSON.stringify(rl));
    chk('run summary saved at the end of a run and read back', !!rl && rl.r === 'loss' && rl.n === 3 && rl.wv === 5 && rl.b === build && Array.isArray(rl.lo) && typeof rl.wd === 'object' && typeof rl.md === 'object', JSON.stringify(rl));
    // build 236: after the first level 1 clear, a required walkthrough points at Arsenal > Mortar > Unlock (screenshot of the first step)
    const gd = await page.evaluate(async () => { const R = __rr, P = R.P; P.prog.belt.best = 1; P.gd = 'mortar'; if (P.wown) delete P.wown.mortar; for (const u of R.UPS) if (u.tab === 'mortar') delete P.lv[u.id];
      R.cryAdd('pow', 20); R.toArmory(); await new Promise(r => setTimeout(r, 900)); return { need: R.guideNeed(), coach: R.coachSt && R.coachSt.id, step: R.coachSt && R.coachSt.i }; });
    await shot(page, '12-guide-mortar');
    chk('level 1 clear leads into the guided mortar unlock', gd.need === 'mortar' && gd.coach === 'gmortar' && gd.step === 0, JSON.stringify(gd));
  }
  // Dec 25 2026 (a new player's first level 1 run never ended): play a whole level 1 on a fresh account in the real browser, the game's AI aiming,
  // stepping the battle in chunks with real frames drawn in between, and check it ends with no script error
  { const e0 = errors.length;
    await page.evaluate(() => { const R = __rr; R.P = R.newP(); const P = R.P; P.intro = 1; P.tut = { v2: 1, tour: 1, run: 1 }; R.MAN.ai = true; R.startLevel(1, 'belt', false);
      const G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; });
    let st = null; const end = Date.now() + 120000;
    while (Date.now() < end) {
      st = await page.evaluate(() => { const R = __rr, G = R.G; for (let i = 0; i < 300 && G.state !== 'won' && G.state !== 'over'; i++) {
          if (G.state === 'cards') { R.pickCard(0); continue; } if (G.state !== 'playing') { const o = document.getElementById('teachov'); if (o) o.remove(); G.teachQ = []; G.state = 'playing'; }
          R.update(1 / 30); } return { state: G.state, wave: G.wave, NW: G.NW }; });
      if (st.state === 'won' || st.state === 'over') break; await page.waitForTimeout(60); }
    await page.waitForTimeout(400); await shot(page, '13-level1-end');
    chk('a fresh player\'s level 1 plays to the end in the real browser with no script error', !!st && (st.state === 'won' || st.state === 'over') && errors.length === e0, JSON.stringify(st) + ' ' + errors.slice(e0, e0 + 3).join(' | ')); }
  chk('no script errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  // build 318: the first-run walkthrough on a touch screen shows the touch controls, then a live "Try it" prompt
  { const w1 = await page.evaluate(async () => { window.__forceTeach = true; const R = __rr; R.P = R.newP(); const P = R.P; P.intro = 1; P.tut = { v2: 1, tour: 1 }; R.MAN.ai = false; R.startLevel(1, 'belt', false);
      const G = R.G; G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); G.state = 'playing'; R.coach('run', true); await new Promise(r => setTimeout(r, 600));
      return (document.querySelector('#coach .ccard') || {}).textContent || ''; });
    await shot(page, '13-walkthrough-controls');
    chk('walkthrough shows the touch controls on a touch screen', /Drag, or tap/.test(w1), w1.slice(0, 90));
    const w2 = await page.evaluate(async () => { __rr.coachNext(); await new Promise(r => setTimeout(r, 500)); return { t: (document.querySelector('#coach .ccard') || {}).textContent || '', s: __rr.G.state }; });
    await shot(page, '13b-walkthrough-try-it');
    chk('walkthrough then lets the run go on with a "Try it" prompt', w2.s === 'playing' && /Drag left and right/.test(w2.t), w2.s + ' ' + w2.t.slice(0, 80));
    await page.evaluate(() => { __rr.coachEnd(); window.__forceTeach = false; }); }
  await browser.close();
  return { id: d.id, label: d.label, build, checks, shots, errors };
}

// taps through tip cards until the first mob is on the field (its "new enemy" card comes with it) and the battle
// has then run with nothing on top for holdMs; returns the number of taps. Slow emulated phones run game time slowly,
// so this waits on the game's state, not a fixed time.
async function clearTips(page, holdMs, onTip) {
  let taps = 0, clear = 0; const end = Date.now() + 60000;
  while (Date.now() < end && clear < holdMs) {
    const st = await page.evaluate(() => ({ s: __rr.G.state, mob: __rr.G.enemies.length > 0 || __rr.G.wave > 1 }));
    const btn = page.locator('#coach button[data-c="next"], #teachov .tcard button, #coach button[data-c="skip"]').first();
    const vis = await btn.isVisible().catch(() => false);
    if (st.s === 'playing' && !vis && !(await page.locator('#coach, #teachov').count())) { if (st.mob) clear += 500; await page.waitForTimeout(500); continue; }
    clear = 0;
    if (vis && onTip) { const title = await page.evaluate(() => { const h = document.querySelector('#coach h3') || document.querySelector('#teachov h2'); return h ? h.textContent.trim() : ''; }); await onTip(title); }
    if (vis && await btn.isEnabled().catch(() => false)) { await btn.tap({ timeout: 4000 }).catch(() => {}); taps++; await page.waitForTimeout(450); }
    else await page.waitForTimeout(600);
  }
  return taps;
}

const live = !!arg('live'); const only = arg('only');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let server = null, url = arg('url');
if (!url) { if (live) url = LIVE; else { server = await serve(); url = server.url; } }
const expectBuild = arg('build') ? +arg('build') : repoBuild();
console.log(`Neon Defense phone check: ${url}${expectBuild ? ' (expecting build ' + expectBuild + ')' : ''}`);
const results = [];
// iPhone runs are paused (Keith, Nov 5 2026: not developing for iPhone for at least a month).
// Turn them back on with IPHONE_TESTS=on (the switch at the top of .github/workflows/phone-check.yml) or --iphone.
const iphoneOn = process.env.IPHONE_TESTS === 'on' || !!arg('iphone') || (only && only.startsWith('iphone'));
if (!iphoneOn) console.log('iPhone runs are paused; set IPHONE_TESTS=on or pass --iphone to include them.');
for (const d of DEVICES.filter(x => (!only || x.id === only) && (iphoneOn || x.browser !== webkit))) {
  console.log(`\n${d.label}`);
  try { results.push(await runDevice(d, url, expectBuild)); }
  catch (e) { console.log('  FAIL crashed: ' + e.message.split('\n')[0]); results.push({ id: d.id, label: d.label, checks: [{ name: 'run finished', pass: false, info: e.message.split('\n')[0] }], shots: [], errors: [] }); }
}
// build 297 (Keith, Dec 25 2026: "on pc the click to start the level seems to run from the click. Also we need to determine if browser is being played on a pc,
// and if so give mouse control tutorial"): a desktop Chrome with a mouse and no touch screen starts a level with a real mouse click
if (!only || only === 'pc') { console.log('\nDesktop PC (Chrome, mouse)'); try { results.push(await runPc(url)); } catch (e) { console.log('  FAIL crashed: ' + e.message.split('\n')[0]); results.push({ id: 'pc', label: 'Desktop PC', checks: [{ name: 'run finished', pass: false, info: e.message.split('\n')[0] }], shots: [], errors: [] }); } }
async function runPc(url) {
  const checks = [], shots = [], errors = []; const dir = path.join(OUT, 'pc'); fs.mkdirSync(dir, { recursive: true });
  const chk = (name, pass, info) => { checks.push({ name, pass, info }); console.log(`  ${pass ? 'PASS' : 'FAIL'} ${name}${info ? ' (' + info + ')' : ''}`); };
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false, serviceWorkers: 'block', locale: 'en-US' });
  // build 361: WebGL is the only drawing path; this runner has no graphics chip, so pin the lowest quality level (nd-q 2, locked) as a slow phone would settle on
  await ctx.addInitScript(() => { window.__forceTeach = true; try { localStorage.setItem('nd-signed-in', '1'); localStorage.setItem('nd-q', '2'); localStorage.setItem('nd-qlock', '1'); } catch (e) {} });
  await ctx.route('**/*', r => BLOCK.some(rx => rx.test(r.request().url())) ? r.abort() : r.continue());
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const shot = async name => { const f = path.join(dir, name + '.png'); await page.screenshot({ path: f }); shots.push(path.relative(OUT, f)); if (process.env.PHONE_LOG_SHOTS) { const j = await page.screenshot({ type: 'jpeg', quality: 40 }); console.log(`SHOT pc/${name} ${j.toString('base64')}`); } };
  await page.goto(url, { waitUntil: 'load', timeout: 45000 }); await page.waitForFunction(() => window.__rr && window.__rr.G, null, { timeout: 30000 });
  await page.waitForFunction(() => document.getElementById('gate').hidden, null, { timeout: 15000 }).catch(() => {});
  const skip = page.locator('#introov button', { hasText: 'Skip' }); if (await skip.isVisible().catch(() => false)) await skip.click();
  chk('PC: a mouse with no touch screen gets the mouse tips', await page.evaluate(() => __rr.AIM.touch === false), 'AIM.touch ' + await page.evaluate(() => __rr.AIM.touch));
  // a fresh player clicks through the tour with the mouse, then clicks Battle; every click is a real mouse down and up
  await page.evaluate(() => { window.__ev = []; const c = document.getElementById('c'); for (const k of ['pointerdown', 'pointerup', 'click']) c.addEventListener(k, e => __ev.push(k + '@' + Math.round(performance.now() - (window.__t0 || 0))), true); });
  const mclick = async loc => { const b = await loc.boundingBox(); if (!b) return false; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(60); await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); return true; };
  const steps = [];
  await page.waitForFunction(() => document.querySelector('#coach .ccard'), null, { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(500);
  for (let k = 0; k < 14; k++) {
    const st = await page.evaluate(() => { const G = __rr.G, c = document.querySelector('#coach .ccard'); return { s: G.state, t: c ? (c.querySelector('h3') || {}).textContent : '', tap: !!document.querySelector('#coach.act'), pre: !document.getElementById('pre').hidden }; });
    steps.push(st.s + (st.t ? ':' + st.t : '') + (st.pre ? ':loadout' : ''));
    if (st.s === 'playing' || st.s === 'teach') break;
    if (st.pre) { await mclick(page.locator('#pre [data-p="go"]')); await page.waitForTimeout(400); continue; }
    if (st.t && !st.tap) { await mclick(page.locator('#coach button[data-c="next"]')); await page.waitForTimeout(400); continue; }
    if (st.tap) { const sel = await page.evaluate(() => { const s = __rr.coachSt; const st = s && s.steps[s.i]; return st ? (st.ok || st.sel) : ''; }); const isGo = /deploy/.test(sel || '');
      if (isGo) { await shot('00-deploy-tip-pc'); chk('PC: the tour says Click Battle, not Tap', /Click Battle/.test(await page.evaluate(() => document.querySelector('#coach .ccard').textContent))); await page.evaluate(() => { window.__t0 = performance.now(); }); }
      await mclick(page.locator(sel).first()); await page.waitForTimeout(isGo ? 50 : 400); if (isGo) break; continue; }
    const d = page.locator('#armory [data-act="deploy"]').first(); await page.evaluate(() => { window.__t0 = performance.now(); }); await mclick(d); await page.waitForTimeout(50); break;
  }
  const trace = await page.evaluate(() => new Promise(res => { const out = []; const t0 = performance.now(); const iv = setInterval(() => { const R = __rr, G = R.G, c = document.querySelector('#coach .ccard');
    out.push(Math.round(performance.now() - (window.__t0 || t0)) + 'ms ' + G.state + ' x' + Math.round(R.T.x) + ' wave' + G.wave + ' t' + (G.waveT || 0).toFixed(2) + ' mobs' + G.enemies.length + (c ? ' tip:' + ((c.querySelector('h3') || {}).textContent || '') : ''));
    if (performance.now() - t0 > 2400) { clearInterval(iv); res(out); } }, 150); }));
  console.log('  NOTE PC steps: ' + steps.join(' > '));
  await shot('01-level-start');
  chk('PC: the click that starts the level never reaches the field (turret stays put, no field press)', trace.every(x => / x300 /.test(x)) && !(await page.evaluate(() => __ev.length)), trace[0] + ' ... ' + trace.at(-1));
  // click through the in-battle tips with the mouse, then show the aiming tip as a PC player sees it
  for (let k = 0; k < 4; k++) { const t = await page.evaluate(() => { const c = document.querySelector('#coach:not(.live) .ccard'); return c ? (c.querySelector('h3') || {}).textContent : ''; });   // build 318: a live "Try it" prompt has no Next button
    if (t === 'Move the turret') { await page.waitForTimeout(1500); await shot('02-aim-tip-pc'); chk('PC: the aiming tip tells a mouse player to move the mouse', /Move the mouse to slide/.test(await page.evaluate(() => document.querySelector('#coach .ccard').textContent))); break; }
    if (!t) break; await mclick(page.locator('#coach button[data-c="next"]')); await page.waitForTimeout(500); }
  console.log('  NOTE PC start trace: ' + trace.join(' | ') + ' ; canvas events: ' + (await page.evaluate(() => __ev.join(' ')) || 'none'));
  // build 298 (Keith: "When the game starts movement should be tied to mouse movement without a click"): close the tip, then only move the mouse
  { const g = page.locator('#coach button[data-c="next"]'); if (await g.isVisible().catch(() => false)) await mclick(g); }
  await page.waitForFunction(() => __rr.G.state === 'playing', null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(400);
  // build 318: the walkthrough's live "Try it" prompt, in mouse words, waits for the turret to slide
  const tryIt = await page.evaluate(() => (document.querySelector('#coach.live .ccard') || {}).textContent || '');
  await shot('02b-walkthrough-try-it-pc'); chk('PC: the walkthrough asks a mouse player to move the mouse', /Move the mouse left and right/.test(tryIt), tryIt.slice(0, 90));
  const cb = await page.locator('#c').boundingBox(); const follow = [];
  const clearCards = async () => { for (let k = 0; k < 4; k++) { const b = page.locator('#teachov .tcard button, #coach button[data-c="next"]').first(); if (!(await b.isVisible().catch(() => false))) break; await mclick(b); await page.waitForTimeout(400); } };
  for (const fx of [0.15, 0.85]) { let got = '';   // build 331: a new-enemy card can pop up mid-slide (mobs arrive sooner since 330); clear it and slide again, up to 3 tries
    for (let k = 0; k < 3; k++) { await clearCards(); await page.mouse.move(cb.x + cb.width * (k % 2 ? 0.5 : fx), cb.y + cb.height * 0.5, { steps: 6 }); if (k % 2) continue; await page.waitForTimeout(700);
      got = await page.evaluate(() => Math.round(__rr.T.x)) + (await page.evaluate(() => __rr.G.state === 'playing') ? '' : '(' + await page.evaluate(() => __rr.G.state) + ')'); if (/^\d+$/.test(got)) break; }
    follow.push(got); }
  { const i = await page.evaluate(() => { const c = __rr.coachNow(); return c ? c.i : -1; }); chk('PC: sliding the turret moves the walkthrough on', i >= 2, 'step ' + i);   // build 318 (after both slides: a new-enemy card can pause the first)
    await page.evaluate(() => { if (__rr.coachNow()) __rr.coachEnd(); }); }
  await shot('03-mouse-steers');
  { const r = await enemyCardsFit(page); const [n, bad] = r.split('|'); chk('PC: every new-enemy card fits its art inside the frame (' + n + ' mobs)', !bad, bad);
    await showEnemyCard(page, 'chunk'); await page.waitForTimeout(400); await shot('03b-new-enemy-splitter-pc'); await closeEnemyCard(page); }
  chk('PC: the turret follows the mouse with no click', parseInt(follow[0]) < 220 && parseInt(follow[1]) > 380 && /^\d+$/.test(follow[1]) && !(await page.evaluate(() => __ev.some(x => /pointerdown/.test(x)))), 'turret x ' + follow.join(' then ') + ' (field 600 wide)');
  const tipT = await page.evaluate(() => { const h = document.querySelector('#coach .ccard'); return h ? h.textContent : ''; });
  chk('PC: no tip tells a mouse player to tap', !/\btap\b/i.test(tipT), tipT.slice(0, 140) || 'no tip up');
  await browser.close(); return { id: 'pc', label: 'Desktop PC', checks, shots, errors };
}
if (server) server.srv.close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ url, expectBuild, at: new Date().toISOString(), results }, null, 2));
const failed = results.flatMap(r => r.checks.filter(c => c.pass === false).map(c => `${r.label}: ${c.name}${c.info ? ' (' + c.info + ')' : ''}`));
console.log(`\n${failed.length ? failed.length + ' check(s) failed:\n- ' + failed.join('\n- ') : 'All phone checks passed.'}\nScreenshots: ${OUT}`);
process.exit(failed.length ? 1 : 0);
