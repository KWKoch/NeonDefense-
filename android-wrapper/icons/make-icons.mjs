// Neon Defense app icon generator. Draws the icon as vectors at every size (no upscaling), in the game's own style:
// single-barrel turret firing up past the ozone line at a Meteor Belt meteor, aurora sky, neon city.
// Run: copy this file into a scratch folder, there `npm i canvas@3`, then `node make-icons.mjs <repo root>`.
// Writes icon-180/192/512 + icon-maskable-512 (site) and android-wrapper/icons/res (launcher icons, adaptive layers). prepare.mjs copies res into the APK.
import fs from 'node:fs'; import path from 'node:path';
import { createCanvas } from 'canvas';

const ROOT = process.argv[2] || '.';
const TAU = Math.PI * 2;
const CY = '0,240,255';
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* scene is 1000 x 1000 units. k insets the whole scene about the centre (safe zones); background keeps bleeding to the edges */
function scene(g, S, { bg = true, fg = true, k = 1 } = {}) {
  const u = S / 1000, px = u * k;              // px: device pixels per scene unit (for shadowBlur, which ignores transforms)
  const ozY = 615, ozC = 540, grY = 845, grC = 805;
  const ozAt = x => { const t = x / 1000; return (1 - t) * (1 - t) * ozY + 2 * t * (1 - t) * ozC + t * t * ozY; };
  const grAt = x => { const t = x / 1000; return (1 - t) * (1 - t) * grY + 2 * t * (1 - t) * grC + t * t * grY; };
  g.save(); g.scale(u, u);
  if (bg) {
    /* deep space, full bleed */
    const sp = g.createRadialGradient(560, 300, 20, 500, 420, 820);
    sp.addColorStop(0, '#141a44'); sp.addColorStop(0.45, '#080b22'); sp.addColorStop(1, '#010208');
    g.fillStyle = sp; g.fillRect(0, 0, 1000, 1000);
  }
  g.translate(500, 500); g.scale(k, k); g.translate(-500, -500);
  const L = -600, R = 1600;                     // wide enough to bleed past any inset
  if (bg) {
    /* faint nebula */
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, y, r, c, a] of [[250, 220, 330, '157,77,255', 0.16], [760, 150, 300, '255,43,214', 0.08], [520, 420, 360, '0,140,255', 0.10]]) {
      const n = g.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, 'rgba(' + c + ',' + a + ')'); n.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
    /* stars */
    seed = 11;
    for (let i = 0; i < 260; i++) {
      const x = L + rnd() * (R - L), y = -600 + rnd() * 1250, r = 0.8 + rnd() * rnd() * 3.2, a = 0.35 + rnd() * 0.6;
      if (y > ozAt(Math.min(1000, Math.max(0, x))) - 10) continue;
      g.fillStyle = 'rgba(' + (rnd() < 0.2 ? '170,220,255' : '255,255,255') + ',' + a.toFixed(2) + ')';
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    /* atmosphere band between ozone and ground, with aurora */
    const band = () => { g.beginPath(); g.moveTo(L, ozAt(0) + 60); g.lineTo(0, ozY); g.quadraticCurveTo(500, 2 * ozC - ozY, 1000, ozY); g.lineTo(R, ozAt(1000) + 60); g.lineTo(R, 1600); g.lineTo(L, 1600); g.closePath(); };
    g.save(); band(); g.clip();
    const hz = g.createLinearGradient(0, ozC, 0, 1000);
    hz.addColorStop(0, 'rgba(40,200,255,0.30)'); hz.addColorStop(0.3, 'rgba(120,70,255,0.26)'); hz.addColorStop(0.65, 'rgba(255,60,170,0.20)'); hz.addColorStop(1, 'rgba(255,150,60,0.16)');
    g.fillStyle = '#05041a'; g.fillRect(L, 0, R - L, 1600); g.fillStyle = hz; g.fillRect(L, 0, R - L, 1600);
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, r, c] of [[120, 690, 260, '60,255,200'], [520, 640, 300, '150,90,255'], [880, 700, 260, '255,90,190'], [330, 790, 260, '70,170,255'], [720, 820, 240, '255,170,80']]) {
      const cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, 'rgba(' + c + ',0.34)'); cg.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let b = 0; b < 3; b++) {
      const col = ['90,255,210', '170,110,255', '255,110,200'][b], base = ozY + 40 + b * 62, amp = 22 + b * 6;
      const rg = g.createLinearGradient(0, base - 60, 0, base + 60);
      rg.addColorStop(0, 'rgba(' + col + ',0)'); rg.addColorStop(0.5, 'rgba(' + col + ',0.42)'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg; g.beginPath();
      const yy = x => base + Math.sin(x * 0.0075 + b * 2) * amp + Math.sin(x * 0.019 + b) * 8 + (ozAt(Math.min(1000, Math.max(0, x))) - ozY);
      for (let x = L; x <= R; x += 20) { x === L ? g.moveTo(x, yy(x) - 20) : g.lineTo(x, yy(x) - 20); }
      for (let x = R; x >= L; x -= 20) g.lineTo(x, yy(x) + 30);
      g.closePath(); g.fill();
    }
    g.restore();
    /* ozone: haze + bright glowing dashed arc */
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let x = L; x < R; x += 8) {
      const y = ozAt(Math.min(1000, Math.max(0, x))), hg = g.createLinearGradient(0, y - 46, 0, y + 22);
      hg.addColorStop(0, 'rgba(0,240,255,0)'); hg.addColorStop(0.7, 'rgba(0,240,255,0.22)'); hg.addColorStop(1, 'rgba(157,77,255,0)');
      g.fillStyle = hg; g.fillRect(x, y - 46, 8.6, 68);
    }
    const ozPath = () => { g.beginPath(); g.moveTo(L, ozAt(0) + 70); g.lineTo(0, ozY); g.quadraticCurveTo(500, 2 * ozC - ozY, 1000, ozY); g.lineTo(R, ozAt(1000) + 70); };
    g.lineCap = 'round';
    g.shadowColor = '#00f0ff'; g.shadowBlur = 26 * px; g.strokeStyle = 'rgba(125,249,255,0.55)'; g.lineWidth = 14; ozPath(); g.stroke();
    g.setLineDash([46, 26]); g.lineDashOffset = 10; g.shadowBlur = 14 * px; g.strokeStyle = 'rgba(190,252,255,0.95)'; g.lineWidth = 6; ozPath(); g.stroke(); g.setLineDash([]);
    g.restore();
    /* the city stays faint so the turret and the meteor carry the icon */
    g.save(); g.globalAlpha = 0.32;
    /* distant skyline */
    g.fillStyle = 'rgba(60,30,130,.55)'; g.strokeStyle = 'rgba(110,70,220,.5)'; g.lineWidth = 2;
    seed = 3;
    for (let x = L; x < R; x += 70) { const h = 70 + rnd() * 70, y = grAt(Math.min(1000, Math.max(0, x + 26))) - h + 30; g.fillRect(x, y, 54, 1600 - y); g.strokeRect(x, y, 54, 1600 - y); }
    /* ground line */
    g.save(); g.shadowColor = '#9d4dff'; g.shadowBlur = 24 * px; g.strokeStyle = '#a873ff'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(L, grAt(0) + 60); g.lineTo(0, grY); g.quadraticCurveTo(500, 2 * grC - grY, 1000, grY); g.lineTo(R, grAt(1000) + 60); g.stroke(); g.restore();
    /* neon city */
    const BH = [128, 176, 112, 150, 196, 120, 168, 140, 186, 118, 160, 134, 150, 178];
    for (let i = -4; i < 14; i++) {
      const w = 74, x = i * 100 - 40, hIdx = ((i % 14) + 14) % 14, h = BH[hIdx], base = 1600, top = grAt(Math.min(1000, Math.max(0, x + w / 2))) + 40 - h + 50, kind = ((i % 4) + 4) % 4;
      const gr = g.createLinearGradient(0, top, 0, top + 260); gr.addColorStop(0, 'rgba(150,100,255,.55)'); gr.addColorStop(1, 'rgba(30,15,80,.95)');
      g.save(); g.shadowColor = '#7a3dff'; g.shadowBlur = 16 * px; g.strokeStyle = '#a06cff'; g.lineWidth = 4; g.fillStyle = gr; g.lineJoin = 'round';
      g.beginPath();
      if (kind === 0) { g.moveTo(x, base); g.lineTo(x, top + 26); g.lineTo(x + 15, top + 26); g.lineTo(x + 15, top + 8); g.lineTo(x + w - 15, top + 8); g.lineTo(x + w - 15, top + 26); g.lineTo(x + w, top + 26); g.lineTo(x + w, base); }
      else if (kind === 1) { g.moveTo(x, base); g.lineTo(x, top + 28); g.quadraticCurveTo(x + w / 2, top - 24, x + w, top + 28); g.lineTo(x + w, base); }
      else if (kind === 2) { g.moveTo(x, base); g.lineTo(x + 6, top + 32); g.lineTo(x + w / 2 - 6, top + 20); g.lineTo(x + w / 2, top - 14); g.lineTo(x + w / 2 + 6, top + 20); g.lineTo(x + w - 6, top + 32); g.lineTo(x + w, base); }
      else { g.moveTo(x, base); g.lineTo(x, top + 32); g.lineTo(x + w, top); g.lineTo(x + w, base); }
      g.closePath(); g.fill(); g.stroke(); g.shadowBlur = 0;
      for (let fy = top + 46, r = 0; fy < 1100; fy += 19, r++) for (let c = 0; c < 4; c++) {
        if (Math.sin(i * 7.3 + r * 3.1 + c * 1.7) < -0.2) continue;
        g.fillStyle = ((i + r + c) % 5 === 0) ? 'rgba(255,196,80,.95)' : 'rgba(0,240,255,.85)'; g.fillRect(x + 10 + c * 15, fy, 8, 6);
      }
      if (kind === 0 || kind === 3) { const ax = kind === 0 ? x + w / 2 : x + w - 12, ay = kind === 0 ? top + 8 : top; g.strokeStyle = '#a06cff'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax, ay - 26); g.stroke(); g.fillStyle = '#ff2a3a'; g.shadowColor = '#ff2a3a'; g.shadowBlur = 12 * px; g.beginPath(); g.arc(ax, ay - 26, 4.5, 0, TAU); g.fill(); }
      if (kind === 2) { g.fillStyle = '#ff2bd6'; g.shadowColor = '#ff2bd6'; g.shadowBlur = 12 * px; g.beginPath(); g.arc(x + w / 2, top - 14, 4.5, 0, TAU); g.fill(); }
      if (kind === 1) { g.fillStyle = 'rgba(0,240,255,.7)'; g.beginPath(); g.arc(x + w / 2, top + 14, 7, 0, TAU); g.fill(); }
      g.restore();
    }
    g.restore();
  }
  if (fg) {
    const TX = 500, TYp = 812, TS = 5.4, AIM = 0.13;   // turret position, scale, aim toward the meteor
    const MX = 640, MY = 238, MR = 118;
    const HX = 590, HY = 300;                              // where the streams converge on the meteor
    const BAR = [0].map(o => { const bx = TX + o * TS, a = Math.atan2(HX - bx, TYp - HY); return { o, a, tx: bx + Math.sin(a) * 34 * TS, ty: TYp - Math.cos(a) * 34 * TS }; });
    /* small rocks in the field */
    const rockShape = (x, y, r, rot, s0, full) => {
      seed = s0; g.save(); g.translate(x, y); g.rotate(rot); g.lineJoin = 'round';
      const col = '#ff8a2a';
      const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = r * (0.86 + 0.24 * rnd()) * (i % 2 ? 0.93 : 1.02); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
      const fill = g.createRadialGradient(-r * .35, -r * .4, r * .08, 0, 0, r * 1.05); fill.addColorStop(0, 'rgba(255,170,70,.62)'); fill.addColorStop(0.6, 'rgba(200,80,20,.32)'); fill.addColorStop(1, 'rgba(120,30,10,.18)');
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
      g.fillStyle = '#1a0a04'; g.fill(); g.fillStyle = fill; g.fill();
      g.shadowColor = col; g.shadowBlur = (full ? 30 : 16) * px; g.strokeStyle = '#ffb060'; g.lineWidth = full ? 7 : 4; g.stroke();
      g.shadowBlur = 0; g.lineWidth = full ? 4 : 2.6; g.strokeStyle = 'rgba(255,150,60,.9)';
      const crater = (cx, cy, cr) => { g.beginPath(); g.ellipse(cx, cy, cr, cr * .8, 0.5, 0, TAU); g.stroke(); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(cx + cr * .15, cy + cr * .15, cr * .8, cr * .62, 0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx, cy, cr, cr * .8, 0.5, 3.6, 5.3); g.lineWidth = full ? 6 : 3; g.strokeStyle = '#ffd08a'; g.stroke(); g.lineWidth = full ? 4 : 2.6; g.strokeStyle = 'rgba(255,150,60,.9)'; };
      if (full) { crater(r * .35, -r * .25, r * .26); crater(-r * .42, r * .2, r * .2); crater(r * .08, r * .52, r * .13);
        g.globalAlpha = .7; for (let q = 0; q < 6; q++) { const a = rnd() * TAU, d = r * (.3 + .4 * rnd()); g.beginPath(); g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a + .5) * (d + r * .18), Math.sin(a + .5) * (d + r * .18)); g.stroke(); } g.globalAlpha = 1;
        g.fillStyle = '#ffd08a'; for (let q = 0; q < 10; q++) { const a = rnd() * TAU, d = r * .8 * rnd(); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2.4, 0, TAU); g.fill(); } }
      else crater(r * .2, -r * .1, r * .28);
      g.beginPath(); g.arc(0, 0, r * .88, 3.5, 4.6); g.lineWidth = full ? 7 : 4; g.strokeStyle = '#ffe2b0'; g.stroke();
      g.restore();
    };
    /* meteor trail: tapered fire streaks behind the rock */
    g.save(); g.globalCompositeOperation = 'lighter';
    const ta = -0.9, tdx = Math.cos(ta), tdy = Math.sin(ta), tnx = -tdy, tny = tdx;
    for (const [len, wid, c, al] of [[520, MR * 0.95, '255,90,20', 0.42], [420, MR * 0.6, '255,150,50', 0.5], [300, MR * 0.3, '255,230,160', 0.55]]) {
      const ex = MX + tdx * len, ey = MY + tdy * len, tg2 = g.createLinearGradient(MX, MY, ex, ey);
      tg2.addColorStop(0, 'rgba(' + c + ',' + al + ')'); tg2.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = tg2; g.shadowColor = 'rgba(' + c + ',' + al + ')'; g.shadowBlur = 40 * px; g.beginPath(); g.moveTo(MX + tnx * wid, MY + tny * wid);
      g.quadraticCurveTo(MX + tdx * len * 0.5 + tnx * wid * 0.45, MY + tdy * len * 0.5 + tny * wid * 0.45, ex, ey);
      g.quadraticCurveTo(MX + tdx * len * 0.5 - tnx * wid * 0.45, MY + tdy * len * 0.5 - tny * wid * 0.45, MX - tnx * wid, MY - tny * wid); g.closePath(); g.fill();
    }
    g.restore();
    /* bolts in flight from each barrel */
    const bolt = (x0, y0, x1, y1, w) => {
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const bg = g.createLinearGradient(x0, y0, x1, y1); bg.addColorStop(0, 'rgba(' + CY + ',0)'); bg.addColorStop(0.75, 'rgba(' + CY + ',.7)'); bg.addColorStop(1, 'rgba(' + CY + ',1)');
      g.strokeStyle = bg; g.shadowColor = '#00f0ff'; g.shadowBlur = 22 * px; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.shadowBlur = 0; const wg = g.createLinearGradient(x0, y0, x1, y1); wg.addColorStop(0.4, 'rgba(255,255,255,0)'); wg.addColorStop(1, 'rgba(255,255,255,1)');
      g.strokeStyle = wg; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
    };
    /* bolts in flight: three parallel barrels converging on the meteor */
    for (const b of BAR) {
      const dx = HX - b.tx, dy = HY - b.ty, L2 = Math.hypot(dx, dy), ux = dx / L2, uy = dy / L2;
      for (const [d0, d1] of [[15, 85], [130, 200], [245, 310]]) bolt(b.tx + ux * d0, b.ty + uy * d0, b.tx + ux * d1, b.ty + uy * d1, 13);
    }
    rockShape(205, 175, 46, 0.8, 21, false);
    rockShape(860, 470, 30, 2.1, 33, false);
    rockShape(MX, MY, MR, 0.6, 5, true);
    /* impact burst where the stream meets the meteor */
    g.save(); g.globalCompositeOperation = 'lighter';
    const ib = g.createRadialGradient(HX, HY, 0, HX, HY, 120); ib.addColorStop(0, 'rgba(255,255,255,1)'); ib.addColorStop(0.18, 'rgba(160,250,255,.95)'); ib.addColorStop(0.45, 'rgba(255,160,60,.45)'); ib.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = ib; g.beginPath(); g.arc(HX, HY, 120, 0, TAU); g.fill();
    seed = 99; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.55 + rnd() * Math.PI * 1.3, d0 = 26 + rnd() * 20, d1 = d0 + 30 + rnd() * 60;
      g.strokeStyle = i % 3 ? 'rgba(255,210,120,.95)' : 'rgba(170,250,255,.95)'; g.shadowColor = '#ffb060'; g.shadowBlur = 12 * px; g.lineWidth = 4 + rnd() * 3;
      g.beginPath(); g.moveTo(HX + Math.cos(a) * d0, HY + Math.sin(a) * d0); g.lineTo(HX + Math.cos(a) * d1, HY + Math.sin(a) * d1); g.stroke();
    }
    g.restore();
    /* the turret (the game's own drawTurret, scaled up) */
    g.save(); g.translate(TX, TYp); g.scale(TS, TS); const s = TS * px, col = '#00f0ff';
    const neon = (blur, lw) => { g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = blur * s; g.lineWidth = lw; };
    g.globalCompositeOperation = 'lighter';
    const tg = g.createRadialGradient(0, 16, 0, 0, 16, 34); tg.addColorStop(0, 'rgba(' + CY + ',.55)'); tg.addColorStop(1, 'rgba(' + CY + ',0)'); g.fillStyle = tg; g.fillRect(-36, -4, 72, 50);
    g.globalCompositeOperation = 'source-over';
    /* dark plate so the turret reads against the aurora */
    g.save(); g.globalAlpha = 0.55; const pl = g.createRadialGradient(0, 4, 4, 0, 4, 40); pl.addColorStop(0, 'rgba(0,0,10,1)'); pl.addColorStop(1, 'rgba(0,0,10,0)'); g.fillStyle = pl; g.beginPath(); g.arc(0, 4, 40, 0, TAU); g.fill(); g.restore();
    for (const b of BAR) {
      g.save(); g.translate(b.o, 0); g.rotate(b.a);
      const bg = g.createLinearGradient(-4, 0, 4, 0); bg.addColorStop(0, '#2a3b46'); bg.addColorStop(.5, '#b9ccd8'); bg.addColorStop(1, '#2a3b46');
      neon(10, 1.4); g.fillStyle = bg; g.beginPath(); g.moveTo(-4.2, -4); g.lineTo(-2.6, -34); g.lineTo(2.6, -34); g.lineTo(4.2, -4); g.closePath(); g.fill(); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = 'rgba(' + CY + ',.8)'; g.lineWidth = 0.9; for (let v = 0; v < 3; v++) { const y = -12 - v * 7; g.beginPath(); g.moveTo(-3.2, y); g.lineTo(3.2, y); g.stroke(); }
      g.fillStyle = 'rgba(200,255,255,1)'; g.shadowColor = col; g.shadowBlur = 22 * s; g.beginPath(); g.arc(0, -34, 2.1, 0, TAU); g.fill();
      g.restore();
    }
    for (const sg of [-1, 1]) {
      const wg = g.createLinearGradient(0, -2, 0, 16); wg.addColorStop(0, '#7690a0'); wg.addColorStop(1, '#1b2831');
      neon(10, 1.6); g.fillStyle = wg; g.lineJoin = 'round'; g.beginPath(); g.moveTo(sg * 6, -1); g.lineTo(sg * 27, 13); g.lineTo(sg * 25, 18); g.lineTo(sg * 9, 15); g.closePath(); g.fill(); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = 'rgba(' + CY + ',.7)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(sg * 10, 6); g.lineTo(sg * 22, 13); g.stroke();
      g.fillStyle = 'rgb(' + CY + ')'; g.shadowColor = col; g.shadowBlur = 10 * s; g.beginPath(); g.arc(sg * 23, 15, 1.8, 0, TAU); g.fill();
    }
    const hg = g.createLinearGradient(0, -6, 0, 16); hg.addColorStop(0, '#a9c0cd'); hg.addColorStop(.5, '#3a4d59'); hg.addColorStop(1, '#16222a');
    neon(12, 1.8); g.fillStyle = hg; g.beginPath(); g.moveTo(-11, 16); g.lineTo(-13, 4); g.quadraticCurveTo(0, -14, 13, 4); g.lineTo(11, 16); g.closePath(); g.fill(); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, 2); g.quadraticCurveTo(-2, -7, 5, -4); g.stroke();
    const cg = g.createRadialGradient(0, 6, 0, 0, 6, 11); cg.addColorStop(0, 'rgba(255,255,255,1)'); cg.addColorStop(.35, 'rgba(' + CY + ',.95)'); cg.addColorStop(1, 'rgba(' + CY + ',0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = cg; g.beginPath(); g.arc(0, 6, 11, 0, TAU); g.fill();
    g.restore();
  }
  g.restore();
}

