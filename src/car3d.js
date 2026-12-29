/* Car Explorer 360: procedural 3D car illustrations (three.js). Axes: +x front, +y up, +z the car's right. */
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {PROFILES, profileFor} from './profiles.js';
import {designFor} from './shapes.js';
import {faceTexture, windowTextures, sideTexture, FB} from './decals.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- materials ---------- */
function materials(paint) {
  return {
    paint: new THREE.MeshPhysicalMaterial({color: paint, metalness: .22, roughness: .34, envMapIntensity: .55, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide}),
    glass: new THREE.MeshPhysicalMaterial({color: 0x3d5566, metalness: 0, roughness: .03, transparent: true, opacity: .46, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6}),
    trim: new THREE.MeshStandardMaterial({color: 0x15171a, roughness: .7, metalness: .1, side: THREE.DoubleSide}),
    liner: new THREE.MeshStandardMaterial({color: 0x222427, roughness: .95, side: THREE.DoubleSide}),
    chrome: new THREE.MeshStandardMaterial({color: 0xf2f4f6, metalness: 1, roughness: .08}),
    tyre: new THREE.MeshStandardMaterial({color: 0x17181a, roughness: .92}),
    rim: new THREE.MeshStandardMaterial({color: 0xc9ced4, metalness: .95, roughness: .28}),
    seat: new THREE.MeshStandardMaterial({color: 0x6b4a35, roughness: .75}),
    dash: new THREE.MeshStandardMaterial({color: 0x2b2e33, roughness: .65}),
    head: new THREE.MeshStandardMaterial({color: 0xf4f8ff, emissive: 0xfff4d6, emissiveIntensity: 0, roughness: .15, metalness: .3}),
    tail: new THREE.MeshStandardMaterial({color: 0xa90f17, emissive: 0xff1a1a, emissiveIntensity: .05, roughness: .25}),
    amber: new THREE.MeshStandardMaterial({color: 0xd97a00, emissive: 0xff9100, emissiveIntensity: .05, roughness: .3}),
    plate: new THREE.MeshStandardMaterial({color: 0xf5f5f2, roughness: .5})
  };
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
function rbox(w, h, d, r, mat, x, y, z, p) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001);
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(s, {depth: Math.max(.001, d - 2 * r * .5), bevelEnabled: true, bevelThickness: r * .5, bevelSize: 0, bevelSegments: 3, curveSegments: 6});
  g.center();
  return mesh(g, mat, x, y, z, p);
}
const cyl = (r, h, mat, x, y, z, p, axis = 'y', seg = 28) => {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2);
  return mesh(g, mat, x, y, z, p);
};

/* ---------- the body shell ---------- */
function makeShell(P) {
  const {L, W, H, g, R, xf, xr, prof} = P;
  const xAt = u => -L / 2 + u * L;
  const top = u => prof.top(u) * H, belt = u => prof.belt(u) * H;
  const arch = x => {
    let y = g;
    for (const xc of [xf, xr]) { const d = Math.abs(x - xc), ra = R + .065; if (d < ra) y = Math.max(y, R + Math.sqrt(ra * ra - d * d)); }
    return y;
  };
  /* stations, denser near the ends and the arches */
  const us = new Set();
  for (let i = 0; i <= 96; i++) us.add(i / 96);
  [.004, .012, .022, .988, .996, .978].forEach(u => us.add(u));
  for (const xc of [xf, xr]) for (const d of [-R - .065, -R - .03, R + .03, R + .065]) us.add(clamp((xc + d + L / 2) / L, 0, 1));
  [prof.aX, prof.bX, prof.cX, prof.ws0, prof.ws1, prof.rw0, prof.rw1].forEach(u => { if (u > 0 && u < 1) us.add(u); });
  const stations = [...us].sort((a, b) => a - b).filter((u, i, a) => !i || u - a[i - 1] > .0025);
  const half = u => {
    const e = Math.max(0, Math.abs(2 * u - 1) - prof.round) / (1 - prof.round);
    const w = W / 2 * P.bodyW * (1 - prof.taper * e * e);
    const x = xAt(u);
    let t = top(u);
    const end = Math.min(u, 1 - u);
    if (end < .025) t -= (1 - end / .025) ** 2 * H * .05;
    const ar = arch(x) > g ? arch(x) + .05 : 0;      // fenders must clear the tyres
    const bot = Math.min(arch(x), Math.max(t, ar) - .06);
    const bl = Math.min(belt(u), t - .035);
    const k = clamp((t - bl - .06) / .22, 0, 1);          // 0: bonnet or boot, 1: glasshouse
    const mid = (a, b) => lerp(a, b, k);
    const pts = [
      [bot, w * .9], [bot + (bl - bot) * .1, w * .975], [bot + (bl - bot) * .55, w], [bl - (bl - bot) * .08, w * .985], [bl, w * .93],
      [mid(lerp(bl, t, .55), lerp(bl, t, .82)), w * mid(.885, prof.tumble + .06)],
      [mid(lerp(bl, t, .9), t - .035), w * mid(.78, prof.tumble)],
      [mid(t + .006, t - .004), w * mid(.45, prof.tumble * .68)],
      [t + .012, 0]
    ];
    if (ar) for (let j = 2; j <= 6; j++) pts[j][0] = Math.max(pts[j][0], ar - [0, 0, .09, .05, 0, -.01, -.02][j]);
    return {x, pts, k};
  };
  const S = stations.map(half);
  const NJ = 17;
  const grid = S.map(s => {
    const ring = [];
    for (let j = 0; j < 9; j++) ring.push(V(s.x, s.pts[j][0], -s.pts[j][1]));
    for (let j = 7; j >= 0; j--) ring.push(V(s.x, s.pts[j][0], s.pts[j][1]));
    return ring;
  });
  /* seen from above, the corners of the nose and tail are drawn back */
  const smooth = t => t * t * (3 - 2 * t);
  grid.forEach((ring, i) => {
    const u = stations[i], ef = u > .85 ? smooth((u - .85) / .15) : 0, er = u < .15 ? smooth((.15 - u) / .15) : 0;
    ring.forEach(p => { const zz = (p.z / (W / 2)) ** 2; p.x += (er * P.bowR - ef * P.bowF) * zz; });
  });
  /* smooth normals over the whole grid so separate panels show no seams */
  const normals = grid.map((ring, i) => ring.map((p, j) => {
    const a = grid[Math.max(0, i - 1)][j], b = grid[Math.min(grid.length - 1, i + 1)][j];
    const c = ring[Math.max(0, j - 1)], d = ring[Math.min(NJ - 1, j + 1)];
    const n = new THREE.Vector3().subVectors(d, c).cross(new THREE.Vector3().subVectors(b, a)).normalize();
    const out = V(p.x * .3, p.y - H * .45, p.z);
    if (n.dot(out) < 0) n.negate();
    return n;
  }));
  return {stations, S, grid, normals, top, belt, xAt, NJ};
}

/* which panel and which material a quad belongs to; k = half-ring segment 0 (sill) .. 7 (centre) */
function classify(P, u, k, side, glassK) {
  const p = P.prof;
  const two = p.doors === 2;
  const inWS = u >= p.ws0 && u <= p.ws1, inRW = p.rw0 != null && u >= p.rw0 && u <= p.rw1;
  const glassy = glassK > .35;
  let panel = 'body', mat = 'paint';
  const doorF = u >= p.bX && u < p.aX, doorR = !two && u >= p.cX && u < p.bX;
  if (p.bed && u < p.bed && k >= 5) return null;                         // open load bed
  if (p.open && u > p.open[0] && u < p.open[1] && k >= 5) return null;   // open cockpit
  if (k <= 5 && (doorF || doorR)) panel = (doorF ? 'doorF' : 'doorR') + (side < 0 ? 'L' : 'R');
  if (k >= 5 && u > p.ws1 && u < p.hood1) panel = 'bonnet';
  if (p.tail === 'boot' && k >= 5 && u > .025 && u < p.boot1) panel = 'boot';
  if (p.tail === 'gate' && k >= 3 && u < p.gate1 && !(k < 5 && u > p.cX - .02)) panel = 'boot';
  if (glassy && k >= 6 && (inWS || inRW)) mat = 'glass';
  /* the side windows' outline is painted on, so it can follow the real car's */
  if ((k === 4 || k === 5) && glassK > .12 && !p.open && u > Math.min(p.win0, p.rw0 ?? p.win0) - .02 && u < p.ws1 + .012) mat = 'win';
  if (mat === 'paint' && P.design.roof && k >= 6 && glassK > .6 && u > (p.rw0 ?? 0) - .01 && u < p.ws0 + .02) mat = 'roof';
  if (k === 0) mat = 'trim';
  return {panel, mat};
}

