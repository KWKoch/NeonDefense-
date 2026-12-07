// iOS sign-in check: runs the real sign-in screen in WebKit (Safari's engine) as an iPhone, an iPad, and iPhone Chrome,
// plus Android as the control. Needs real internet (loads Google's sign-in script and Firebase), so it runs on GitHub Actions.
// Usage: node ios-signin.mjs [--live]   (default: this repo's files on a local server)
// What it proves: Apple devices get Google's own button, Firebase's pop-up/redirect page (the source of the
// "missing initial state" error) is never opened, Google accepts our site as an origin (live only), and a failed
// sign-in shows a readable message instead of hanging.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { webkit, chromium, devices } from 'playwright';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '..', '..'), OUT = path.join(HERE, 'out', 'ios-signin');
fs.mkdirSync(OUT, { recursive: true });
const LIVE = process.argv.includes('--live');
let fails = 0; const chk = (n, p, i = '') => { if (!p) fails++; console.log(`  ${p ? 'PASS' : 'FAIL'} ${n}${i ? ' (' + i + ')' : ''}`); };
function serve() {
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': t[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r({ s, url: `http://127.0.0.1:${s.address().port}/` })));
}
const CASES = [
  { id: 'iphone-safari', label: 'iPhone 15, Safari', b: webkit, ctx: devices['iPhone 15'], ios: true },
  { id: 'iphone-se-safari', label: 'iPhone SE, Safari', b: webkit, ctx: devices['iPhone SE (3rd gen)'], ios: true },
  { id: 'ipad-safari', label: 'iPad (desktop-style Safari)', b: webkit, ctx: { ...devices['iPad Pro 11'], userAgent: devices['iPad Pro 11'].userAgent.replace(/iPad/, 'Macintosh').replace('CPU OS', 'Intel Mac OS X').replace(/ like Mac OS X/, '') }, ios: true, ipadDesktop: true },
  { id: 'iphone-chrome', label: 'iPhone, Chrome for iOS', b: webkit, ctx: { ...devices['iPhone 15'], userAgent: devices['iPhone 15'].userAgent.replace(/Version\/[\d.]+ /, '').replace('Mobile/', 'CriOS/130.0.0.0 Mobile/') }, ios: true },
  { id: 'pixel-control', label: 'Pixel 7, Chrome (control)', b: chromium, ctx: devices['Pixel 7'], ios: false },
];
const { s, url: LOCAL } = LIVE ? {} : await serve(); const URL_ = LIVE ? 'https://neon.squatchsquad.games/' : LOCAL;
console.log(`Target: ${URL_}`);
for (const c of CASES) {
  console.log(`\n${c.label}`);
  let br; try { br = await c.b.launch(); } catch (e) { chk('browser starts', false, e.message.split('\n')[0]); continue; }
  const ctx = await br.newContext({ ...c.ctx, serviceWorkers: 'block', locale: 'en-US' });
  if (c.ipadDesktop) await ctx.addInitScript(() => { Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); });
  const page = await ctx.newPage(); const reqs = [], cons = [], popups = [];
  page.on('request', r => reqs.push(r.url())); page.on('console', m => cons.push(m.text())); page.on('popup', p => popups.push(p.url())); page.on('pageerror', e => cons.push('pageerror ' + e.message));
  await page.goto(URL_ + '?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForSelector('#gate:not([hidden])', { timeout: 20000 }).then(() => chk('sign-in screen appears', true), () => chk('sign-in screen appears', false));
  await page.waitForTimeout(c.ios ? 7000 : 2500);
  const st = await page.evaluate(() => ({ gate: !document.getElementById('gate').hidden, btns: [...document.querySelectorAll('#gateBtns button')].map(b => b.textContent), gsi: !!document.querySelector('#gateBtns iframe'), ver: (document.getElementById('gateVer') || {}).textContent || '', err: document.getElementById('gateErr').textContent, msg: document.getElementById('gateMsg').textContent })).catch(() => ({}));
  await page.screenshot({ path: path.join(OUT, c.id + '-gate.png') });
  if (c.ios) {
    chk('Google sign-in script requested', reqs.some(u => /accounts\.google\.com\/gsi\/client/.test(u)));
    chk("Google's own button is drawn", st.gsi, JSON.stringify(st.btns));
    chk('no Firebase pop-up button on Apple devices', !st.btns.some(t => /Sign in with Google/.test(t)));
    chk('build label shows iOS', /iOS/.test(st.ver), st.ver);
    if (LIVE) chk('Google accepts neon.squatchsquad.games as an origin', !cons.some(t => /origin is not allowed|not allowed for the given client|GSI_LOGGER.*origin/i.test(t)), cons.filter(t => /GSI|origin/i.test(t)).join(' | ').slice(0, 200));
    // simulate Google handing back a bad token: must show a message, never open Firebase's handler page
    const hook = await page.evaluate(async () => { if (!window.RRcloud || !RRcloud.gis) return 'no RRcloud.gis'; await RRcloud.gis('not-a-real-token'); return 'called'; }).catch(e => 'threw ' + e.message);
    await page.waitForTimeout(4000);
    const after = await page.evaluate(() => ({ gate: !document.getElementById('gate').hidden, err: document.getElementById('gateErr').textContent, msg: document.getElementById('gateMsg').textContent })).catch(() => ({}));
    chk('bad token is handled (gate back with a message, no hang)', hook === 'called' && after.gate && !/Signing in/.test(after.msg), `${hook}; "${after.err || after.msg}"`);
  } else {
    chk('Android keeps the normal Google button', st.btns.some(t => /Sign in with Google/.test(t)), JSON.stringify(st.btns));
  }
  chk("Firebase's /__/auth/handler page is never opened", !reqs.some(u => /\/__\/auth\/(handler|iframe)/.test(u) && c.ios) || !c.ios, reqs.filter(u => /__\/auth\/handler/.test(u))[0] || '');
  chk('no pop-up windows opened', !c.ios || popups.length === 0, popups.join(','));
  chk('no "missing initial state" error anywhere', !cons.some(t => /missing initial state|sessionStorage/i.test(t)) && !/missing initial state/i.test(st.err || ''));
  await br.close();
}
if (s) s.close();
console.log(fails ? `\n${fails} check(s) FAILED` : '\nAll iOS sign-in checks passed'); process.exit(fails ? 1 : 0);
