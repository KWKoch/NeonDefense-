// Swarm frame-cost bench for Neon Defense (Dec 29 2026, WebGL move).
// Runs the repo's own game in headless Chromium on a Pixel 7 sized page, keeps N mobs alive on level 25 with the mortar and cryo gun firing,
// and measures how long each frame's game work takes (simulation, battle drawing, HUD, glow copy) for several swarm sizes and renderer settings.
// GitHub runners have no GPU: canvas and WebGL both run in software here, so the numbers compare settings against each other; they are not phone numbers.
// Usage: node perf.mjs [--sizes=40,120,250] [--secs=5] [--modes=polish-off,polish-on,webgl]
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { chromium, devices } from 'playwright';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const SIZES = arg('sizes', '40,120,250').split(',').map(Number);
const SECS = +arg('secs', '2');
const LOOKS = arg('looks', 'cartoon,classic').split(',');
const ALL_MODES = {
  'b354-2d': { polish: false, spr: false, gl: false },   // build 354 drawing: no polish
  'b355-2d': { polish: true, spr: false, gl: false },    // build 355: polish, 2D canvas
  'spr-2d': { polish: true, spr: true, gl: false },      // build 356 fallback: polish, mob pictures stamped on the 2D canvas
  'webgl': { polish: true, spr: true, gl: true },        // build 356: GPU battle layer
};
const MODES = arg('modes', Object.keys(ALL_MODES).join(',')).split(',').filter(m => ALL_MODES[m]);
const BLOCK = [/gstatic\.com\/firebasejs\//, /googlesyndication\.com/, /doubleclick\.net/, /googletagservices\.com/, /adservice\.google/, /google-analytics\.com/];

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: `http://127.0.0.1:${srv.address().port}/` })));
}

const { srv, url } = await serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { localStorage.setItem('nd-signed-in', '1'); localStorage.setItem('nd-q', '0'); localStorage.setItem('nd-qlock', '1'); } catch (e) {} });   // the runner has no GPU: pin full quality so the WebGL path is measured as phones with a graphics chip run it
await ctx.route('**/*', r => BLOCK.some(rx => rx.test(r.request().url())) ? r.abort() : r.continue());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__rr && window.__rr.G, null, { timeout: 30000 });
const build = await page.evaluate(() => +((document.getElementById('buildtag') || {}).textContent || '').replace(/\D/g, ''));
const glInfo = await page.evaluate(() => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return 'none'; const d = g.getExtension('WEBGL_debug_renderer_info'); return (window.WebGL2RenderingContext && g instanceof WebGL2RenderingContext ? 'webgl2 ' : 'webgl1 ') + (d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''); } catch (e) { return 'error ' + e.message; } });
console.log(`build ${build}, ${glInfo}, Pixel 7 page (game caps pixel ratio at 2)`);
// get to the battle screen the way a new player does: skip the opening cinematic, then tap Battle on the home screen
const skip = page.locator('#introov button', { hasText: 'Skip' });
if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForFunction(() => !document.getElementById('introov'), null, { timeout: 5000 }).catch(() => {}); }
await page.waitForTimeout(500);
const deploy = page.locator('.pvwrap [data-act="deploy"]').first();
if (await deploy.isVisible().catch(() => false)) await deploy.click();
const inBattle = await page.waitForFunction(() => ['playing', 'teach', 'cards'].includes(__rr.G.state) && !document.getElementById('app').hidden, null, { timeout: 8000 }).then(() => true, () => false);
console.log('battle screen up: ' + inBattle + ', play field ' + await page.evaluate(() => { const c = document.getElementById('c'); return c.width + 'x' + c.height; }));

// timers wrap the game's own frame steps; the glow copy is timed on the bloom canvas's context
await page.evaluate(() => {
  const T = window.__perfT = { upd: 0, ren: 0, hud: 0, blm: 0, osc: 0 };
  const wrap = (name, key) => { const f = window[name]; window[name] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { T[key] += performance.now() - t; } }; };
  wrap('update', 'upd'); wrap('render', 'ren'); wrap('renderHud', 'hud'); wrap('renderTools', 'hud');
  const b = document.getElementById('bloom'); if (b) { const g = b.getContext('2d'), di = g.drawImage.bind(g); g.drawImage = function () { const t = performance.now(); try { return di.apply(g, arguments); } finally { T.blm += performance.now() - t; } }; }
  if (window.AudioContext) { const co = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { T.osc++; return co.apply(this, arguments); }; }
});

