// Grove moodboard, round 2: the root map, runes, four finishes. Rutile, 29 November 2026,
// from melon's notes on round 1. Needs made.js loaded first (it lends Plate and the dither).
'use strict';
(() => {
const { INK, Plate, line, cedar, fbm, rng, clamp, keep } = window.GROVE_MADE;
const GLOW = '#b8f0c8', CORD = '#3f6f63', BARK = '#4a5640';

const bez = (a, c1, c2, b, n) => {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t;
    out.push([u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
              u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]); }
  return out;
};
// A polyline in dots; w dots wide; every > 1 leaves gaps, for threads at rest.
const stroke = (p, pts, col, a = 1, w = 1, every = 1) => {
  for (let i = 1; i < pts.length; i++) for (const [x, y] of line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])) {
    if (every > 1 && (x + y) % every) continue;
    for (let k = 0; k < w; k++) p.dot(x + k - (w >> 1), y, col, a);
  }
};

// ---------------------------------------------------------------- the root map
// The folders as roots under the ground, the places you pin as the trees above it, and fungal
// threads between files that belong together wherever they live.
const TREE = { name: '~', kids: [
  { name: 'Pictures', kids: [
    { name: '2026-10', files: ['IMG_4120.heic', 'IMG_4121.heic', 'IMG_4133.heic'] },
    { name: 'Trips', kids: [
      { name: 'Kyoto', files: ['IMG_3001.heic', 'IMG_3002.heic', 'temple.heic'] },
      { name: 'Lisbon', files: ['IMG_2210.heic', 'tram.mov'] }] }] },
  { name: 'Documents', kids: [
    { name: 'Taxes', files: ['2025.pdf', 'receipt-0412.pdf'] },
    { name: 'Letters', files: ['to-the-bank.md'] }] },
  { name: 'Development', kids: [
    { name: 'grove', files: ['intent.md', 'mock.html'] },
    { name: 'hearth', files: ['README.md'] }] },
  { name: 'Downloads', files: ['kyoto-map.pdf', 'receipt-0412.pdf', 'IMG_4121.heic', 'statement.pdf'] }] };
const LINKS = [
  ['Downloads/kyoto-map.pdf', 'Pictures/Trips/Kyoto/IMG_3001.heic', 'same trip'],
  ['Downloads/kyoto-map.pdf', 'Pictures/Trips/Kyoto/temple.heic', 'same trip'],
  ['Downloads/receipt-0412.pdf', 'Documents/Taxes/receipt-0412.pdf', 'same file'],
  ['Downloads/IMG_4121.heic', 'Pictures/2026-10/IMG_4121.heic', 'same file'],
  ['Pictures/2026-10/IMG_4133.heic', 'Pictures/Trips/Kyoto/IMG_3002.heic', 'same day'],
  ['Pictures/Trips/Lisbon/IMG_2210.heic', 'Pictures/Trips/Kyoto/IMG_3001.heic', 'same camera'],
  ['Development/grove/mock.html', 'Pictures/2026-10/IMG_4120.heic', 'uses'],
  ['Development/hearth/README.md', 'Development/grove/intent.md', 'links to'],
  ['Downloads/statement.pdf', 'Documents/Letters/to-the-bank.md', 'mentioned in'],
];
const kindOf = (f) => /\.(heic|jpg|png)$/i.test(f) ? 'photo' : /\.(mov|mp4)$/i.test(f) ? 'video' : /\.(md|html|js)$/i.test(f) ? 'code' : 'doc';
const KCOL = { photo: INK.gold, video: INK.pink, code: INK.phos, doc: INK.text };