function quadGeometry(list, shell, {uv, off = 0} = {}) {
  const pos = [], nor = [], tex = [], e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const [i, j] of list) {
    for (const tri of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) {
      /* wind each triangle to face the same way as its normals, or lighting turns inside out */
      const [a, b, c] = tri.map(([x, y]) => shell.grid[x][y]);
      e1.subVectors(b, a).cross(e2.subVectors(c, a));
      const sum = tri.reduce((s, [x, y]) => s.add(shell.normals[x][y]), new THREE.Vector3());
      if (e1.dot(sum) < 0) tri.reverse();
      for (const [x, y] of tri) { const p = shell.grid[x][y], n = shell.normals[x][y]; pos.push(p.x + n.x * off, p.y + n.y * off, p.z + n.z * off); nor.push(n.x, n.y, n.z); if (uv) tex.push(...uv(p)); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  return g;
}
/* the flat-ish face at each end, curved to match the body seen from above */
function makeCap(ring, normals, dir, P) {
  const loop = [...ring], norms = [...normals];
  const a = ring[ring.length - 1], b = ring[0];
  for (let i = 1; i < 8; i++) { loop.push(a.clone().lerp(b, i / 8)); norms.push(V(dir, -.3, 0)); }
  const ys = loop.map(p => p.y), cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const x0 = dir * P.L / 2, bow = dir > 0 ? P.bowF : P.bowR;
  const levels = [0, .3, .55, .78, .92, 1], n = loop.length, pos = [], idx = [];
  for (const k of levels) for (const p of loop) {
    const y = cy + (p.y - cy) * k, z = p.z * k;
    pos.push(k === 1 ? p.x : x0 - dir * bow * (z / (P.W / 2)) ** 2 + dir * .035 * (1 - k * k), y, z);
  }
  for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < n; i++) {
    const p = l * n + i, q = l * n + (i + 1) % n, r = p + n, t = q + n;
    if (l) idx.push(p, q, t);
    idx.push(p, t, r);
  }
  const full = new THREE.BufferGeometry();
  full.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  full.setIndex(idx); full.computeVertexNormals();
  const nor = full.attributes.normal;
  let sum = 0; for (let i = 0; i < nor.count; i++) sum += nor.getX(i);
  if (sum * dir < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; full.setIndex(idx); full.computeVertexNormals(); }
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const at = (levels.length - 1) * n + i; v.fromBufferAttribute(full.attributes.normal, at).add(norms[i].clone().normalize()).normalize(); full.attributes.normal.setXYZ(at, v.x, v.y, v.z); }
  full.dispose();
  return {pos, idx, nor: full.attributes.normal.array};
}
/* part of a cap (the triangles that pass the test), pushed out by off for painted-on layers */
function capPart(cap, dir, test, off = 0, uv) {
  const pos = [], nor = [], tex = [];
  for (let i = 0; i < cap.idx.length; i += 3) {
    const tri = cap.idx.slice(i, i + 3);
    if (test && !test(tri.reduce((s, j) => s + cap.pos[j * 3 + 1], 0) / 3)) continue;
    for (const j of tri) {
      const x = cap.pos[j * 3] + dir * off, y = cap.pos[j * 3 + 1], z = cap.pos[j * 3 + 2];
      pos.push(x, y, z); nor.push(cap.nor[j * 3], cap.nor[j * 3 + 1], cap.nor[j * 3 + 2]); if (uv) tex.push(...uv({x, y, z}));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  return g;
}
/* ---------- wheels ---------- */
function spoke(r0, r1, w0, w1, depth, mat, z, parent, angle) {
  const sh = new THREE.Shape(); sh.moveTo(-w0 / 2, r0); sh.lineTo(w0 / 2, r0); sh.lineTo(w1 / 2, r1); sh.lineTo(-w1 / 2, r1); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelThickness: .006, bevelSize: .004, bevelSegments: 2});
  const m = mesh(g, mat, 0, 0, z, parent); m.rotation.z = angle; return m;
}
/* a rounded mudguard: half an egg, cut away underneath to clear its wheel */
function fender(cx, cy, cz, a, b, c, wx, R) {
  const nx = 40, nz = 18, pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const t = -Math.cos(Math.PI * i / nx), x = cx + a * t, k = Math.sqrt(Math.max(0, 1 - t * t));
    const d = x - wx, ra = R + .05;
    const low = Math.min(cy + b * k, Math.max(cy, Math.abs(d) < ra ? R + Math.sqrt(ra * ra - d * d) : cy));
    for (let j = 0; j <= nz; j++) { const f = -Math.PI / 2 + Math.PI * j / nz; pos.push(x, low + Math.max(0, cy + b * k - low) * Math.cos(f), cz + c * k * Math.sin(f)); }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = i * (nz + 1) + j, q = p + nz + 1; idx.push(p, p + 1, q + 1, p, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function makeWheel(R, tw, M, style, white) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const rimR = R * (style === 'wire' ? .74 : style === 'steel' ? .62 : style === 'hubcap' ? .64 : .72);
  const prof = [[rimR, -tw / 2 + .02], [R - .05, -tw / 2], [R - .012, -tw / 2 + .025], [R, -tw / 2 + .06], [R, tw / 2 - .06], [R - .012, tw / 2 - .025], [R - .05, tw / 2], [rimR, tw / 2 - .02]].map(([a, b]) => new THREE.Vector2(a, b));
  const tg = new THREE.LatheGeometry(prof, 48); tg.rotateX(Math.PI / 2);
  mesh(tg, M.tyre, 0, 0, 0, spin);
  for (const off of [-.045, 0, .045]) mesh(new THREE.TorusGeometry(R - .001, .006, 6, 48), M.liner, 0, 0, off, spin);
  const barrel = new THREE.CylinderGeometry(rimR, rimR, tw - .05, 40, 1, true); barrel.rotateX(Math.PI / 2);
  mesh(barrel, new THREE.MeshStandardMaterial({color: 0x50555b, metalness: .9, roughness: .45, side: THREE.DoubleSide}), 0, 0, 0, spin);
  const face = tw / 2 - .045;
  cyl(rimR - .02, .012, M.liner, 0, 0, face - .045, spin, 'z', 40);
  mesh(new THREE.TorusGeometry(rimR - .008, .016, 10, 56), style === 'hubcap' || style === 'wire' ? M.chrome : M.rim, 0, 0, tw / 2 - .015, spin);
  if (white) mesh(new THREE.RingGeometry(rimR + .012, rimR + .05, 56), M.plate, 0, 0, tw / 2 + .001, spin);
  const turn = i => i * Math.PI * 2, r1 = rimR - .018;
  if (style === 'alloy5') for (let i = 0; i < 5; i++) spoke(rimR * .18, r1, rimR * .2, rimR * .38, .018, M.rim, face - .01, spin, turn(i / 5));
  else if (style === 'twin5') for (let i = 0; i < 5; i++) for (const d of [-.028, .028]) spoke(rimR * .18, r1, rimR * .1, rimR * .12, .018, M.rim, face - .01, spin, turn(i / 5 + d));
  else if (style === 'multi') for (let i = 0; i < 12; i++) spoke(rimR * .18, r1, rimR * .07, rimR * .12, .016, M.rim, face - .01, spin, turn(i / 12));
  else if (style === 'aero') { mesh(new THREE.RingGeometry(rimR * .2, r1, 48), M.rim, 0, 0, face, spin); for (let i = 0; i < 5; i++) spoke(rimR * .4, rimR * .9, rimR * .12, rimR * .34, .006, M.trim, face + .002, spin, turn(i / 5)); }
  else if (style === 'steel') { mesh(new THREE.RingGeometry(rimR * .2, r1, 48), M.rim, 0, 0, face, spin); for (let i = 0; i < 8; i++) { const a = turn(i / 8); cyl(rimR * .12, .012, M.liner, Math.sin(a) * rimR * .66, Math.cos(a) * rimR * .66, face + .002, spin, 'z', 16); } }
  else if (style === 'hubcap') { mesh(new THREE.RingGeometry(rimR * .5, r1, 48), M.rim, 0, 0, face, spin); const cap = mesh(new THREE.SphereGeometry(rimR * .9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 5), M.chrome, 0, 0, face - rimR * .9 * Math.cos(Math.PI / 5) + .01, spin); cap.rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = turn(i / 10); cyl(rimR * .06, .012, M.liner, Math.sin(a) * rimR * .72, Math.cos(a) * rimR * .72, face + .002, spin, 'z', 10); } }
  else for (let i = 0; i < 24; i++) { const s = box(.006, r1, .006, M.chrome, 0, 0, 0, spin); const a = turn(i / 24), lean = i % 2 ? .32 : -.32; s.position.set(Math.sin(a) * r1 / 2, Math.cos(a) * r1 / 2, face - .01 + (i % 2) * .02); s.rotation.z = -a + lean; }
  cyl(rimR * .2, .045, style === 'alloy5' || style === 'twin5' || style === 'multi' ? M.rim : M.chrome, 0, 0, face, spin, 'z');
  if (style !== 'hubcap') { cyl(rimR * .09, .02, M.trim, 0, 0, face + .025, spin, 'z', 16); }
  return {group: g, spin, rimR};
}