function png(S, opts, round) {
  const c = createCanvas(S, S), g = c.getContext('2d'); g.patternQuality = 'best'; g.quality = 'best'; g.antialias = 'subpixel';
  if (round) { g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, TAU); g.clip(); }
  scene(g, S, opts); return c.toBuffer('image/png', { compressionLevel: 9 });
}
const w = (f, b) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); console.log(path.relative(ROOT, f), b.length); };

/* site / PWA */
w(path.join(ROOT, 'icon-180.png'), png(180, {}));
w(path.join(ROOT, 'icon-192.png'), png(192, {}));
w(path.join(ROOT, 'icon-512.png'), png(512, {}));
w(path.join(ROOT, 'icon-maskable-512.png'), png(512, { k: 0.8 }));
/* Android launcher: legacy square + round, and adaptive layers (108dp canvas, 72dp visible: inset 2/3) */
const RES = path.join(ROOT, 'android-wrapper', 'icons', 'res');
for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  w(path.join(RES, 'mipmap-' + d, 'ic_launcher.png'), png(s, {}));
  w(path.join(RES, 'mipmap-' + d, 'ic_launcher_round.png'), png(s, {}, true));
  const a = s * 108 / 48;
  w(path.join(RES, 'mipmap-' + d, 'ic_launcher_background.png'), png(a, { fg: false, k: 2 / 3 }));
  w(path.join(RES, 'mipmap-' + d, 'ic_launcher_foreground.png'), png(a, { bg: false, k: 2 / 3 }));
}
const xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
w(path.join(RES, 'mipmap-anydpi-v26', 'ic_launcher.xml'), Buffer.from(xml));
w(path.join(RES, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), Buffer.from(xml));