function buildMap(W, gy) {
  const dirs = [], files = [], byPath = new Map();
  let leaf = 0;
  const walk = (n, depth, path, parent) => {
    const d = { name: n.name, path, depth, parent, kids: [], files: [], kind: 'dir' };
    dirs.push(d); byPath.set(path, d);
    for (const k of n.kids || []) d.kids.push(walk(k, depth + 1, path === '~' ? k.name : `${path}/${k.name}`, d));
    (n.files || []).forEach((f, j) => {
      const fp = (path === '~' ? '' : `${path}/`) + f, fn = { name: f, path: fp, depth: depth + 1, parent: d, kind: kindOf(f), leaf: leaf++, j };
      d.files.push(fn); files.push(fn); byPath.set(fp, fn);
    });
    return d;
  };
  const root = walk(TREE, 0, '~', null), margin = 16, step = (W - 2 * margin) / (leaf - 1);
  for (const f of files) f.x = margin + f.leaf * step;
  const place = (d) => { d.kids.forEach(place); const xs = [...d.kids, ...d.files].map((n) => n.x); d.x = xs.reduce((a, b) => a + b, 0) / xs.length; d.y = d.depth ? gy + 6 + d.depth * 34 : gy; };
  place(root);
  for (const f of files) f.y = f.parent.y + 18 + (f.j % 2) * 7;
  return { root, dirs, files, byPath };
}
function segment(a, b, seed) {
  const dy = b.y - a.y, n = Math.max(8, Math.ceil(Math.hypot(b.x - a.x, dy) * 1.5));
  return bez([a.x, a.y], [a.x, a.y + dy * 0.7], [b.x, b.y - dy * 0.6], [b.x, b.y], n)
    .map(([x, y], i, arr) => { const t = i / (arr.length - 1); return [x + Math.sin(t * Math.PI) * 4 * (fbm(t * 4 + seed, seed * 1.7) - 0.5), y]; });
}
function thread(a, b, H) {
  const deep = Math.min(H - 5, Math.max(a.y, b.y) + 12 + Math.abs(a.x - b.x) * 0.14);
  return bez([a.x, a.y], [a.x, deep], [b.x, deep], [b.x, b.y], Math.ceil(Math.abs(a.x - b.x) * 1.8 + 30));
}
const inside = (n, d) => d.path === '~' || n.path.startsWith(`${d.path}/`);
const ancestry = (n) => { const out = []; while (n && n.parent) { out.push(n); n = n.parent; } return out; };