/* ---------- interior ---------- */
function gaugeTexture(ev) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d');
  x.fillStyle = '#0b0d11'; x.fillRect(0, 0, 512, 200);
  const dial = (cx, label, max) => {
    x.strokeStyle = '#d7dbe2'; x.lineWidth = 4; x.beginPath(); x.arc(cx, 112, 74, Math.PI * .8, Math.PI * 2.2); x.stroke();
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (.8 + 1.4 * i / 8); x.beginPath(); x.moveTo(cx + Math.cos(a) * 62, 112 + Math.sin(a) * 62); x.lineTo(cx + Math.cos(a) * 72, 112 + Math.sin(a) * 72); x.stroke(); }
    x.strokeStyle = '#ff5b3a'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, 112); x.lineTo(cx - 40, 140); x.stroke();
    x.fillStyle = '#d7dbe2'; x.font = '22px sans-serif'; x.textAlign = 'center'; x.fillText(label, cx, 150); x.fillText(max, cx, 86);
  };
  dial(130, 'km/h', ''); dial(382, ev ? 'kW' : 'rpm', '');
  return new THREE.CanvasTexture(c);
}
function makeInterior(P, M, rhd) {
  const g = new THREE.Group(), {L, W, H, prof} = P;
  const xAt = u => -L / 2 + u * L;
  const floorY = P.g + .06, belt = prof.belt(.5) * H, top = prof.top((prof.ws0 + prof.bX) / 2) * H;
  const inW = W * .8;
  const dashX = xAt(prof.ws1) - .2;
  const seatX = clamp(xAt(prof.bX) + .28, -L / 2 + .7, dashX - .72);
  const seatY = floorY + Math.min(.26, (belt - floorY) * .45);
  box(dashX - xAt(prof.cX) + .2, .04, inW, M.liner, (dashX + xAt(prof.cX)) / 2, floorY, 0, g);
  const dz = (rhd ? 1 : -1) * W * .21;
  const seat = (x, z, w) => {
    rbox(.5, .14, w, .05, M.seat, x, seatY, z, g);
    const back = rbox(.14, Math.min(.62, top - seatY - .22), w, .06, M.seat, x - .28, seatY + Math.min(.62, top - seatY - .22) / 2, z, g);
    back.rotation.z = .18;
    if (top - seatY > .8) rbox(.11, .18, w * .5, .04, M.seat, x - .36, seatY + .68, z, g);
    for (const s of [-1, 1]) rbox(.46, .09, .07, .03, M.seat, x, seatY + .08, z + s * (w / 2 - .02), g);
    box(.34, Math.max(.02, seatY - floorY - .07), w * .6, M.dash, x, (seatY + floorY - .07) / 2, z, g);
  };
  seat(seatX, dz, W * .28); seat(seatX, -dz, W * .28);
  const backX = seatX - .85;
  if (prof.doors === 4 && backX > xAt(prof.cX) - .25) seat(backX, 0, inW * .82);
  if (prof.third) seat(backX - .75, 0, inW * .75);
  const dashY = Math.min(belt - .03, seatY + .42, prof.top((dashX + L / 2) / L) * H - .14);
  rbox(.34, .2, inW, .07, M.dash, dashX, dashY - .05, 0, g);
  rbox(.2, .06, W * .3, .02, M.dash, dashX - .1, dashY + .07, dz, g);
  const gm = new THREE.MeshBasicMaterial({map: gaugeTexture(P.pt === 'e')});
  const cluster = mesh(new THREE.PlaneGeometry(.3, .117), gm, dashX - .2, dashY + .035, dz, g); cluster.rotation.y = -Math.PI / 2;
  if (!prof.vintage) {
    const sc = mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({color: P.year >= 2000 ? 0x1d5f8f : 0x151515}), dashX - .19, dashY - .04, 0, g); sc.rotation.y = -Math.PI / 2;
    for (const z of [-.06, 0, .06]) cyl(.016, .02, M.chrome, dashX - .2, dashY - .16, z, g, 'x', 12);
    for (const z of [-W * .34, W * .34]) box(.02, .05, .12, M.liner, dashX - .17, dashY - .02, z, g);
  }
  const wheel = new THREE.Group(); wheel.position.set(dashX - .36, dashY - .06, dz); wheel.rotation.order = 'ZYX'; wheel.rotation.y = -Math.PI / 2; g.add(wheel);
  const rimG = new THREE.Group(); rimG.rotation.x = -.32; wheel.add(rimG);
  mesh(new THREE.TorusGeometry(.17, .019, 12, 40), prof.vintage ? M.seat : M.trim, 0, 0, 0, rimG);
  cyl(.045, .04, M.dash, 0, 0, 0, rimG, 'z');
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const s = box(.03, .15, .015, M.chrome, Math.sin(a) * .09, Math.cos(a) * .09, 0, rimG); s.rotation.z = -a; }
  cyl(.022, .3, M.trim, dashX - .22, dashY - .12, dz, g, 'x', 12);
  box((dashX - seatX) * .8, .1, W * .1, M.dash, (dashX + seatX) / 2, seatY - .04, 0, g);
  cyl(.012, .16, M.chrome, seatX + .26, seatY + .08, 0, g); mesh(new THREE.SphereGeometry(.035, 16, 12), M.trim, seatX + .26, seatY + .17, 0, g);
  for (const [o, w] of [[-.13, .07], [0, .07], [.13, .05]]) { const pd = box(.02, .09, w, M.chrome, dashX - .02, floorY + .12, dz + o, g); pd.rotation.z = .5; }
  if (top - belt > .2) { const mx = xAt(prof.ws0) + .12; rbox(.03, .07, .2, .01, M.trim, mx, top - .1, 0, g); }
  return {group: g, eye: V(seatX - .2, Math.min(seatY + .68, top - .08), dz), seatX, dashX, floorY, wheel: rimG};
}

