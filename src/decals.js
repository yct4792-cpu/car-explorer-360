/* Painted-on detail: lamps, grilles, plates, window outlines. Drawn on canvases and mapped onto the body. */
import * as THREE from 'three';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (c, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const path = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); };

/* FW x FH canvas covers the full width of the car and the lower FB of its height */
const FW = 1024, FH = 640;
export const FB = .82;

export function faceTexture(ops, W, H) {
  const [c, x] = canvas(FW, FH), [g, y] = canvas(FW, FH);
  y.fillStyle = '#000'; y.fillRect(0, 0, FW, FH);
  const X = (a, s) => (.5 + s * a / 2) * FW, Y = b => (1 - b / FB) * FH;
  const mx = FW / W, my = FH / (FB * H);           // pixels per metre
  const lampSpots = [];
  const mirrored = p => [-1, 1].map(s => p.map(([a, b]) => [X(a, s), Y(b)]));
  /* a centre shape is given as its right half and drawn as one piece */
  const whole = p => [...p.map(([a, b]) => [X(a, 1), Y(b)]), ...p.slice().reverse().map(([a, b]) => [X(a, -1), Y(b)])];
  const shapes = p => p.some(([a]) => a === 0) ? [whole(p)] : mirrored(p);
  const box = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const centre = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const lensDot = (ctx, cx, cy, rx, ry, inner, outer) => { const gr = ctx.createRadialGradient(cx - rx * .25, cy - ry * .3, 1, cx, cy, Math.max(rx, ry)); gr.addColorStop(0, inner); gr.addColorStop(1, outer); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  for (const o of ops) {
    x.lineJoin = x.lineCap = y.lineCap = y.lineJoin = 'round';
    if (o.t === 'poly') for (const s of shapes(o.p)) { path(x, s); x.closePath(); x.fillStyle = o.fill; x.fill(); }
    else if (o.t === 'line') for (const s of mirrored(o.p)) { path(x, s); x.strokeStyle = o.color; x.lineWidth = o.w; x.stroke(); }
    else if (o.t === 'grille') for (const s of shapes(o.p)) {
      path(x, s); x.closePath(); x.fillStyle = '#0b0c0e'; x.fill();
      x.save(); x.clip();
      const [l, t, r, b] = box(s);
      if (o.pattern === 'mesh') { x.strokeStyle = '#34383e'; x.lineWidth = 3; const h = b - t; for (let k = l - h; k < r + h; k += 17) { x.beginPath(); x.moveTo(k, t); x.lineTo(k + h, b); x.stroke(); x.beginPath(); x.moveTo(k + h, t); x.lineTo(k, b); x.stroke(); } }
      if (o.pattern === 'dots') { x.fillStyle = '#4b5159'; for (let j = t + 8, row = 0; j < b; j += 14, row++) for (let k = l + (row % 2) * 9; k < r; k += 18) { x.beginPath(); x.ellipse(k, j, 4.5, 3, 0, 0, Math.PI * 2); x.fill(); } }
      if (o.pattern === 'slats') { const n = Math.max(2, Math.round((b - t) / 22)); for (let i = 1; i <= n; i++) { const j = t + (b - t) * i / (n + 1); x.fillStyle = o.frame === 'black' ? '#3c4046' : '#cfd6dc'; x.fillRect(l, j - 3, r - l, 6); } }
      if (o.pattern === 'vslats') { for (let k = l + 10; k < r; k += 17) { x.fillStyle = o.frame === 'black' ? '#3c4046' : '#cfd6dc'; x.fillRect(k - 3, t, 6, b - t); } }
      if (o.pattern === 'jeep') { const n = 7, w = r - l, h = b - t; x.fillStyle = '#e9ecef'; x.globalAlpha = .12; x.fillRect(l, t, w, h); x.globalAlpha = 1; for (let i = 0; i < n; i++) { const k = l + w * (i + .5) / n; x.fillStyle = '#050506'; x.strokeStyle = '#d5dbe0'; x.lineWidth = 4; x.beginPath(); x.roundRect(k - w / n * .3, t + h * .08, w / n * .6, h * .84, 10); x.fill(); x.stroke(); } }
      if (o.pattern === 'jimny') { const w = r - l, h = b - t; for (let i = 0; i < 5; i++) { const k = l + w * (.34 + .08 * i); x.fillStyle = '#44484f'; x.fillRect(k - 8, t + h * .14, 16, h * .72); } }
      x.restore();
      if (o.frame === 'chrome') { path(x, s); x.closePath(); x.strokeStyle = '#dde3e8'; x.lineWidth = 8; x.stroke(); }
      else { path(x, s); x.closePath(); x.strokeStyle = '#191b1e'; x.lineWidth = 6; x.stroke(); }
    }
    else if (o.t === 'head') for (const s of mirrored(o.p)) {
      const [l, t, r, b] = box(s), [cx, cy] = centre(s), h = b - t;
      path(x, s); x.closePath();
      const gr = x.createLinearGradient(l, t, r, b); gr.addColorStop(0, '#2b3036'); gr.addColorStop(.45, '#aeb9c4'); gr.addColorStop(1, '#4b535c');
      x.fillStyle = gr; x.fill();
      x.save(); x.clip();
      for (const k of [.34, .68]) { const px = l + (r - l) * k, pr = Math.min(h * .27, (r - l) * .13); lensDot(x, px, cy, pr * 1.25, pr * 1.25, '#d9e2ea', '#5a646e'); lensDot(x, px, cy, pr * .7, pr * .7, '#ffffff', '#6f8399'); }
      x.strokeStyle = '#ffffff'; x.lineWidth = 4; path(x, [s[0], s[1]]); x.stroke();
      x.restore();
      path(x, s); x.closePath(); x.strokeStyle = '#1d2024'; x.lineWidth = 6; x.stroke();
      path(y, s); y.closePath(); y.fillStyle = '#8f8c80'; y.fill();
      for (const k of [.34, .68]) lensDot(y, l + (r - l) * k, cy, h * .3, h * .3, '#fff', '#aaa');
      lampSpots.push([cx / FW, cy / FH]);
    }
    else if (o.t === 'round') for (const s of [-1, 1]) {
      const cx = X(o.a, s), cy = Y(o.b), rx = o.r * mx, ry = o.r * my;
      x.fillStyle = '#e1e6eb'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
      lensDot(x, cx, cy, rx * .82, ry * .82, '#eef3f8', '#4f5a66');
      lensDot(x, cx, cy, rx * .36, ry * .36, '#ffffff', '#8b9cad');
      x.strokeStyle = 'rgba(40,46,52,.55)'; x.lineWidth = 2;
      for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(cx + k * rx * .2, cy - ry * .7); x.lineTo(cx + k * rx * .2, cy + ry * .7); x.stroke(); }
      lensDot(y, cx, cy, rx * .82, ry * .82, '#fff', '#999');
      lampSpots.push([cx / FW, cy / FH]);
    }
    else if (o.t === 'tail') for (const s of shapes(o.p)) {
      const [l, t, r, b] = box(s), [cx, cy] = centre(s);
      path(x, s); x.closePath();
      const gr = x.createLinearGradient(0, t, 0, b); gr.addColorStop(0, '#d8222b'); gr.addColorStop(.5, '#8d0b13'); gr.addColorStop(1, '#b3141c');
      x.fillStyle = gr; x.fill();
      x.save(); x.clip(); x.strokeStyle = '#ff6a5a'; x.lineWidth = Math.max(4, (b - t) * .14); path(x, s); x.closePath(); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 3; x.beginPath(); x.moveTo(l, t + (b - t) * .3); x.lineTo(r, t + (b - t) * .3); x.stroke(); x.restore();
      path(x, s); x.closePath(); x.strokeStyle = '#26080a'; x.lineWidth = 4; x.stroke();
      path(y, s); y.closePath(); y.fillStyle = '#b01010'; y.fill();
      lampSpots.push(...(s.length && r - l > FW * .4 ? [[.2, cy / FH], [.8, cy / FH]] : [[cx / FW, cy / FH]]));
    }
    else if (o.t === 'lens') for (const s of (o.a ? [-1, 1] : [1])) {
      const cx = X(o.a, s), cy = Y(o.b), rx = o.r * mx, ry = o.r * my;
      x.fillStyle = '#c9cfd5'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
      lensDot(x, cx, cy, rx * .78, ry * .78, o.color, /^#(777|888|999)/.test(o.color) ? '#0c0c0e' : o.color);
      if (o.color === '#c4161c') lensDot(y, cx, cy, rx * .78, ry * .78, '#e01818', '#801010');
    }
    else if (o.t === 'fog') for (const s of [-1, 1]) {
      const cx = X(o.a, s), cy = Y(o.b); lensDot(x, cx, cy, o.r * mx * 1.2, o.r * my * 1.2, '#c9d0d8', '#30353b'); lensDot(x, cx, cy, o.r * mx * .7, o.r * my * .7, '#ffffff', '#8794a3');
    }
    else if (o.t === 'badge') { const cy = Y(o.b); lensDot(x, FW / 2, cy, o.r * mx, o.r * my, '#ffffff', '#8b949e'); lensDot(x, FW / 2, cy, o.r * mx * .68, o.r * my * .68, '#4b5560', '#1b2026'); x.strokeStyle = '#e8edf2'; x.lineWidth = 3; x.beginPath(); x.ellipse(FW / 2, cy, o.r * mx, o.r * my, 0, 0, Math.PI * 2); x.stroke(); }
    else if (o.t === 'plate') {
      const w = .42 * mx, h = .11 * my, px = FW / 2 - w / 2, py = Y(o.b) - h / 2;
      x.fillStyle = o.dark ? '#0d0e10' : '#f4f4f0'; x.beginPath(); x.roundRect(px, py, w, h, 6); x.fill();
      x.strokeStyle = o.dark ? '#d9dde1' : '#4a4e53'; x.lineWidth = 3; x.stroke();
      x.fillStyle = o.dark ? '#f2f2f2' : '#1c1d20'; x.font = `bold ${Math.round(h * .62)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CAR 360', FW / 2, py + h / 2 + 1);
    }
  }
  return {map: texture(c), glow: texture(g), spots: lampSpots};
}

/* windows and side detail share one canvas layout: u along the car, b up it */
const SW = 1024, SH = 512;
const SX = u => u * SW, SY = b => (1 - b) * SH;

export function windowTextures(P, design) {
  const prof = P.prof;
  const [mask, m] = canvas(SW, SH), [inv, v] = canvas(SW, SH), [trim, t] = canvas(SW, SH);
  /* the glass can never poke out above the roof or drop below the waist */
  const limit = [];
  const a = Math.min(prof.win0, prof.rw0 ?? prof.win0), b = prof.ws1;
  const N = 60;
  for (let i = 0; i <= N; i++) { const u = a + (b - a) * i / N; limit.push([SX(u), SY(Math.max(prof.belt(u) + .005, prof.top(u) - .058))]); }
  for (let i = N; i >= 0; i--) { const u = a + (b - a) * i / N; limit.push([SX(u), SY(Math.min(prof.belt(u) + .012, prof.top(u) - .058))]); }
  let shape = design.win;
  if (!shape) {
    const lo = prof.win0, hi = prof.ws1 - .02;
    shape = [];
    for (let i = 0; i <= 10; i++) { const u = lo + (hi - lo) * i / 10; shape.push([u, prof.belt(u) + .025]); }
    for (let i = 10; i >= 0; i--) { const u = lo + .025 + (hi - lo - .025) * i / 10; shape.push([u, Math.max(prof.belt(u) + .03, prof.top(u) - .075)]); }
  }
  const pts = shape.map(([u, h]) => [SX(u), SY(h)]);
  const split = design.split || (prof.doors === 2 ? [prof.bX] : [prof.bX, prof.cX]);
  m.fillStyle = '#000'; m.fillRect(0, 0, SW, SH);
  v.fillStyle = '#fff'; v.fillRect(0, 0, SW, SH);
  for (const [ctx, color] of [[m, '#fff'], [v, '#000']]) {
    ctx.save(); path(ctx, limit); ctx.closePath(); ctx.clip(); path(ctx, pts); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  t.lineJoin = 'round';
  t.save(); path(t, limit); t.closePath(); t.clip();
  t.save(); path(t, pts); t.closePath(); t.clip();
  t.strokeStyle = '#0c0d0f'; t.lineWidth = 11; for (const u of split) { if (u == null) continue; t.beginPath(); t.moveTo(SX(u + .004), SY(0)); t.lineTo(SX(u - .014), SY(1)); t.stroke(); }
  t.restore();
  path(t, pts); t.closePath(); t.strokeStyle = '#0c0d0f'; t.lineWidth = 11; t.stroke();
  if (design.surround === 'chrome') { path(t, pts); t.closePath(); t.strokeStyle = '#e4e9ee'; t.lineWidth = 5; t.stroke(); }
  t.restore();
  /* the chrome or black edge also shows where the outline runs along the clip */
  t.save(); path(t, pts); t.closePath(); t.clip(); path(t, limit); t.closePath(); t.strokeStyle = design.surround === 'chrome' ? '#e4e9ee' : '#0c0d0f'; t.lineWidth = design.surround === 'chrome' ? 7 : 10; t.stroke(); t.restore();
  return {mask: texture(mask, false), inv: texture(inv, false), trim: texture(trim)};
}

export function sideTexture(ops) {
  const [c, x] = canvas(SW, SH);
  x.lineJoin = x.lineCap = 'round';
  for (const o of ops) {
    path(x, o.p.map(([u, b]) => [SX(u), SY(b)]));
    if (o.fill) { x.closePath(); x.fillStyle = o.fill; x.fill(); }
    if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = o.w || 5; x.stroke(); }
  }
  return texture(c);
}