function rootMap(canvas, { W = 360, H = 200, s = 3, select = 'Downloads/kyoto-map.pdf', onSelect = () => {}, still = false } = {}) {
  const gy = 34, map = buildMap(W, gy), links = [];
  let seed = 1;
  for (const n of [...map.dirs, ...map.files]) if (n.parent) n.up = segment(n.parent, n, seed++ * 1.37);
  for (const [a, b, kind] of LINKS) { const l = { a: map.byPath.get(a), b: map.byPath.get(b), kind }; if (l.a && l.b) { l.pts = thread(l.a, l.b, H); links.push(l); } }
  const fileDot = (p, f, bright) => {
    const c = KCOL[f.kind], x = Math.round(f.x), y = Math.round(f.y);
    p.disc(x, y, bright ? 4 : 3, c, bright ? 0.4 : 0.2);
    p.layer(() => [c, 1], x - 1, y - 1, x + 1, y + 1);
  };
  let base;
  const buildBase = (hide) => {
    const r = rng(5), p = new Plate(W, H).fill(INK.deep);
    p.layer((x, y) => [INK.ground, clamp((y / gy) ** 1.4 * 0.9 + 0.25 * (fbm(x / 30, y / 8) - 0.5))], 0, 0, W, gy);
    for (let i = 0; i < 30; i++) p.dot(r() * W, r() * gy * 0.6, INK.dim, 0.6);
    for (const d of map.root.kids) cedar(p, d.x, gy, 19 + r() * 6, 5, INK.cedar, 1, 4);
    cedar(p, map.root.x, gy, 30, 7, INK.black, 1, 5);
    p.layer(() => [INK.soil, 1], 0, gy + 1, W, H);
    p.layer((x, y) => [INK.rule, 0.16 * fbm(x / 7, y / 4)], 0, gy + 1, W, H);
    p.line(0, gy, W, gy, INK.cedar);
    for (const l of links) if (l.a !== hide && l.b !== hide) stroke(p, l.pts, CORD, 1, 1, 2);
    for (const n of map.dirs) if (n.up) stroke(p, n.up, BARK, 1, Math.max(1, 4 - n.depth));
    for (const f of map.files) if (f !== hide) stroke(p, f.up, BARK, 1, 1);
    for (const d of map.dirs) { p.disc(d.x, d.y, 2, INK.rule); p.ring(d.x, d.y, 2, INK.fog); }
    for (const f of map.files) if (f !== hide) fileDot(p, f, false);
    base = p;
  };
  buildBase(null);

  let sel = map.byPath.get(select) || null, move = null, frameNo = 0;
  const tied = (n) => n.kind === 'dir'
    ? links.filter((l) => inside(l.a, n) !== inside(l.b, n))
    : links.filter((l) => l.a === n || l.b === n);
  const draw = () => {
    const p = new Plate(W, H); p.c = base.c.slice();
    if (sel) {
      const mine = tied(sel);
      for (const l of mine) { stroke(p, l.pts, INK.phos); l.pts.forEach(([x, y], i) => { if (i % 12 === 6) p.disc(Math.round(x), Math.round(y), 1, INK.phos, 0.45); }); }
      for (const n of ancestry(sel)) stroke(p, n.up, INK.moss, 1, n.kind === 'dir' ? Math.max(1, 4 - n.depth) : 1);
      for (const n of ancestry(sel)) if (n.kind === 'dir') p.ring(n.x, n.y, 2, INK.moss);
      for (const l of mine) { const far = inside(l.a, sel) || l.a === sel ? l.b : l.a; fileDot(p, far, true); }
      if (sel.kind === 'file') fileDot(p, sel, true);
      p.ring(Math.round(sel.x), Math.round(sel.y), sel.kind === 'dir' ? 4 : 5, INK.text);
    }
    if (move && move.k != null) shimmer(p);
    if (move && move.flash) p.ring(Math.round(move.f.x), Math.round(move.f.y), move.flash, INK.phos, 0.6);
    p.paint(canvas, s); frameNo++;
  };
  // the move: what crosses is seen only as the forest drawn a dot aside, along the root it travels
  const shimmer = (p) => {
    const pts = move.pts, k = Math.floor(move.k * (pts.length - 1));
    for (let i = Math.max(0, k - 18); i <= k; i++) {
      const fade = 1 - (k - i) / 19, [px, py] = pts[i];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy); if (d > 2.4) continue;
        const x = Math.round(px + dx), y = Math.round(py + dy), sx = x + Math.round(2 * Math.sin(frameNo / 2 + y / 3));
        const c = base.at(clamp(sx, 0, W - 1), y); if (c) p.dot(x, y, c);
        if (d > 1.6) p.dot(x, y, INK.phos, 0.4 * fade);
      }
    }
  };
  const route = (f, toDir, dest) => {
    const anc = new Set(); for (let d = toDir; d; d = d.parent) anc.add(d);
    const pts = []; let n = f;
    while (!anc.has(n)) { pts.push(...n.up.slice().reverse()); n = n.parent; }
    const chain = []; for (let d = toDir; d !== n; d = d.parent) chain.push(d);
    for (const c of chain.reverse()) pts.push(...c.up);
    pts.push(...segment(toDir, dest, 77));
    return pts;
  };
  const relocate = (f, dir, x, y, up) => { f.parent = dir; f.x = x; f.y = y; f.up = up || segment(dir, f, 99); for (const l of links) if (l.a === f || l.b === f) l.pts = thread(l.a, l.b, H); };
  const movingFile = map.byPath.get('Downloads/kyoto-map.pdf'), destDir = map.byPath.get('Pictures/Trips/Kyoto');
  const home = { dir: movingFile.parent, x: movingFile.x, y: movingFile.y, up: movingFile.up };
  const dest = { x: destDir.x + 4, y: destDir.y + 33 };
  // a timeline in milliseconds: rest with its threads lit, cross, arrive with its threads following
  const at = (ms) => {
    const T = ms % 9000;
    if (T < 2200) { if (move) { relocate(movingFile, home.dir, home.x, home.y, home.up); buildBase(null); move = null; } sel = movingFile; }
    else if (T < 5200) {
      if (!move || move.k == null) { relocate(movingFile, home.dir, home.x, home.y, home.up); buildBase(movingFile); move = { f: movingFile, pts: route(movingFile, destDir, dest) }; }
      sel = null; move.k = (T - 2200) / 3000; move.flash = 0;
    } else {
      if (!move || move.k != null) { relocate(movingFile, destDir, dest.x, dest.y); buildBase(null); move = { f: movingFile, k: null }; }
      sel = movingFile; move.flash = T < 5900 ? 3 + Math.floor((T - 5200) / 100) : 0;
    }
    draw();
  };
  let hovering = false, t0 = performance.now(), paused = 0;
  const pick = (ev) => {
    const r = canvas.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
    let best = null, bd = 7;
    for (const n of [...map.files, ...map.dirs]) { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; } }
    return best;
  };
  canvas.addEventListener('pointermove', (ev) => {
    if (!hovering) { hovering = true; paused = performance.now(); if (move) { relocate(movingFile, home.dir, home.x, home.y, home.up); buildBase(null); move = null; } }
    const n = pick(ev); if (n && n !== sel) { sel = n; draw(); onSelect(n, tied(n)); }
  });
  canvas.addEventListener('pointerleave', () => { hovering = false; t0 += performance.now() - paused; sel = movingFile; draw(); onSelect(sel, tied(sel)); });
  draw(); onSelect(sel, tied(sel)); keep(canvas, draw);
  if (!still) {
    let seen = false, last = 0;
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(canvas);
    const tick = (now) => { if (seen && !hovering && !document.hidden && now - last >= 66) { last = now; at(now - t0); } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  const pos = (path) => { const n = map.byPath.get(path); return n && { x: n.x / W, y: n.y / H }; };
  return { at, pos, select: (path) => { sel = map.byPath.get(path); draw(); onSelect(sel, tied(sel)); }, top: map.root.kids.map((d) => ({ name: d.name, x: d.x / W, y: (gy - 24) / H })), W, H };
}

// ---------------------------------------------------------------- runes
// One grammar: every place is a stave. A kind of place adds its sign; a place you made carries
// its initial in Ogham, the old Irish alphabet whose letters are traditionally named for trees.
const ST = [[0.5, 0.04], [0.5, 0.96]];
const RUNES = {
  home: [ST, [[0.16, 0.38], [0.5, 0.06], [0.84, 0.38]]],
  desktop: [[[0.5, 0.32], [0.5, 0.96]], [[0.2, 0.06], [0.8, 0.06], [0.8, 0.32], [0.2, 0.32], [0.2, 0.06]]],
  documents: [ST, [[0.5, 0.26], [0.88, 0.26]], [[0.5, 0.48], [0.88, 0.48]]],
  pictures: [ST, [[0.5, 0.26], [0.82, 0.5], [0.5, 0.74], [0.18, 0.5], [0.5, 0.26]]],
  music: [ST, [[0.5, 0.06], [0.84, 0.24]], [[0.5, 0.3], [0.84, 0.48]]],
  downloads: [ST, [[0.16, 0.62], [0.5, 0.96], [0.84, 0.62]]],
  development: [ST, [[0.32, 0.32], [0.1, 0.5], [0.32, 0.68]], [[0.68, 0.32], [0.9, 0.5], [0.68, 0.68]]],
  applications: [[[0.5, 0.36], [0.5, 0.96]], { c: [0.5, 0.2], r: 0.16 }],
  trips: [ST, [[0.5, 0.64], [0.86, 0.28]], { dot: [0.86, 0.22] }],
  archive: [ST, [[0.18, 0.34], [0.82, 0.62]], [[0.82, 0.34], [0.18, 0.62]]],
  shared: [ST, [[0.5, 0.56], [0.86, 0.36]], [[0.86, 0.16], [0.86, 0.72]]],
  compost: [ST, [[0.5, 0.94], [0.14, 0.8], [0.26, 0.6], [0.5, 0.68]]],
};
// aicme: R strokes right, L strokes left, D across on a slant, A short notches across
const OGHAM = { b: 'R1', p: 'R1', l: 'R2', f: 'R3', v: 'R3', w: 'R3', s: 'R4', n: 'R5', h: 'L1', d: 'L2', t: 'L3', c: 'L4', k: 'L4', q: 'L5', m: 'D1', g: 'D2', z: 'D4', x: 'D4', r: 'D5', a: 'A1', o: 'A2', u: 'A3', e: 'A4', i: 'A5', j: 'A5', y: 'A5' };
function oghamParts(name) {
  const code = OGHAM[name[0].toLowerCase()] || 'A1', side = code[0], n = +code[1], sp = 0.18, y0 = 0.5 + ((n - 1) * sp) / 2, parts = [ST];
  for (let i = 0; i < n; i++) {
    const y = y0 - i * sp;
    parts.push(side === 'R' ? [[0.5, y], [0.86, y]] : side === 'L' ? [[0.14, y], [0.5, y]] : side === 'D' ? [[0.2, y + 0.08], [0.8, y - 0.08]] : [[0.36, y], [0.64, y]]);
  }
  return parts;
}
function rune(canvas, spec, { px = 16, s = 1, col = INK.text, bg = null } = {}) {
  const p = new Plate(px, px); if (bg) p.fill(bg);
  const pad = Math.max(2, Math.round(px * 0.14)), span = px - 1 - 2 * pad, U = ([x, y]) => [pad + x * span, pad + y * span];
  const parts = spec.startsWith('ogham:') ? oghamParts(spec.slice(6)) : RUNES[spec];
  for (const part of parts) {
    if (part.c) { const [cx, cy] = U(part.c); p.ring(Math.round(cx), Math.round(cy), Math.max(1, Math.round(part.r * span)), col); continue; }
    if (part.dot) { const [x, y] = U(part.dot); p.dot(x, y, col); continue; }
    for (let i = 1; i < part.length; i++) { const a = U(part[i - 1]), b = U(part[i]); p.line(a[0], a[1], b[0], b[1], col); }
  }
  return p.paint(canvas, s);
}

// ---------------------------------------------------------------- one scene, four finishes
// A root in the dark, three small glowing caps growing from it, cords running off to a board.
const SCENE = {
  ground: 0.16,
  roots: [
    { w: 3, pts: bez([0.3, 0.16], [0.3, 0.4], [0.45, 0.42], [0.46, 0.6], 24) },
    { w: 2, pts: bez([0.46, 0.6], [0.47, 0.75], [0.3, 0.8], [0.22, 0.97], 24) },
    { w: 2, pts: bez([0.46, 0.6], [0.5, 0.7], [0.6, 0.72], [0.64, 0.97], 24) },
    { w: 1, pts: bez([0.37, 0.38], [0.25, 0.45], [0.15, 0.5], [0.06, 0.64], 20) },
  ],
  caps: [[0.52, 0.64, 0.05], [0.58, 0.69, 0.036], [0.47, 0.71, 0.03]],
  cords: [bez([0.56, 0.7], [0.68, 0.86], [0.76, 0.52], [0.86, 0.6], 30), bez([0.6, 0.74], [0.64, 0.95], [0.8, 0.94], [0.86, 0.82], 30)],
  traces: [[[0.86, 0.6], [0.92, 0.6], [0.92, 0.46], [1.02, 0.46]], [[0.86, 0.82], [0.95, 0.82], [1.02, 0.75]], [[0.92, 0.6], [0.92, 0.7], [1.02, 0.7]]],
  vias: [[0.86, 0.6], [0.86, 0.82], [0.92, 0.46]],
  spores: [[0.5, 0.5], [0.6, 0.52], [0.55, 0.44], [0.66, 0.58], [0.44, 0.55], [0.63, 0.4]],
};
function capShape(cx, cy, r) { // a bell on a thin stem; cy is where the stem meets the root
  const top = cy - r * 2.2, pts = [];
  for (let a = 0; a <= 16; a++) { const t = (a / 16) * Math.PI; pts.push([cx - Math.cos(t) * r, top + r * 0.75 - Math.sin(t) * r * 0.75]); }
  return { stem: [[cx, cy], [cx, top + r * 0.7]], cap: pts, top };
}
function finishPlate(W, H, glow) {
  const p = new Plate(W, H).fill(INK.deep), gy = Math.round(SCENE.ground * H), U = ([x, y]) => [x * W, y * H];
  p.layer((x, y) => [INK.ground, clamp((y / gy) ** 1.3 * 0.8 + 0.2 * (fbm(x / 20, y / 6) - 0.5))], 0, 0, W, gy);
  p.layer(() => [INK.soil, 1], 0, gy, W, H);
  p.layer((x, y) => [INK.rule, 0.2 * fbm(x / 6, y / 4)], 0, gy, W, H);
  p.line(0, gy, W, gy, INK.cedar);
  for (const c of SCENE.caps) { // a halo that thins with distance, so the glow has no edge
    const cx = c[0] * W, cy = (c[1] - c[2] * 1.6) * H, R = c[2] * W * 2.8;
    p.layer((x, y) => { const d = Math.hypot(x - cx, y - cy) / R; return d < 1 ? [INK.phos, 0.4 * (1 - d) ** 2] : null; }, Math.floor(cx - R), Math.floor(cy - R), Math.ceil(cx + R) + 1, Math.ceil(cy + R) + 1);
  }
  for (const r of SCENE.roots) stroke(p, r.pts.map(U), BARK, 1, Math.max(1, Math.round((r.w * W) / 120)));
  if (glow !== 'lines') {
    for (const c of SCENE.cords) stroke(p, c.map(U), INK.phos, 0.85);
    for (const t of SCENE.traces) stroke(p, t.map(U), INK.gold);
    for (const v of SCENE.vias) p.ring(Math.round(v[0] * W), Math.round(v[1] * H), Math.max(1, Math.round(W / 60)), INK.gold);
  }
  for (const c of SCENE.caps) {
    const sh = capShape(c[0] * W, c[1] * H, c[2] * W);
    stroke(p, sh.stem, GLOW, 0.8);
    const xs = sh.cap.map((q) => q[0]);
    p.layer((x, y) => { const t = (x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs)); const h = Math.sin(t * Math.PI) * c[2] * W * 0.75; return y >= sh.top + c[2] * W * 0.75 - h && y <= sh.top + c[2] * W * 0.75 ? [GLOW, 1] : null; },
      Math.floor(Math.min(...xs)), Math.floor(sh.top - 1), Math.ceil(Math.max(...xs)) + 1, Math.ceil(sh.top + c[2] * W) + 1);
  }
  for (const sp of SCENE.spores) p.dot(sp[0] * W, sp[1] * H, GLOW);
  return p;
}
function glowOver(canvas, draw, blur, alpha) {
  const g = canvas.getContext('2d'), o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height;
  draw(o.getContext('2d'));
  g.save(); g.filter = `blur(${blur}px)`; g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha; g.drawImage(o, 0, 0); g.restore();
}
function vecNet(g, Wp, Hp, { blur = 6, width = 1.2 } = {}) {
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * Wp, y * Hp) : g.moveTo(x * Wp, y * Hp))); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = INK.phos; g.shadowBlur = blur; g.strokeStyle = INK.phos; g.lineWidth = width;
  for (const c of SCENE.cords) { P(c); g.stroke(); }
  g.shadowColor = INK.gold; g.strokeStyle = INK.gold;
  for (const t of SCENE.traces) { P(t); g.stroke(); }
  for (const v of SCENE.vias) { g.beginPath(); g.arc(v[0] * Wp, v[1] * Hp, Wp / 80, 0, Math.PI * 2); g.stroke(); }
  g.restore();
}
function finish(canvas, which, { Wp = 360, Hp = 240 } = {}) {
  if (which === 'coarse') return finishPlate(90, 60).paint(canvas, 4);
  if (which === 'fine-glow') {
    const p = finishPlate(180, 120); p.paint(canvas, 2);
    const bright = new Set([INK.phos, INK.gold, GLOW]);
    glowOver(canvas, (o) => { const q = new Plate(180, 120); q.c = p.c.map((c) => (bright.has(c) ? c : null)); const tmp = document.createElement('canvas'); q.paint(tmp, 2); o.drawImage(tmp, 0, 0); }, 5, 0.9);
    return canvas;
  }
  if (which === 'dots-lines') {
    finishPlate(120, 80, 'lines').paint(canvas, 3);
    vecNet(canvas.getContext('2d'), Wp, Hp, { blur: 8, width: 1 });
    return canvas;
  }
  // glowing lines: no dots at all, the way a vector display draws
  canvas.width = Wp; canvas.height = Hp;
  const g = canvas.getContext('2d'), gy = SCENE.ground * Hp;
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, INK.deep); sky.addColorStop(1, INK.ground);
  g.fillStyle = sky; g.fillRect(0, 0, Wp, gy); g.fillStyle = INK.soil; g.fillRect(0, gy, Wp, Hp - gy);
  g.strokeStyle = INK.cedar; g.beginPath(); g.moveTo(0, gy + 0.5); g.lineTo(Wp, gy + 0.5); g.stroke();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of SCENE.roots) { g.strokeStyle = BARK; g.lineWidth = r.w * 1.6; g.beginPath(); r.pts.forEach(([x, y], i) => (i ? g.lineTo(x * Wp, y * Hp) : g.moveTo(x * Wp, y * Hp))); g.stroke(); }
  vecNet(g, Wp, Hp, { blur: 10, width: 1.4 });
  g.save(); g.shadowColor = GLOW; g.shadowBlur = 14; g.strokeStyle = GLOW; g.fillStyle = 'rgba(184,240,200,0.18)'; g.lineWidth = 1.2;
  for (const c of SCENE.caps) {
    const sh = capShape(c[0] * Wp, c[1] * Hp, c[2] * Wp);
    g.beginPath(); g.moveTo(...sh.stem[0]); g.lineTo(...sh.stem[1]); g.stroke();
    g.beginPath(); sh.cap.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = GLOW; for (const sp of SCENE.spores) { g.beginPath(); g.arc(sp[0] * Wp, sp[1] * Hp, 1.2, 0, Math.PI * 2); g.fill(); }
  g.restore();
  return canvas;
}

window.GROVE_MADE2 = { rootMap, rune, RUNES, OGHAM, finish, GLOW, CORD, BARK };
})();