/* ---------- mechanical parts for the X-ray view ---------- */
function helix(r, h, turns) {
  class H_ extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * turns * Math.PI * 2; return o.set(Math.cos(a) * r, t * h, Math.sin(a) * r); } }
  return new THREE.TubeGeometry(new H_(), 90, r * .17, 6);
}
function makeMech(P, wheels, shell) {
  const g = new THREE.Group(), anim = [];
  const {L, W, R, xf, xr, pt, drive, floorY} = P;
  const col = c => new THREE.MeshStandardMaterial({color: c, metalness: .55, roughness: .35});
  const part = (id, obj) => { obj.traverse(o => { o.userData.part = id; }); g.add(obj); return obj; };
  const layout = drive[0], awd = drive[1] === '4';
  const hasEngine = pt !== 'e', hasMotor = pt === 'e' || pt === 'h' || pt === 'ph';
  const engX = layout === 'F' ? xf + (awd || drive === 'FR' ? -.05 : .08) : layout === 'M' ? xr + .55 : xr - .12;
  const transverse = drive === 'FF';
  if (hasEngine) {
    const e = new THREE.Group(), nc = P.cyl;
    e.position.set(engX, R + .1, 0);
    const block = col(0x8d99a6), red = col(0xd2452f), piston = col(0xe8c36a);
    const vee = nc >= 6 && P.vee;
    const perBank = Math.min(vee ? Math.ceil(nc / 2) : nc, 6), pitch = .1, len = perBank * pitch + .06;
    const inner = new THREE.Group(); e.add(inner); if (transverse) inner.rotation.y = Math.PI / 2;
    box(len, .14, .26, block, 0, -.03, 0, inner);
    const banks = vee ? [-1, 1] : [0];
    banks.forEach((b, bi) => {
      const bank = new THREE.Group(); bank.rotation.x = b * .6; inner.add(bank);
      for (let i = 0; i < perBank; i++) {
        const x = -len / 2 + .08 + i * pitch;
        const bore = mesh(new THREE.CylinderGeometry(.045, .045, .2, 20, 1, true), new THREE.MeshStandardMaterial({color: 0xaab4bf, transparent: true, opacity: .35, side: THREE.DoubleSide}), x, .14, 0, bank);
        bore.castShadow = false;
        const p = cyl(.04, .07, piston, x, .12, 0, bank);
        const rod = box(.014, .12, .014, block, x, .04, 0, bank);
        const ph = (i % 2 ? Math.PI : 0) + bi * Math.PI / 2 + Math.floor(i / 2) * Math.PI / 3;
        anim.push({part: 'engine', f: t => { const y = .13 + Math.sin(t * 6 + ph) * .05; p.position.y = y; rod.position.y = y - .08; }});
      }
      box(len, .06, .11, red, 0, .28, 0, bank);
    });
    const crank = cyl(.035, len + .08, col(0x6a737d), 0, -.06, 0, inner, 'x');
    const pulley = cyl(.07, .03, col(0x30353a), len / 2 + .06, -.04, 0, inner, 'x');
    const mark = box(.035, .012, .1, piston, len / 2 + .07, -.04, 0, inner);
    anim.push({part: 'engine', f: t => { crank.rotation.x = pulley.rotation.x = t * 6; mark.rotation.x = t * 6; }});
    part('engine', e);
    /* radiator, fuel tank, exhaust */
    const rad = new THREE.Group(); box(.05, .34, W * .5, col(0x3b7fc4), L / 2 - .2, R + .08, 0, rad);
    for (let i = 0; i < 9; i++) box(.06, .3, .008, col(0x1d466e), L / 2 - .2, R + .08, -W * .22 + i * W * .055, rad);
    const fan = new THREE.Group(); fan.position.set(L / 2 - .25, R + .08, 0); for (let i = 0; i < 5; i++) { const b = box(.012, .13, .045, col(0xd9dee4), 0, .07, 0); const h = new THREE.Group(); h.rotation.x = i * Math.PI * .4; h.add(b); fan.add(h); }
    rad.add(fan); anim.push({part: 'radiator', f: t => { fan.rotation.x = t * 9; }}); part('radiator', rad);
    const tank = new THREE.Group(); rbox(.45, .2, W * .5, .06, col(0xe0a22d), layout === 'F' ? xr + .1 : xf - .45, floorY + .02, 0, tank); part('fuel', tank);
    const ex = new THREE.Group(), pipe = col(0x9a8f85);
    const curve = new THREE.CatmullRomCurve3([V(engX - .05, R, .16), V(engX - .35, P.g + .02, .2), V((engX - L / 2) / 2, P.g + .01, .2), V(xr, P.g + .05, .34), V(-L / 2 + .2, P.g + .08, .36), V(-L / 2 - .02, P.g + .09, .36)]);
    mesh(new THREE.TubeGeometry(curve, 60, .032, 10), pipe, 0, 0, 0, ex);
    rbox(.42, .14, .2, .06, pipe, -L / 2 + .38, P.g + .09, .34, ex);
    const puffs = [0, 1, 2].map(i => { const s = mesh(new THREE.SphereGeometry(.04, 10, 8), new THREE.MeshBasicMaterial({color: 0x9aa4ae, transparent: true, opacity: .5}), 0, 0, 0, ex); s.castShadow = false; return s; });
    anim.push({part: 'exhaust', f: t => puffs.forEach((s, i) => { const k = (t * .7 + i / 3) % 1; s.position.set(-L / 2 - .04 - k * .5, P.g + .09 + k * .12, .36); s.scale.setScalar(.5 + k * 2); s.material.opacity = .5 * (1 - k); })});
    part('exhaust', ex);
  }
  /* gearbox or motors */
  const motor = (x, small) => {
    const m = new THREE.Group(); m.position.set(x, R, 0);
    mesh((() => { const gg = new THREE.CylinderGeometry(.16, .16, .34, 28, 1, true); gg.rotateX(Math.PI / 2); return gg; })(), new THREE.MeshStandardMaterial({color: 0x2f9e68, metalness: .5, roughness: .3, transparent: true, opacity: .45, side: THREE.DoubleSide}), 0, 0, 0, m);
    const rotor = new THREE.Group(); m.add(rotor);
    cyl(.09, .3, col(0xcfd6dd), 0, 0, 0, rotor, 'z');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(.035, .035, .3, col(i % 2 ? 0xd2452f : 0x2b6cd4), Math.cos(a) * .095, Math.sin(a) * .095, 0, rotor); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const c = box(.045, .03, .24, col(0xc9772e), Math.cos(a) * .14, Math.sin(a) * .14, 0, m); c.rotation.z = a; }
    if (small) m.scale.setScalar(.75);
    anim.push({part: 'motor', f: t => { rotor.rotation.z = -t * 7; }});
    return m;
  };
  const gears = (x) => {
    const gb = new THREE.Group(); gb.position.set(x, R + .02, 0);
    const gear = (r, teeth, c, gx, gy, sp, z) => {
      const gr = new THREE.Group(); gr.position.set(gx, gy, z);
      cyl(r, .045, col(c), 0, 0, 0, gr, 'z');
      for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; const tt = box(.02, .028, .045, col(c), Math.cos(a) * r, Math.sin(a) * r, 0, gr); tt.rotation.z = a + Math.PI / 2; }
      box(r * 1.5, .016, .05, col(0x30353a), 0, 0, 0, gr);
      gb.add(gr); anim.push({part: 'gearbox', f: t => { gr.rotation.z = t * sp; }});
    };
    gear(.1, 16, 0xd9b45a, 0, 0, 2, -.07); gear(.06, 10, 0x9aa9ba, .16, .02, -3.3, -.07);
    gear(.075, 12, 0x9aa9ba, 0, 0, 2, .05); gear(.085, 14, 0xd9b45a, .16, .02, -1.75, .05);
    cyl(.016, .26, col(0x6a737d), 0, 0, 0, gb, 'z'); cyl(.016, .26, col(0x6a737d), .16, .02, 0, gb, 'z');
    return gb;
  };
  if (hasEngine) {
    const gx = drive === 'FF' ? engX - .2 : drive === 'F4' || drive === 'FR' ? engX - .48 : layout === 'M' ? engX - .42 : engX + .2;
    const gbox = part('gearbox', gears(gx)); if (drive === 'FF') gbox.position.z = -.22;
  }
  if (pt === 'e') {
    const rear = drive === 'ER' || drive === 'RR' || drive === 'E4' || awd;
    const front = drive === 'EF' || drive === 'FF' || awd;
    if (rear) part('motor', motor(xr)); if (front) part('motor', motor(xf, awd));
  } else if (hasMotor) { const m = motor(engX - (transverse ? .02 : .3), true); if (transverse) m.position.z = .3; part('motor', m); if (awd) part('motor', motor(xr, true)); }
  /* battery */
  if (hasMotor) {
    const b = new THREE.Group(), cells = [];
    const big = pt === 'e', bx = big ? (xf + xr) / 2 : xr + .28, len = big ? (xf - xr) - R * 2 : pt === 'ph' ? .6 : .34, wd = W * (big ? .72 : .55);
    box(len + .06, .05, wd + .06, col(0x3a424c), bx, floorY - .07, 0, b);
    const nx = Math.max(2, Math.round(len / .17)), nz = 4;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const m = new THREE.MeshStandardMaterial({color: 0x2b86c9, emissive: 0x2fd0ff, emissiveIntensity: 0, metalness: .3, roughness: .4});
      box(len / nx - .02, .09, wd / nz - .025, m, bx - len / 2 + (i + .5) * len / nx, floorY - .005, -wd / 2 + (k + .5) * wd / nz, b); cells.push([m, i + k * .4]);
    }
    anim.push({part: 'battery', f: t => cells.forEach(([m, i]) => { m.emissiveIntensity = Math.max(0, Math.sin(t * 3 - i)) * .8; })});
    part('battery', b);
    const inv = new THREE.Group(); const ix = pt === 'e' ? (drive === 'EF' ? xf - .05 : xr + .05) : engX + .05; rbox(.22, .1, .3, .03, col(0xe8792c), ix, R + .32, pt === 'e' ? 0 : -.3, inv);
    const cable = new THREE.CatmullRomCurve3([V(ix, R + .3, pt === 'e' ? .1 : -.3), V((ix + bx) / 2, floorY + .18, .2), V(bx, floorY + .02, .1)]);
    mesh(new THREE.TubeGeometry(cable, 30, .018, 8), col(0xff7a1a), 0, 0, 0, inv); part('inverter', inv);
  }
  /* drive shafts */
  const sh = new THREE.Group(), shm = col(0xb8c0c8);
  const rearDriven = drive === 'FR' || awd || drive === 'MR' || drive === 'RR' || drive === 'ER', frontDriven = drive === 'FF' || awd || drive === 'EF';
  const shafts = [];
  const axle = x => { const a = new THREE.Group(); a.position.set(x, R, 0); cyl(.025, W * .72, shm, 0, 0, 0, a, 'z'); box(.02, .02, .14, col(0xd2452f), 0, .025, .2, a); sh.add(a); shafts.push(a); mesh(new THREE.SphereGeometry(.07, 16, 12), col(0x6a737d), 0, 0, 0, a); };
  if (frontDriven) axle(xf); if (rearDriven) axle(xr);
  if (hasEngine && ((drive === 'FR') || drive === 'F4')) { const prop = new THREE.Group(); prop.position.set((engX - .5 + xr) / 2, R, 0); cyl(.03, Math.abs(engX - .5 - xr), shm, 0, 0, 0, prop, 'x'); box(.2, .016, .016, col(0xd2452f), 0, .032, 0, prop); sh.add(prop); anim.push({part: 'driveshaft', f: t => { prop.rotation.x = t * 6; }}); }
  anim.push({part: 'driveshaft', f: t => shafts.forEach(a => { a.rotation.z = -t * 4; })});
  part('driveshaft', sh);
  /* brakes and suspension at every wheel */
  wheels.forEach((w, i) => {
    const x = w.group.position.x, z = w.group.position.z, s = Math.sign(z);
    const br = new THREE.Group(); br.position.set(x, R, z - s * .03);
    const disc = new THREE.Group(); br.add(disc);
    cyl(w.rimR * .82, .03, col(0xaeb6bd), 0, 0, 0, disc, 'z', 40); cyl(w.rimR * .3, .05, col(0x59616a), 0, 0, 0, disc, 'z');
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; cyl(.013, .036, col(0x30353a), Math.cos(a) * w.rimR * .6, Math.sin(a) * w.rimR * .6, 0, disc, 'z', 8); }
    const cal = rbox(.09, .14, .07, .03, col(0xd2452f), -w.rimR * .68, .02, 0, br);
    const pads = [-1, 1].map(q => box(.05, .1, .014, col(0x30353a), -w.rimR * .68, .02, q * .03, br));
    anim.push({part: 'brakes', f: t => { const on = (t % 3) > 1.8; disc.rotation.z -= on ? .02 : .2; pads.forEach((p, k) => { p.position.z = (k ? 1 : -1) * (on ? .022 : .038); }); cal.material.emissive.set(on ? 0x801000 : 0); }});
    part('brakes', br);
    const su = new THREE.Group(); su.position.set(x, R, z - s * .2);
    const spring = mesh(helix(.055, .34, 6), col(0xf0c02c), 0, .02, 0, su);
    const damper = cyl(.022, .24, col(0x2b6cd4), 0, .14, 0, su); const rodS = cyl(.012, .2, M_chrome, 0, .3, 0, su);
    const arm = box(.06, .035, .24, col(0x59616a), 0, -.02, s * .08, su);
    anim.push({part: 'suspension', f: t => { const c = 1 + Math.sin(t * 4 + i) * .16; spring.scale.y = c; rodS.position.y = .02 + .28 * c; damper.position.y = .13; arm.rotation.x = Math.sin(t * 4 + i) * .12 * s; }});
    part('suspension', su);
  });
  const st = new THREE.Group(); cyl(.022, W * .6, col(0x7d5ac2), xf - .2, R - .02, 0, st, 'z'); part('steering', st);
  return {group: g, anim};
}
const M_chrome = new THREE.MeshStandardMaterial({color: 0xf2f4f6, metalness: 1, roughness: .1});