async function run(mode, n, look) {
  const m = ALL_MODES[mode];
  return page.evaluate(async ({ m, n, secs, look }) => {
    const R = __rr, G = R.G, T = window.__perfT; R.TOON.on = look === 'cartoon'; R.vecSet(look === 'vector', false);
    R.P.seen = R.P.seen || {}; for (const k in R.MOB) R.P.seen[k] = 1;
    if (R.POLISH) R.POLISH.on = m.polish;
    if (R.SPR) R.SPR.on = m.spr; else if (m.spr) return { skip: 'no sprite stamps in this build' };
    if (R.WGL) { if (R.WGL.set(m.gl) !== m.gl) return { skip: 'WebGL 2 did not start' }; } else if (m.gl) return { skip: 'no WebGL renderer in this build' };
    R.startLevel(25, 'belt', false);
    const clear = () => { G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); if (G.state === 'teach') G.state = 'playing'; G.pickQ = 0; if (G.state === 'cards' && R.pickCard) R.pickCard(0); if (R.coachNow && R.coachNow()) R.coachEnd(); };
    clear(); G.state = 'playing'; G.events = []; G.nextT = 999; G.bonusT = -1; G.introOn = false;
    G.tools = { mortar: true, cryo: true }; G.mort = 2;
    G.maxHp = G.hp = 1e9; if (R.GLOW) R.GLOW.checked = true;
    const types = ['rock', 'dart', 'swarm', 'small', 'phantom', 'rock', 'swarm', 'dart', 'brute', 'chunk'];
    let ti = 0;
    const top = () => { clear(); G.hp = G.maxHp; const live = G.enemies.filter(e => !e.dead).length; for (let i = live; i < n; i++) { const e = R.spawn(types[ti++ % types.length], 30 + Math.random() * 540, -20 - Math.random() * 300, { cr: 0 }); e.hp = e.maxhp = Math.max(3, e.maxhp); } };
    top();
    const iv = setInterval(top, 100);
    await new Promise(r => setTimeout(r, 1500));   // warm-up: caches fill, intro clears
    for (const k in T) T[k] = 0;
    if (R.SPR) { R.SPR.hit = 0; R.SPR.miss = 0; }
    const s0 = R.SHC ? { h: R.SHC.hit, m: R.SHC.miss } : null, k0 = G.kills;
    const ft = []; let last = performance.now(), live = 0, lc = 0;
    await new Promise(res => { const t0 = performance.now(); const f = t => { ft.push(t - last); last = t; live += G.enemies.filter(e => !e.dead).length; lc++; if (t - t0 < secs * 1000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    /* direct timing: the game's own simulation step and battle draw, called back to back, with a 1-pixel readback after each draw so the
       canvas really finishes drawing inside the timed span (without it the browser can defer the drawing and the timer sees almost nothing) */
    const cv = document.getElementById('c'), g2 = cv.getContext('2d'), N = 40, du = [], dr = [];
    for (let i = 0; i < N; i++) { top(); const a = performance.now(); R.update(1 / 60); const b = performance.now(); R.render(1 / 60); if (R.WGL && R.WGL.on) { R.WGL.finish(); R.WGL.tctx.getImageData(0, 0, 1, 1); } g2.getImageData(0, 0, 1, 1); const c = performance.now(); du.push(b - a); dr.push(c - b); }
    const avg = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), pct = (a, q) => +a.slice().sort((x, y) => x - y)[Math.floor(a.length * q)].toFixed(2);
    clearInterval(iv);
    const fr = ft.length, ms = x => +(x / fr).toFixed(2);
    const d = ft.slice(1).sort((a, b) => a - b), p = q => +d[Math.min(d.length - 1, Math.floor(d.length * q))].toFixed(1);
    return { n, avgLive: Math.round(live / lc), fps: +(fr / secs).toFixed(1), p50: p(0.5), p95: p(0.95), worst: +d.at(-1).toFixed(1), long33: d.filter(x => x > 33.4).length,
      state: G.state, simMs: avg(du), drawMs: avg(dr), drawP95: pct(dr, 0.95), frameMs: +(avg(du) + avg(dr)).toFixed(2), glowCopyMs: ms(T.blm), osc_per_s: Math.round(T.osc / secs),
      sprHitRate: R.SPR && m.spr ? +((R.SPR.hit / Math.max(1, R.SPR.hit + R.SPR.miss)) * 100).toFixed(1) : null, glDraws: R.WGL && R.WGL.on ? R.WGL.n.draws : null, glSprites: R.WGL && R.WGL.on ? R.WGL.n.spr : null,
      shcHitRate: s0 ? +(((R.SHC.hit - s0.h) / Math.max(1, R.SHC.hit - s0.h + R.SHC.miss - s0.m)) * 100).toFixed(1) : null, shcMiss_per_s: s0 ? Math.round((R.SHC.miss - s0.m) / secs) : null,
      kills_per_s: Math.round((G.kills - k0) / secs), parts: G.parts.length };
  }, { m, n, secs: SECS, look });
}

const rows = [];
await page.waitForFunction(() => __rr.TOON.ready, null, { timeout: 20000 }).catch(() => console.log('cartoon art not ready'));
for (const look of LOOKS) for (const n of SIZES) for (const mode of MODES) { const r = await run(mode, n, look); rows.push({ mode: mode + '/' + look.slice(0, 4), ...r }); console.log(JSON.stringify({ mode, look, ...r })); }
console.log('\nmode             mobs  rAF-fps  frame ms = sim + draw (draw p95)   osc/s  355-cache-hit%  misses/s  picture-hit%  gl-draws  state');
for (const r of rows) {
  if (r.skip) { console.log(`${r.mode.padEnd(11)} ${String(r.n).padStart(4)}  skipped: ${r.skip}`); continue; }
  console.log(`${r.mode.padEnd(16)} ${String(r.avgLive).padStart(4)} ${String(r.fps).padStart(8)}  ${(r.frameMs + ' = ' + r.simMs + ' + ' + r.drawMs + ' (' + r.drawP95 + ')').padEnd(32)} ${String(r.osc_per_s).padStart(5)}  ${String(r.shcHitRate).padStart(10)}  ${String(r.shcMiss_per_s).padStart(8)}  ${String(r.sprHitRate).padStart(12)}  ${String(r.glDraws).padStart(8)}  ${r.state}`);
}
// same staged scene in each renderer and art look, so the pictures can be compared side by side (printed into the log as small JPEGs)
async function stage(mode, look) {
  const vec = look === 'vector', toon = look === 'cartoon';
  const m = ALL_MODES[mode];
  await page.evaluate(({ m, vec, toon }) => {
    const R = __rr, G = R.G; R.POLISH.on = m.polish; R.SPR.on = m.spr; R.WGL.set(m.gl); R.vecSet(vec, false); R.TOON.on = toon;
    R.startLevel(25, 'belt', false); G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); if (R.coachNow && R.coachNow()) R.coachEnd();
    G.events = []; G.nextT = 999; G.bonusT = -1; G.introOn = false; G.tools = {}; G.enemies.length = 0; G.bullets.length = 0; G.parts.length = 0; G.rings.length = 0; G.floats.length = 0; if (G.blobs) G.blobs.length = 0;
    const L = [['rock', 90, 140], ['rock', 200, 120], ['small', 300, 150], ['chunk', 430, 140], ['dart', 520, 150], ['swarm', 80, 260], ['swarm', 120, 280], ['dart', 220, 260], ['phantom', 320, 260], ['shield', 440, 270],
      ['brute', 120, 400], ['invader', 300, 390], ['drop', 470, 400], ['leech', 200, 330], ['hatch', 380, 330], ['orb', 540, 300]];
    L.forEach(([t, x, y], i) => { const e = R.spawn(t, x, y, { cr: 0 }); e.vx = (i % 3 - 1) * 12; e.vy = 20; e.rot = i * 0.7; e.spin = 0; e.ph = i * 0.9; if (i === 3 || i === 7) e.hp = e.maxhp * 0.5; });
    for (let i = 0; i < 40; i++) G.parts.push({ x: 300 + Math.cos(i) * 120, y: 520 + Math.sin(i * 1.3) * 40, vx: 30, vy: -40, life: 0.5, max: 0.9, color: ['#ffffff', '#00f0ff', '#ff8a00'][i % 3], size: 2 + i % 4, tri: i % 5 === 0, seg: i % 7 === 0 ? 1 : 0, a: i, vr: 0, stk: i % 11 === 0 });
    G.rings.push({ x: 450, y: 560, r: 10, max: 60, life: 1, t: 0.4, color: '#ff2bd6' }); G.blobs = [{ x: 150, y: 560, r: 5, max: 40, t: 0.1, life: 0.4, color: '#00f0ff' }];
    G.state = 'paused';
  }, { m, vec, toon });
  await page.waitForTimeout(500);
  const el = await page.$('#play'); const j = await el.screenshot({ type: 'jpeg', quality: 55, scale: 'css' });
  console.log(`SHOT ${mode}-${look} ${j.toString('base64')}`);
}
if (process.argv.includes('--shots')) { await page.waitForFunction(() => __rr.TOON.ready, null, { timeout: 20000 }).catch(() => console.log('cartoon art not ready'));
  for (const look of ['cartoon', 'classic', 'vector']) for (const mode of ['b355-2d', 'spr-2d', 'webgl']) await stage(mode, look); }
// level 1 as a new player sees it, in a plain headless browser launched like the phone check's (its frame-rate line measures the same moment):
// rAF frame rate with each renderer setting, three seconds each
if (process.argv.includes('--idle')) {
  const b2 = await chromium.launch(); const c2 = await b2.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await c2.addInitScript(() => { try { localStorage.setItem('nd-signed-in', '1'); } catch (e) {} });
  await c2.route('**/*', r => BLOCK.some(rx => rx.test(r.request().url())) ? r.abort() : r.continue());
  const p2 = await c2.newPage(); await p2.goto(url, { waitUntil: 'load', timeout: 60000 }); await p2.waitForFunction(() => window.__rr && window.__rr.G, null, { timeout: 30000 });
  const sk = p2.locator('#introov button', { hasText: 'Skip' }); if (await sk.isVisible().catch(() => false)) { await sk.click(); await p2.waitForTimeout(400); }
  const dp = p2.locator('.pvwrap [data-act="deploy"]').first(); if (await dp.isVisible().catch(() => false)) await dp.click();
  await p2.waitForFunction(() => __rr.G.state === 'playing' || __rr.G.state === 'teach', null, { timeout: 8000 }).catch(() => {});
  const idle = async (label, fn) => { const r = await p2.evaluate(async fn => { const R = __rr, G = R.G; (new Function('R', fn))(R);
      const clr = () => { G.teachQ = []; const o = document.getElementById('teachov'); if (o) o.remove(); if (R.coachNow && R.coachNow()) R.coachEnd(); if (G.state === 'teach') G.state = 'playing'; };
      clr(); await new Promise(r => setTimeout(r, 800)); clr();
      return await new Promise(res => { const ts = []; const t0 = performance.now(); const f = t => { ts.push(t); if (t - t0 < 3000) requestAnimationFrame(f); else { const d = ts.slice(1).map((t, i) => t - ts[i]); res({ fps: Math.round(d.length / ((ts.at(-1) - ts[0]) / 1000)), over50: d.filter(x => x > 50).length, gl: R.WGL.on, spr: R.SPR.on, glow: R.GLOW.on, q: R.QUAL ? R.QUAL.lv : null, px: document.getElementById('c').width + 'x' + document.getElementById('c').height, tag: document.getElementById('buildtag').textContent, mobs: G.enemies.length, state: G.state }); } }; requestAnimationFrame(f); }); }, fn);
    console.log('IDLE ' + label.padEnd(26) + JSON.stringify(r)); };
  await idle('as loaded (auto quality)', '');
  await idle('auto quality, 5 s later', '');
  await idle('quality high (pinned)', 'R.QUAL.lock=true; R.QUAL.set(0,false);');
  await idle('quality medium (pinned)', 'R.QUAL.set(1,false);');
  await idle('quality low (pinned)', 'R.QUAL.set(2,false);');
  await b2.close();
}
if (errors.length) console.log('page errors:\n' + errors.slice(0, 10).join('\n'));
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true }); fs.writeFileSync(path.join(HERE, 'out', 'perf.json'), JSON.stringify({ build, glInfo, rows, errors }, null, 1));
await browser.close(); srv.close();