/* ---------- a whole car ---------- */
export function shapeFor(spec) {
  const design = designFor(spec);
  return {design, prof: profileFor(spec, design)};
}
export function buildCar(spec) {
  const {design, prof} = shapeFor(spec);
  const def = prof.size;
  const L = spec.L || def[0], W = spec.W || def[1], H = spec.H || def[2];
  const R = def[4] * clamp(L / def[0], .88, 1.1);
  const wb = L * def[3] / def[0];
  const over = L - wb, xf = L / 2 - over * prof.fo, xr = xf - wb;
  const P = {L, W, H, R, g: prof.clear, xf, xr, prof, design, pt: spec.pt || 'p', drive: spec.drive || 'FF', cyl: spec.cyl || 4, vee: spec.vee, year: spec.year || 2020,
    bowF: design.bowF ?? (spec.body === 'box' || spec.body === 'vin' ? .04 : .18), bowR: design.bowR ?? (spec.body === 'box' || spec.body === 'vin' ? .02 : .1), bodyW: design.bodyW ?? 1};
  P.floorY = P.g + .07;
  const M = materials(spec.paint || design.paint || 0xc23b2e);
  const faceTex = faceTexture(design.face, W, H), rearTex = faceTexture(design.rear, W, H), winTex = windowTextures(P, design);
  const painted = (tex, extra) => new THREE.MeshStandardMaterial({map: tex, transparent: true, alphaTest: .02, roughness: .24, metalness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, ...extra});
  M.face = painted(faceTex.map, {emissive: 0xffffff, emissiveMap: faceTex.glow, emissiveIntensity: 0, depthWrite: true});
  M.rear = painted(rearTex.map, {emissive: 0xffffff, emissiveMap: rearTex.glow, emissiveIntensity: 0, depthWrite: true});
  M.winTrim = painted(winTex.trim);
  M.side = design.side ? painted(sideTexture(design.side)) : null;
  M.winGlass = M.glass.clone(); M.winGlass.alphaMap = winTex.mask; M.winGlass.alphaTest = .01;
  M.winPaint = M.paint.clone(); M.winPaint.alphaMap = winTex.inv; M.winPaint.alphaTest = .5;
  /* the cabin is trimmed inside, so the paint colour doesn't show on the ceiling */
  M.lining = new THREE.MeshStandardMaterial({color: 0xaaa49c, roughness: .95, side: THREE.BackSide});
  M.winLining = M.lining.clone(); M.winLining.alphaMap = winTex.inv; M.winLining.alphaTest = .5;
  M.roof = design.roof ? new THREE.MeshPhysicalMaterial({color: design.roof, metalness: .35, roughness: .3, clearcoat: 1, side: THREE.DoubleSide}) : M.paint;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = makeShell(P);
  const panels = {}, decals = {};
  const note = (key, what, q) => { ((decals[key] = decals[key] || {})[what] = decals[key][what] || []).push(q); };
  for (let i = 0; i < shell.stations.length - 1; i++) {
    const u = (shell.stations[i] + shell.stations[i + 1]) / 2, gk = (shell.S[i].k + shell.S[i + 1].k) / 2;
    for (let j = 0; j < shell.NJ - 1; j++) {
      const side = j < 8 ? -1 : 1, k = j < 8 ? j : 15 - j;
      const c = classify(P, u, k, side, gk); if (!c) continue;
      const key = c.panel; panels[key] = panels[key] || {};
      (panels[key][c.mat] = panels[key][c.mat] || []).push([i, j]);
      if (c.mat === 'glass') continue;
      const nx = (shell.normals[i][j].x + shell.normals[i + 1][j].x + shell.normals[i][j + 1].x + shell.normals[i + 1][j + 1].x) / 4;
      if (u > .84 && nx > .22 && k >= 1) note(key, 'face', [i, j]);
      if (u < .16 && nx < -.22 && k >= 1) note(key, 'rear', [i, j]);
      if (M.side && k >= 1 && k <= 6) note(key, 'side', [i, j]);
    }
  }
  const sideUV = p => [(p.x + L / 2) / L, p.y / H], faceUV = p => [.5 - p.z / W, p.y / (FB * H)], rearUV = p => [p.z / W + .5, p.y / (FB * H)];
  const layer = (geo, mat, at, parent, name) => { geo.translate(-at.x, -at.y, -at.z); const m = mesh(geo, mat, 0, 0, 0, parent); m.castShadow = false; m.userData.panel = name; m.userData.noShadow = true; return m; };
  const pivots = {};
  const hingeOf = name => {
    const x = shell.xAt, p = prof;
    if (name.startsWith('doorF') || name.startsWith('doorR')) {
      const s = name.endsWith('L') ? -1 : 1, hx = x(name.startsWith('doorF') ? p.aX : p.bX);
      let style = spec.doorStyle || 'std';
      if (style === 'falcon') style = name.startsWith('doorR') ? 'gull' : 'std';
      if (style === 'gull') return {at: V((x(p.aX) + x(p.bX)) / 2, p.top(p.bX) * H * .98, s * W * .28), axis: V(1, 0, 0), ang: -s * 1.25};
      if (style === 'scissor') return {at: V(hx, P.g + .45, s * W * .48), axis: V(0, 0, 1), ang: -1.1};
      return {at: V(hx, 0, s * W * .48), axis: V(0, 1, 0), ang: s * 1.05};
    }
    if (name === 'bonnet') {
      const u = p.ws1;
      if (p.clamshell) return {at: V(x(p.hood1), shell.top(p.hood1) - .05, 0), axis: V(0, 0, 1), ang: -.8};
      return {at: V(x(u), shell.top(u), 0), axis: V(0, 0, 1), ang: .85};
    }
    const u = p.tail === 'gate' ? Math.max(p.gate1 - .01, .02) : p.boot1;
    return {at: V(x(u), shell.top(u), 0), axis: V(0, 0, 1), ang: p.tail === 'gate' ? -1.25 : -1.05};
  };
  for (const [name, mats] of Object.entries(panels)) {
    const h = name === 'body' ? {at: V(0, 0, 0)} : hingeOf(name);
    const pv = new THREE.Group(); pv.position.copy(h.at); body.add(pv);
    for (const [m, quads] of Object.entries(mats)) {
      if (m === 'win') {
        layer(quadGeometry(quads, shell, {uv: sideUV}), M.winPaint, h.at, pv, name);
        layer(quadGeometry(quads, shell, {uv: sideUV, off: -.012}), M.winLining, h.at, pv, name);
        layer(quadGeometry(quads, shell, {uv: sideUV}), M.winGlass, h.at, pv, name).renderOrder = 2;
        layer(quadGeometry(quads, shell, {uv: sideUV, off: .006}), M.winTrim, h.at, pv, name).renderOrder = 3;
        continue;
      }
      const geo = quadGeometry(quads, shell); geo.translate(-h.at.x, -h.at.y, -h.at.z);
      const ms = mesh(geo, M[m], 0, 0, 0, pv); if (m === 'glass') { ms.castShadow = false; ms.userData.noShadow = true; ms.renderOrder = 2; }
      ms.userData.panel = name;
      if (m === 'paint' || m === 'roof') layer(quadGeometry(quads, shell, {off: -.012}), M.lining, h.at, pv, name);
    }
    for (const [what, quads] of Object.entries(decals[name] || {}))
      layer(quadGeometry(quads, shell, {uv: what === 'side' ? sideUV : what === 'rear' ? rearUV : faceUV, off: what === 'side' ? .005 : .007}), M[what], h.at, pv, name);
    if (name !== 'body') {
      /* shut lines and, for doors, an inner trim so the opening has thickness */
      const set = new Set(Object.values(mats).flat().map(q => q.join(',')));
      const line = [];
      for (const key of set) {
        const [i, j] = key.split(',').map(Number);
        const edge = (a, b, c, d, n) => { if (!set.has(n)) { const p = shell.grid[a][b], q = shell.grid[c][d], na = shell.normals[a][b].clone().multiplyScalar(.008), nb = shell.normals[c][d].clone().multiplyScalar(.008); line.push(p.x + na.x - h.at.x, p.y + na.y - h.at.y, p.z + na.z - h.at.z, q.x + nb.x - h.at.x, q.y + nb.y - h.at.y, q.z + nb.z - h.at.z); } };
        edge(i, j, i, j + 1, (i - 1) + ',' + j); edge(i + 1, j, i + 1, j + 1, (i + 1) + ',' + j); edge(i, j, i + 1, j, i + ',' + (j - 1)); edge(i, j + 1, i + 1, j + 1, i + ',' + (j + 1));
      }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
      pv.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0x0a0a0c, transparent: true, opacity: .42})));
      if (name.startsWith('door') && mats.paint) {
        const geo = quadGeometry(mats.paint, shell); const pos = geo.attributes.position, nor = geo.attributes.normal;
        for (let k = 0; k < pos.count; k++) pos.setXYZ(k, pos.getX(k) - nor.getX(k) * .055 - h.at.x, pos.getY(k) - nor.getY(k) * .03 - h.at.y, pos.getZ(k) - nor.getZ(k) * .055 - h.at.z);
        mesh(geo, M.dash, 0, 0, 0, pv);
        const zs = name.endsWith('L') ? -1 : 1, u = name.startsWith('doorF') ? (prof.aX + prof.bX) / 2 : (prof.bX + prof.cX) / 2;
        const hx = shell.xAt(u - (prof.aX - prof.bX) * .3), hy = shell.belt(u) - .09;
        rbox(.13, .028, .022, .01, M.chrome, hx - h.at.x, hy - h.at.y, zs * (W / 2 - .004) - h.at.z, pv);
      }
    }
    if (name !== 'body') pivots[name] = {group: pv, axis: h.axis, ang: h.ang, open: 0, target: 0};
  }
  /* the two ends, with their painted-on faces */
  const li = shell.grid.length - 1, first = shell.grid[0], last = shell.grid[li];
  const front = makeCap(last, shell.normals[li], 1, P), back = makeCap(first, shell.normals[0], -1, P);
  mesh(capPart(front, 1), M.paint, 0, 0, 0, body);
  layer(capPart(front, 1, null, .006, faceUV), M.face, V(0, 0, 0), body);
  const gate = prof.tail === 'gate' && pivots.boot, cut = first[3].y;
  const rearParts = gate ? [[y => y >= cut, pivots.boot.group, 'boot'], [y => y < cut, body]] : [[null, body]];
  for (const [test, parent, name] of rearParts) {
    const at = parent === body ? V(0, 0, 0) : parent.position;
    layer(capPart(back, -1, test), M.paint, at, parent, name).castShadow = true;
    layer(capPart(back, -1, test, .006, rearUV), M.rear, at, parent, name);
  }
  const fy = shell.top(.985), ry = shell.top(.015);
  const lamps = [], glows = [];
  const noseX = (z, off = 0) => L / 2 - P.bowF * (z / (W / 2)) ** 2 + off, tailX = (z, off = 0) => -L / 2 + P.bowR * (z / (W / 2)) ** 2 - off;
  const spotZY = ([u, v]) => [(u - .5) * W, (1 - v) * FB * H];
  faceTex.spots.forEach((sp, i) => {
    const [z, y] = spotZY(sp); glows.push(glow(0xfff2c4, .42, noseX(z, .07), y, z, body));
    if (i < 2) { const lamp = new THREE.SpotLight(0xfff1cc, 0, 9, .5, .6, 1); lamp.position.set(noseX(z, .03), y, z); lamp.target.position.set(noseX(z, 3), 0, z * 1.2); body.add(lamp, lamp.target); lamps.push(lamp); }
  });
  rearTex.spots.forEach(sp => { const [z, y] = spotZY(sp); glows.push(glow(0xff2a1a, .3, tailX(z, .07), y, z, body)); });
  for (const o of design.face) if (o.t === 'round') for (const s of [-1, 1]) {
    const z = s * o.a * W / 2, ring = mesh(new THREE.TorusGeometry(o.r, .013, 10, 36), M.chrome, noseX(z, .016), o.b * H, z, body);
    ring.rotation.y = Math.PI / 2 + s * Math.atan(2 * P.bowF * Math.abs(z) / (W / 2) ** 2);
  }
  /* a bar that follows the curve of an end: chrome on older cars, black on off-roaders */
  const bumper = (xAt, mat, r, y) => {
    const hw = Math.abs(last[4].z) * 1.04, pts = [V(xAt(hw) - Math.sign(xAt(0)) * .16, y, -hw - .03)];
    for (let i = 0; i <= 10; i++) { const z = -hw + hw * i / 5; pts.push(V(xAt(z, .035), y, z)); }
    pts.push(V(xAt(hw) - Math.sign(xAt(0)) * .16, y, hw + .03));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 10), mat, 0, 0, 0, body);
  };
  if (design.chromeBumpers) { bumper(noseX, M.chrome, .038, P.g + .15); bumper(tailX, M.chrome, .038, P.g + .15); }
  if (design.blackBumpers) { bumper(noseX, M.trim, .075, P.g + .09); bumper(tailX, M.trim, .075, P.g + .09); }
  /* mirrors */
  for (const s of [-1, 1]) {
    const u = prof.ws1 - .03, mx = shell.xAt(u), my = shell.belt(u) + .06, mz = s * W / 2 * P.bodyW;
    const door = pivots['doorF' + (s < 0 ? 'L' : 'R')], host = door && !spec.doorStyle ? door.group : body, o = host === body ? V(0, 0, 0) : host.position;
    box(.05, .028, .13, M.trim, mx - o.x, my - .03 - o.y, mz + s * .03 - o.z, host);
    const cap = mesh(new THREE.SphereGeometry(.07, 24, 16), design.roof ? M.trim : M.paint, mx - o.x, my + .018 - o.y, mz + s * .12 - o.z, host); cap.scale.set(.85, .82, 1.35);
    box(.008, .075, .15, M.chrome, mx - .055 - o.x, my + .018 - o.y, mz + s * .12 - o.z, host);
  }
  if (!prof.open && !prof.vintage && spec.pt !== 'e' && drive0(spec) !== 'M') cyl(.035, .1, M.chrome, tailX(Math.abs(first[2].z) * .55) + .03, P.g + .1, Math.abs(first[2].z) * .55, body, 'x', 14);
  const halfAt = x => { const u = (x + L / 2) / L, e = Math.max(0, Math.abs(2 * u - 1) - prof.round) / (1 - prof.round); return W / 2 * P.bodyW * (1 - prof.taper * e * e); };
  /* black or flared wheel arches */
  if (design.cladding || design.flares) for (const x of [xf, xr]) for (const s of [-1, 1]) {
    const depth = design.flares ? .13 : .05, sh = new THREE.Shape();
    sh.absarc(0, 0, R + (design.flares ? .15 : .12), 0, Math.PI, false); sh.absarc(0, 0, R + .055, Math.PI, 0, true);
    const geo = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 24});
    const hw = halfAt(x);
    mesh(geo, M.trim, x, R, s > 0 ? hw - depth + (design.flares ? .07 : .012) : -hw - (design.flares ? .07 : .012), body);
  }
  if (design.runningBoard) for (const s of [-1, 1]) rbox(xf - xr - R * 2 - .2, .05, .18, .02, M.trim, (xf + xr) / 2, P.g + .02, s * (W / 2 - .03), body);
  /* separate rounded fenders, as on the Beetle and 2CV */
  if (design.fenders) {
    const rise = R * .95 + .17;
    for (const x of [xf, xr]) for (const s of [-1, 1]) {
      const fr = x === xf;
      mesh(fender(x + (fr ? .07 : -.05), R - .02, s * (W / 2 - .2), R + (fr ? .27 : .2), rise, .2, x, R), M.paint, 0, 0, 0, body);
    }
    for (const s of [-1, 1]) {
      rbox(xf - xr - R * 1.7, .05, .2, .02, M.trim, (xf + xr) / 2, P.g + .06, s * (W / 2 - .13), body);
      box(xf - xr - R * 2, .012, .012, M.chrome, (xf + xr) / 2, P.g + .09, s * (W / 2 - .03), body);
      const hy = R + R * .86, hz = s * (W / 2 - .2), skin = (grow, y) => (R + grow) * Math.sqrt(Math.max(0, 1 - ((y - R + .02) / rise) ** 2));
      const hx = xf + .07 + skin(.27, hy) - .04, sx = xr - .05 - skin(.2, hy) + .02;
      const bowl = mesh(new THREE.SphereGeometry(.1, 28, 18), M.chrome, hx, hy, hz, body); bowl.scale.x = .8;
      const eye = mesh(new THREE.SphereGeometry(.083, 28, 18), M.head, hx + .03, hy, hz, body); eye.scale.x = .75;
      glows.push(glow(0xfff2c4, .42, hx + .14, hy, hz, body));
      const stop = mesh(new THREE.SphereGeometry(.055, 20, 14), M.tail, sx, hy, hz, body); stop.scale.set(.7, 1.25, 1);
      glows.push(glow(0xff2a1a, .3, sx - .1, hy, hz, body));
    }
  }
  /* headlamps standing up on the front wings, as on the 911 */
  if (design.pods) for (const s of [-1, 1]) {
    const px = L / 2 - .5, py = prof.top((px + L / 2) / L) * H - .06, pz = s * W * .31;
    const pod = mesh(new THREE.SphereGeometry(1, 32, 20), M.paint, px, py, pz, body); pod.scale.set(.44, .13, .15); pod.rotation.z = -.14;
    const eye = new THREE.Group(); eye.position.set(px + .3, py + .055, pz); eye.rotation.z = -.72; body.add(eye);
    cyl(.11, .045, M.chrome, 0, 0, 0, eye, 'x', 36); cyl(.092, .054, M.head, .004, 0, 0, eye, 'x', 36);
    glows.push(glow(0xfff2c4, .42, px + .42, py + .1, pz, body));
  }
  if (design.spoiler) { const u = design.spoiler, sp = rbox(.24, .028, W * .66, .012, design.roof ? M.roof : M.paint, shell.xAt(u) - .05, shell.top(u) + .012, 0, body); sp.rotation.z = .1; }
  if (prof.open) { /* windscreen frame and glass for open cars */
    const u = prof.ws1, x0 = shell.xAt(u), y0 = shell.belt(u), h = H - y0;
    const ws = mesh(new THREE.PlaneGeometry(W * .78, h / Math.cos(.55)), M.glass, x0 - h * .3, y0 + h / 2, 0, body); ws.rotation.order = 'YXZ'; ws.rotation.y = Math.PI / 2; ws.rotation.x = -.55;
    for (const s of [-1, 1]) { const post = box(.035, h / Math.cos(.55), .035, M.chrome, x0 - h * .3, y0 + h / 2, s * W * .39, body); post.rotation.z = .55; }
    box(.035, .035, W * .8, M.chrome, x0 - h * .6, H, 0, body);
  }
  if (prof.roofRack && design.roofRack !== false) for (const s of [-1, 1]) box(L * .3, .03, .03, M.trim, shell.xAt((prof.ws0 + prof.gate1) / 2), H + .05, s * W * .3, body);
  if (prof.wing) { const wy = shell.top(.05) + (design.bigWing ? .16 : .1); rbox(.24, .035, W * .82, .012, M.paint, -L / 2 + .2, wy, 0, body); for (const s of [-1, 1]) design.bigWing ? box(.26, .19, .05, M.paint, -L / 2 + .2, wy - .09, s * W * .4, body) : box(.05, .14, .03, M.trim, -L / 2 + .2, wy - .07, s * W * .28, body); }
  if (prof.spare) { const sp = new THREE.Group(); sp.position.set(tailX(0, .14), shell.belt(.01) * .82, 0); sp.rotation.y = Math.PI / 2; const s = makeWheel(R * .9, .2, M, 'steel'); sp.add(s.group); body.add(sp); }
  /* floor and arch liners */
  box(xf - xr - R * 2 - .1, .03, W * .84, M.liner, (xf + xr) / 2, P.g + .015, 0, body);
  for (const x of [xf, xr]) { const lg = new THREE.CylinderGeometry(R + .06, R + .06, W * .84, 24, 1, true, -Math.PI / 2, Math.PI); lg.rotateX(Math.PI / 2); lg.rotateZ(0); const ln = mesh(lg, M.liner, x, R, 0, body); ln.rotation.z = 0; }
  /* wheels */
  const wheels = [];
  const tw = clamp(W * .13, .15, .3) * (prof.vintage ? .55 : 1);
  const wstyle = design.wheel;
  for (const x of [xf, xr]) for (const s of [-1, 1]) {
    const w = makeWheel(R, tw, M, wstyle, design.whitewall); w.group.position.set(x, R, s * (W / 2 - tw / 2 - (prof.vintage ? -.02 : .015))); if (s < 0) w.group.rotation.y = Math.PI; root.add(w.group); wheels.push(w);
    if (prof.vintage) { const f = mesh((() => { const gg = new THREE.TorusGeometry(R + .07, .035, 8, 30, Math.PI); return gg; })(), M.trim, x, R, s * (W / 2 - tw / 2 + .02), body); f.scale.z = 3; }
  }
  if (prof.vintage) for (const s of [-1, 1]) box(xf - xr - R * 2, .04, .22, M.trim, (xf + xr) / 2, P.g + .12, s * (W / 2 - .08), body);
  const interior = makeInterior(P, M, spec.rhd !== false);
  root.add(interior.group);
  const mech = makeMech({...P, floorY: P.floorY}, wheels, shell);
  mech.group.visible = false; root.add(mech.group);
  return {root, body, M, pivots, wheels, interior, mech, lamps, glows, P, design};
}
let glowMap = null;
function glow(color, size, x, y, z, parent) {
  if (!glowMap) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowMap = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowMap, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  s.scale.setScalar(size); s.position.set(x, y, z); s.visible = false; parent.add(s); return s;
}
const drive0 = s => (s.drive || 'FF')[0];

/* ---------- viewer ---------- */
export function createViewer(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  renderer.domElement.setAttribute('aria-label', '3D car illustration');
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(36, 1, .03, 80);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20}); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a8f96, .5));
  const ground = mesh(new THREE.CircleGeometry(7, 64), new THREE.ShadowMaterial({opacity: .22}), 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const blob = document.createElement('canvas'); blob.width = blob.height = 128; const bx = blob.getContext('2d'); const gr = bx.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = gr; bx.fillRect(0, 0, 128, 128);
  const contact = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false}), 0, .004, 0, scene); contact.rotation.x = -Math.PI / 2; contact.castShadow = false;
  const ring = mesh(new THREE.RingGeometry(3.15, 3.19, 96), new THREE.MeshBasicMaterial({color: 0xb9c2cc}), 0, .002, 0, scene); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
  const orbit = new OrbitControls(cam, renderer.domElement);
  orbit.enableDamping = true; orbit.dampingFactor = .09; orbit.enablePan = false; orbit.maxPolarAngle = Math.PI * .495; orbit.autoRotateSpeed = 1.2;

  let car = null, mode = 'out', xray = false, spin = false, lightsOn = false, picked = null, raf = 0, dead = false, t0 = performance.now();
  const look = {yaw: 0, pitch: 0}, walk = {pos: V(4, 1.6, 4), move: {f: 0, s: 0}};

  function disposeCar() {
    if (!car) return;
    car.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m !== M_chrome) { for (const t of [m.map, m.alphaMap, m.emissiveMap]) if (t && t !== glowMap) t.dispose(); m.dispose(); } }); });
    scene.remove(car.root); car = null;
  }
  function frame() {
    const d = Math.max(car.P.L * 1.6, (car.P.L + car.P.W) * 1.2 / Math.max(.45, cam.aspect));
    cam.position.set(d * .66, d * .3, d * .68); orbit.target.set(0, car.P.H * .42, 0);
    orbit.minDistance = car.P.L * .75; orbit.maxDistance = d * 1.8;
    orbit.update();
  }
  function setCar(spec) {
    disposeCar(); car = buildCar(spec); scene.add(car.root);
    contact.scale.set(car.P.L * 1.25, car.P.W * 1.7, 1);
    setXray(false); setView('out'); frame(); setLights(lightsOn);
    return car;
  }
  function toggle(name, force) {
    if (!car) return false;
    const list = name === 'doors' ? Object.keys(car.pivots).filter(k => k.startsWith('door')) : car.pivots[name] ? [name] : [];
    if (!list.length) return null;
    const open = force ?? !list.some(k => car.pivots[k].target);
    list.forEach(k => { car.pivots[k].target = open ? 1 : 0; });
    return open;
  }
  function setLights(on) {
    lightsOn = on; if (!car) return;
    car.M.head.emissiveIntensity = on ? 2.4 : 0; car.M.tail.emissiveIntensity = on ? 1.6 : .05; car.M.face.emissiveIntensity = on ? 1.5 : 0; car.M.rear.emissiveIntensity = on ? 1.3 : 0;
    car.lamps.forEach(l => { l.intensity = on ? 30 : 0; });
    car.glows.forEach(g => { g.visible = on && !xray; });
    host.classList.toggle('night', on);
    sun.intensity = on ? .5 : 1.5; scene.environmentIntensity = on ? .45 : 1;
  }
  function setXray(on) {
    xray = on; if (!car) return;
    car.mech.group.visible = on;
    car.body.traverse(o => { if (o.isLineSegments) o.visible = !on; });
    car.glows.forEach(g => { g.visible = lightsOn && !on; });
    const ghost = m => {
      const was = m.userData.was = m.userData.was || {t: m.transparent, o: m.opacity, d: m.depthWrite, a: m.alphaTest};
      m.transparent = on || was.t; m.opacity = on ? .09 : was.o; m.depthWrite = on ? false : was.d; m.alphaTest = on ? Math.min(.01, was.a) : was.a; m.needsUpdate = true;
    };
    ghost(car.M.paint); car.M.glass.opacity = car.M.winGlass.opacity = on ? .06 : .46;
    for (const m of [car.M.trim, car.M.liner, car.M.seat, car.M.dash, car.M.plate, car.M.winPaint, car.M.winTrim, car.M.face, car.M.rear, car.M.side, car.M.roof, car.M.lining, car.M.winLining]) if (m && m !== car.M.paint) ghost(m);
    car.M.tyre.transparent = on; car.M.tyre.opacity = on ? .25 : 1; car.M.tyre.depthWrite = !on; car.M.rim.transparent = on; car.M.rim.opacity = on ? .25 : 1; car.M.tyre.needsUpdate = car.M.rim.needsUpdate = true;
    car.root.traverse(o => { if (o.isMesh && !o.userData.part) o.castShadow = !on && !o.userData.noShadow; });
    if (!on) highlight(null);
  }
  function highlight(id) {
    picked = id; if (!car) return;
    car.mech.group.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m.userData.base === undefined) m.userData.base = {o: m.opacity, t: m.transparent};
      const dim = id && o.userData.part !== id;
      m.transparent = dim || m.userData.base.t; m.opacity = dim ? .16 : m.userData.base.o; m.needsUpdate = true;
    });
  }
  function setView(v) {
    mode = v; if (!car) return;
    orbit.enabled = v === 'out';
    if (v === 'out') { cam.fov = 36; car.interior.group.visible = true; frame(); }
    if (v === 'in') { cam.fov = 82; look.yaw = 0; look.pitch = -.1; }
    if (v === 'walk') { cam.fov = 60; walk.pos.set(car.P.L * .75, 1.62, car.P.W * 1.5); look.yaw = Math.atan2(walk.pos.z, walk.pos.x); look.pitch = -.22; }
    cam.updateProjectionMatrix();
  }
  /* drag to look (inside and walking), pinch to change the field of view, tap to choose a part */
  const ptr = new Map(); let pinch = 0, down = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); down = ptr.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; if (mode !== 'out') el.setPointerCapture(e.pointerId); spin = false; opts.onInteract && opts.onInteract(); });
  el.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (mode === 'out') return;
    if (ptr.size === 1) { look.yaw -= dx * .0052 * (mode === 'walk' ? -1 : -1); look.pitch = clamp(look.pitch + dy * .0045, -1.2, 1.2); }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.fov = clamp(cam.fov * pinch / d, 35, 95); pinch = d; cam.updateProjectionMatrix(); }
  });
  const up = e => {
    ptr.delete(e.pointerId); pinch = 0;
    if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8 && performance.now() - down[2] < 500) tap(e);
    down = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (mode === 'out') return; e.preventDefault(); cam.fov = clamp(cam.fov + e.deltaY * .03, 35, 95); cam.updateProjectionMatrix(); }, {passive: false});
  const ray = new THREE.Raycaster();
  function tap(e) {
    if (!car) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1}, cam);
    if (xray) {
      const hit = ray.intersectObject(car.mech.group, true)[0];
      const id = hit ? hit.object.userData.part : null; highlight(id); opts.onPart && opts.onPart(id);
    } else {
      const hit = ray.intersectObject(car.body, true).find(h => h.object.isMesh);
      let o = hit && hit.object; const name = o && o.userData.panel;
      if (name && name !== 'body') toggle(name.startsWith('door') || name === 'bonnet' || name === 'boot' ? name : null);
    }
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); const a = w / h; if (Math.abs(a - cam.aspect) > .01) { cam.aspect = a; cam.updateProjectionMatrix(); if (car && mode === 'out') frame(); }
  }
  function loop(now) {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    if (!car || !el.isConnected || document.hidden) return;
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    const t = now / 1000;
    for (const p of Object.values(car.pivots)) if (p.open !== p.target) { p.open += clamp(p.target - p.open, -dt * 1.8, dt * 1.8); p.group.quaternion.setFromAxisAngle(p.axis, p.ang * p.open); }
    if (!xray) { /* an open bonnet shows what is under it */
      const bonnet = car.pivots.bonnet && car.pivots.bonnet.open > 0;
      car.mech.group.visible = bonnet;
      for (const g of car.mech.group.children) g.visible = bonnet ? ['engine', 'radiator', 'inverter', 'motor'].includes(g.userData.part) : true;
    } else for (const g of car.mech.group.children) g.visible = true;
    if (xray) for (const a of car.mech.anim) if (!picked || picked === a.part) a.f(picked ? t : t * .45);
    if (spin) car.wheels.forEach(w => { w.spin.rotation.z -= dt * 3 * Math.sign(Math.cos(w.group.rotation.y)); });
    if (mode === 'out') { orbit.autoRotate = spin; orbit.update(); }
    else {
      const dir = V(Math.cos(look.pitch) * Math.cos(look.yaw), Math.sin(look.pitch), Math.cos(look.pitch) * Math.sin(look.yaw));
      if (mode === 'in') { cam.position.copy(car.interior.eye); }
      else {
        dir.set(-Math.cos(look.pitch) * Math.cos(look.yaw), Math.sin(look.pitch), -Math.cos(look.pitch) * Math.sin(look.yaw));
        const fwd = V(dir.x, 0, dir.z).normalize(), side = V(-fwd.z, 0, fwd.x);
        const next = walk.pos.clone().addScaledVector(fwd, walk.move.f * dt * 2.2).addScaledVector(side, walk.move.s * dt * 2.2);
        const hx = car.P.L / 2 + .35, hz = car.P.W / 2 + .35;
        if (Math.abs(next.x) < hx && Math.abs(next.z) < hz) { if (Math.abs(walk.pos.x) >= hx) next.x = walk.pos.x; else next.z = walk.pos.z; }
        next.x = clamp(next.x, -9, 9); next.z = clamp(next.z, -9, 9); walk.pos.copy(next); cam.position.copy(next);
      }
      cam.lookAt(cam.position.clone().add(dir));
    }
    renderer.render(scene, cam);
  }
  const ro = new ResizeObserver(resize);
  function attach(el2) { host = el2; host.appendChild(el); ro.disconnect(); ro.observe(host); resize(); }
  attach(host);
  raf = requestAnimationFrame(loop);
  return {
    attach, setCar, toggle, setLights, setXray, setView, highlight,
    setPaint: c => { if (car) { car.M.paint.color.set(c); car.M.winPaint.color.set(c); } },
    setSpin: v => { spin = v; },
    crouch: () => { walk.pos.y = walk.pos.y > 1.2 ? .8 : 1.62; },
    walk: (f, s) => { walk.move.f = f; walk.move.s = s; },
    zoom: k => { if (mode === 'out') { const off = cam.position.clone().sub(orbit.target); off.setLength(clamp(off.length() * k, orbit.minDistance, orbit.maxDistance)); cam.position.copy(orbit.target).add(off); } else { cam.fov = clamp(cam.fov * k, 35, 95); cam.updateProjectionMatrix(); } },
    parts: () => car ? [...new Set(car.mech.group.children.map(c => c.userData.part))] : [],
    has: n => !!(car && car.pivots[n]),
    state: () => ({mode, xray, lightsOn, spin, picked, open: car ? Object.fromEntries(Object.entries(car.pivots).map(([k, p]) => [k, p.target])) : {}}),
    dispose: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); disposeCar(); renderer.dispose(); el.remove(); }
  };
}
export {PROFILES, profileFor};
