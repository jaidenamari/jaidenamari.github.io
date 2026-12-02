// Grove moodboard: the made pieces. Rutile, 29 November 2026.
// Everything is dots on a grid of thresholds that keeps still (after the shader at doll.systems);
// a layer's alpha is how many of its dots are lit, so mist, glow and distance are all the same trick.
// Inks: Grove's dusk and birch (docs/mock-round-2), with two lights from the net: phosphor, and a
// pink from madoromi's autumn night (the-moonwitch/madoromi, MPL 2.0).
'use strict';

const INK = {
  deep: '#0b0f0a', ground: '#171b15', panel: '#1c211a', lift: '#273024', rule: '#3b4636',
  soil: '#11150f', cedar: '#2c4128', fog: '#5f6e5a', moss: '#a9c58a', text: '#dcd4c1', dim: '#afa994',
  gold: '#e3b15c', phos: '#7fd6c0', pink: '#ffb6cc', black: '#070a06',
  paper: '#f1ebdd', bark: '#302b23', bmoss: '#3a5730', bgold: '#6a4600', bphos: '#0f5e52', bpanel: '#e9e2d1',
};

// 8 by 8 ordered thresholds.
const BAYER = new Float32Array(64);
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  let v = 0;
  for (let i = 0; i < 3; i++) v += (2 * (((x >> i) ^ (y >> i)) & 1) + ((y >> i) & 1)) * 4 ** (2 - i);
  BAYER[y * 8 + x] = (v + 0.5) / 64;
}
const lit = (t, x, y) => t > BAYER[(y & 7) * 8 + (x & 7)];

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); n += a; f *= 2; a *= 0.5; }
  return s / n;
}
function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// A plate: one colour per dot, painted in layers.
class Plate {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); }
  fill(col) { this.c.fill(col); return this; }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : null; }
  dot(x, y, col, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (a >= 1 || lit(a, x, y)) this.c[y * this.w + x] = col;
  }
  // fn(x, y) gives [colour, alpha] or nothing; box limits the work.
  layer(fn, x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) {
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) {
      const r = fn(x, y); if (r) this.dot(x, y, r[0], r[1]);
    }
    return this;
  }
  line(x0, y0, x1, y1, col, a = 1) { for (const [x, y] of line(x0, y0, x1, y1)) this.dot(x, y, col, a); }
  ring(cx, cy, r, col, a = 1) {
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++)
      if (Math.abs(Math.hypot(i, j) - r) <= 0.5) this.dot(cx + i, cy + j, col, a);
  }
  disc(cx, cy, r, col, a = 1) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j) <= r + 0.15) this.dot(cx + i, cy + j, col, a);
  }
  // One putImageData at a dot per pixel, then one scaled copy: a few draw calls, not one per dot.
  // The small canvas and its pixels are kept per size, so a moving piece makes no new canvas each frame.
  paint(canvas, s) {
    const { w, h } = this, k = `${w}x${h}`;
    let sc = SCRATCH.get(k);
    if (!sc) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const img = new ImageData(w, h); sc = { g: cv.getContext('2d'), cv, img, px: new Uint32Array(img.data.buffer) }; SCRATCH.set(k, sc); }
    sc.px.fill(0);
    for (let i = 0; i < this.c.length; i++) if (this.c[i]) sc.px[i] = rgba(this.c[i]);
    sc.g.putImageData(sc.img, 0, 0);
    if (canvas.width !== w * s) canvas.width = w * s;
    if (canvas.height !== h * s) canvas.height = h * s;
    const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(sc.cv, 0, 0, w * s, h * s);
    return canvas;
  }
}
const SCRATCH = new Map();

// A browser may drop a canvas's pixels while its tab is in the background and never ask the page
// for them again; an image it can always decode again. So a finished piece is handed over as an
// image with the canvas's attributes, and a moving one is repainted whenever the page comes back.
function asImage(canvas) {
  const img = new Image();
  for (const a of canvas.attributes) img.setAttribute(a.name, a.value);
  img.width = canvas.width; img.height = canvas.height; img.alt = ''; img.classList.add('px');
  img.src = canvas.toDataURL();
  if (canvas.parentNode) canvas.replaceWith(img);
  return img;
}
function keep(canvas, repaint) {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) repaint(); });
  addEventListener('pageshow', (e) => { if (e.persisted) repaint(); });
  canvas.addEventListener('contextrestored', repaint);
}
// '#rrggbb' or 'rgb(r,g,b)' as one little-endian RGBA word, remembered.
const RGBA = new Map();
function rgba(col) {
  let v = RGBA.get(col);
  if (v === undefined) {
    const [r, g, b] = col[0] === '#' ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : col.match(/\d+/g).map(Number);
    v = (255 << 24 | b << 16 | g << 8 | r) >>> 0; RGBA.set(col, v);
  }
  return v;
}
function line(x0, y0, x1, y1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return out;
}

// A cedar: a spire in tiers, as the half-width at each row from its tip.
function cedar(p, cx, base, height, maxHalf, col, a = 1, tiers = 5) {
  const top = base - height;
  for (let y = Math.floor(top); y <= base; y++) {
    const f = (y - top) / height, tier = ((y - top) % (height / tiers)) / (height / tiers);
    const hw = Math.max(0.5, maxHalf * f * (0.62 + 0.38 * tier));
    for (let x = Math.ceil(cx - hw); x <= Math.floor(cx + hw); x++) p.dot(x, y, col, a);
  }
}

// ---------------------------------------------------------------- 1. canopy over the city
// Night cedars frame a clearing; through it, the towers of a wet city; cables strung tree to tree.
function canopy(canvas, { W = 400, H = 132, s = 3, seed = 7 } = {}) {
  const r = rng(seed), p = new Plate(W, H).fill(INK.deep), horizon = 98;
  p.layer((x, y) => [INK.ground, clamp((y / horizon) ** 1.7 + 0.35 * (fbm(x / 36 + 3, y / 12) - 0.5))], 0, 0, W, horizon);
  for (let i = 0; i < 70; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * 50); if (r() < 0.6) p.dot(x, y, INK.dim); }
  // the moon, a crescent, with its dark part faintly there
  const mx = Math.round(W * 0.72), my = 26, mr = 9;
  p.layer((x, y) => {
    const d = Math.hypot(x - mx, y - my), d2 = Math.hypot(x - mx + 5, y - my + 2);
    if (d < mr) return d2 < mr ? [INK.lift, 0.6] : [INK.text, 0.82 + 0.18 * fbm(x / 3, y / 3)];
    if (d < mr + 7) return [INK.lift, (1 - (d - mr) / 7) * 0.45];
  }, mx - 20, my - 20, mx + 20, my + 20);
  // the city, between the trees
  for (let x = 70; x < W - 60;) {
    const w = 4 + Math.floor(r() * 9), h = 14 + Math.floor(r() ** 2 * 62), top = horizon - h, far = r() < 0.5;
    p.layer(() => [far ? INK.lift : INK.panel, 1], x, top, x + w, horizon);
    for (let y = top + 2; y < horizon - 1; y += 2) for (let i = x + 1; i < x + w - 1; i += 2)
      if (r() < (far ? 0.07 : 0.13)) p.dot(i, y, r() < 0.72 ? INK.gold : INK.phos, far ? 0.55 : 1);
    if (r() < 0.3) { const ah = 3 + Math.floor(r() * 7); p.line(x + (w >> 1), top - ah, x + (w >> 1), top - 1, INK.rule); p.dot(x + (w >> 1), top - ah - 1, INK.pink); }
    if (!far && w >= 6 && r() < 0.28) { const y0 = top + 3 + Math.floor(r() * Math.max(1, h - 16)), len = 5 + Math.floor(r() * 8);
      p.line(x + w - 2, y0, x + w - 2, Math.min(horizon - 2, y0 + len), r() < 0.6 ? INK.pink : INK.phos); }
    x += w + (r() < 0.35 ? 1 : 0);
  }
  // mist at the foot of the towers
  p.layer((x, y) => { const g = Math.exp(-(((y - (horizon - 6)) / 11) ** 2)); return [INK.fog, g * 0.55 * fbm(x / 22, y / 6 + 9)]; }, 0, horizon - 34, W, horizon + 8);
  // far cedars, half in the mist
  for (let x = -4; x < W + 4; x += 5 + Math.floor(r() * 6)) {
    const inClear = x > 90 && x < W - 80;
    cedar(p, x, horizon + 10, (inClear ? 16 : 34) + r() * 22, 4 + r() * 3, INK.cedar, inClear ? 0.55 : 0.85);
  }
  // the ground
  p.layer((x, y) => [INK.soil, 1], 0, horizon + 6, W, H);
  p.layer((x, y) => [INK.cedar, 0.45 * fbm(x / 9, y / 4)], 0, horizon + 6, W, H);
  // near cedars, framing the clearing
  const near = [[8, 120, 15], [34, 104, 12], [62, 80, 9], [W - 70, 86, 10], [W - 40, 108, 13], [W - 12, 124, 15]];
  for (const [x, h, hw] of near) cedar(p, x, H + 4, h, hw, INK.black, 1, 7);
  // cables, tree to tree across the clearing, with lights strung on them
  const cables = [[34, 52, W - 40, 44, 16], [8, 40, 34, 46, 4], [W - 40, 40, W - 12, 34, 4], [62, 58, 150, H, 6]];
  for (const [x0, y0, x1, y1, sag] of cables) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.2);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t);
      p.dot(x, y, INK.rule);
      if (i % 15 === 7) { const c = (i / 15) % 3 < 1 ? INK.gold : INK.phos; p.disc(Math.round(x), Math.round(y) + 1, 2, c, 0.22); p.dot(x, y + 1, c); }
    }
  }
  // motes in the clearing
  for (let i = 0; i < 26; i++) { const x = 100 + r() * (W - 190), y = 60 + r() * 50; p.dot(x, y, INK.phos, 0.9); }
  return p.paint(canvas, s);
}

// ---------------------------------------------------------------- 2. the ghost in the roots
// One tree; under the ground its roots are routed like traces on a board, and the tap root is the
// name grove traced on the square of Saturn.
const KAMEA = { 4: [0, 0], 9: [1, 0], 2: [2, 0], 3: [0, 1], 5: [1, 1], 7: [2, 1], 8: [0, 2], 1: [1, 2], 6: [2, 2] };
const digits = (name) => [...name.toLowerCase()].filter((c) => c >= 'a' && c <= 'z').map((c) => ((c.charCodeAt(0) - 97) % 9) + 1);

function seal(p, name, ox, oy, cell, col, { bar = 3, ringR = 2 } = {}) {
  const ds = digits(name), pts = [];
  for (let i = 0; i < ds.length; i++) {
    if (i && ds[i] === ds[i - 1]) { // a doubled number: a small loop beside its cell, away from the middle
      const [cx, cy] = KAMEA[ds[i]], lx = ox + cx * cell + Math.sign(cx - 1 || 1) * Math.ceil(cell / 3), ly = oy + cy * cell + Math.sign(cy - 1) * Math.ceil(cell / 3);
      p.ring(lx, ly, Math.max(1, Math.round(cell / 5)), col); continue;
    }
    const [cx, cy] = KAMEA[ds[i]]; pts.push([ox + cx * cell, oy + cy * cell]);
  }
  for (let i = 1; i < pts.length; i++) p.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col);
  if (pts.length) p.ring(pts[0][0], pts[0][1], ringR, col);
  if (pts.length > 1) { const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
    p.line(bx - nx * bar, by - ny * bar, bx + nx * bar, by + ny * bar, col); }
}

function roots(canvas, { N = 180, s = 4, seed = 11 } = {}) {
  const r = rng(seed), p = new Plate(N, N).fill(INK.deep), gy = 68, cx = N >> 1;
  p.layer((x, y) => [INK.ground, clamp((y / gy) ** 1.5 + 0.3 * (fbm(x / 30, y / 10) - 0.5))], 0, 0, N, gy);
  for (let i = 0; i < 40; i++) p.dot(r() * N, r() * 36, INK.dim, 0.7);
  // crown and trunk
  p.layer((x, y) => {
    const dx = (x - cx) / 40, dy = (y - 26) / 22, d = Math.hypot(dx, dy) + 0.38 * (fbm(x / 7, y / 7) - 0.5);
    if (d < 1) return [INK.cedar, clamp(1.4 - d)];
  }, 0, 0, N, gy);
  p.layer((x, y) => { const dx = (x - cx + 10) / 30, dy = (y - 16) / 14; const d = Math.hypot(dx, dy) + 0.4 * (fbm(x / 6 + 4, y / 6) - 0.5); if (d < 1) return [INK.moss, (1 - d) * 0.55]; }, 0, 0, N, gy);
  for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); p.dot(cx + Math.cos(a) * d * 34, 26 + Math.sin(a) * d * 18, r() < 0.7 ? INK.phos : INK.gold); }
  for (let y = 36; y <= gy; y++) { const hw = 1 + (y - 36) / 14; for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) p.dot(x, y, INK.black); }
  // soil
  p.layer(() => [INK.soil, 1], 0, gy + 1, N, N);
  p.layer((x, y) => [INK.rule, 0.18 * fbm(x / 8, y / 5)], 0, gy + 1, N, N);
  p.line(0, gy, N, gy, INK.cedar);
  // the roots: traces that run straight and turn by eighths, a via where they part, a pad where they end
  // the tap root first: grove on the square, so the traces route round it
  seal(p, 'grove', cx - 24, gy + 50, 24, INK.gold, { bar: 5, ringR: 3 });
  // each trace keeps one dot of clearance from every other; the sigil is kept clear too
  const own = new Int32Array(N * N);
  const claim = (x, y, id) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (y + j) * N + x + i; if (!own[k]) own[k] = id; } };
  p.c.forEach((col, k) => { if (col === INK.gold) claim(k % N, Math.floor(k / N), -1); });
  const free = (x, y, id) => {
    if (x < 3 || y < gy + 3 || x > N - 4 || y > N - 4) return false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = own[(y + j) * N + x + i]; if (o && o !== id) return false; }
    return true;
  };
  const DIRS = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0]];
  const pads = [INK.gold, INK.text, INK.moss, INK.moss, INK.text, INK.gold, INK.pink];
  let nextId = 1, splits = 0;
  const grow = (x, y, di, depth, parent) => {
    const id = ++nextId, col = depth < 2 ? INK.phos : depth < 4 ? INK.moss : INK.fog;
    let steps = 6 + Math.floor(r() * (20 - depth * 2)), ran = 0;
    while (steps-- > 0) {
      const [dx, dy] = DIRS[di], nx = x + dx, ny = y + dy;
      // the first two dots leave the parent's clearance
      if (ran >= 2 && !free(nx, ny, id)) break;
      if (ran < 2 && (nx < 3 || nx > N - 4 || ny > N - 4 || (own[ny * N + nx] && own[ny * N + nx] !== parent && own[ny * N + nx] !== id))) break;
      x = nx; y = ny; ran++; claim(x, y, id); p.dot(x, y, col);
    }
    if (ran < 3) return;
    if (depth >= 6 || splits > 30 || r() < 0.08 * depth) { p.layer(() => [pads[Math.floor(r() * pads.length)], 1], x - 1, y - 1, x + 2, y + 2); return; }
    splits++; p.dot(x, y, INK.text);
    const turns = [di - 1, di + 1].filter((d) => d >= 0 && d < 5);
    if (di === 2) turns.push(r() < 0.5 ? 0 : 4);
    for (const d of turns) grow(x, y, d, depth + 1, id);
    if (r() < 0.35) grow(x, y, di, depth + 1, id);
  };
  for (const d of [1, 2, 3, 0, 4]) grow(cx, gy + 1, d, d === 2 ? 0 : 1, 0);
  return p.paint(canvas, s);
}

// ---------------------------------------------------------------- 3. the mark, at four sizes
// A cedar inside a ring of eight stones (the circle), one needle of light through it.
function icon(canvas, { N = 64, s = 8, ink = 'dusk', needle = true } = {}) {
  const d = ink === 'dusk', p = new Plate(N, N), R = N * 0.22, c = (N - 1) / 2;
  p.layer((x, y) => {
    const qx = Math.max(0, Math.abs(x - c) - (c - R)), qy = Math.max(0, Math.abs(y - c) - (c - R));
    if (Math.hypot(qx, qy) <= R) return [d ? INK.ground : INK.bpanel, 1];
  });
  if (d) {
    p.layer((x, y) => p.at(x, y) ? [INK.deep, clamp(0.7 - y / N)] : null);
    p.layer((x, y) => p.at(x, y) && (!p.at(x - 1, y) || !p.at(x + 1, y) || !p.at(x, y - 1) || !p.at(x, y + 1)) ? [INK.rule, 1] : null);
  }
  const stones = d ? INK.dim : INK.bark;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = N * 0.37; p.disc(Math.round(c + Math.cos(a) * rr), Math.round(c + Math.sin(a) * rr), Math.max(0, Math.round(N * 0.035)), stones); }
  cedar(p, c, N * 0.76, N * 0.56, N * 0.17, d ? INK.moss : INK.bmoss, 1, N >= 32 ? 4 : 2);
  p.dot(c, N * 0.2 - 1, d ? INK.gold : INK.bgold);
  if (needle && N >= 32) p.line(N * 0.28, N * 0.72, N * 0.72, N * 0.28, d ? INK.phos : INK.bphos);
  return p.paint(canvas, s);
}

// ---------------------------------------------------------------- 4. thermoptic
// Something walks through the grove unseen: inside its shape the forest is drawn a dot or two
// aside, and its edge catches the light now and then. For a long copy or move, while it runs.
function thermoptic(canvas, { W = 160, H = 132, s = 3 } = {}) {
  const tmp = document.createElement('canvas'), base = new Plate(W, H);
  const full = new Plate(400, 132); // draw the canopy once and cut a piece from its clearing
  { const c2 = document.createElement('canvas'); canopy(c2, { W: 400, H: 132, s: 1 }); const g = c2.getContext('2d').getImageData(0, 0, 400, 132).data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * 400 + x + 150) * 4; base.c[y * W + x] = `rgb(${g[i]},${g[i + 1]},${g[i + 2]})`; } }
  const inside = (x, y, t) => { // a tall cedar walking left to right
    const cx = ((t * 3) % (W + 60)) - 30, top = 24, bottom = 128, h = bottom - top;
    if (y < top || y > bottom) return false;
    const f = (y - top) / h, tier = ((y - top) % (h / 6)) / (h / 6);
    return Math.abs(x - cx) <= Math.max(1, 15 * f * (0.62 + 0.38 * tier));
  };
  let t = 0;
  const frame = () => {
    const p = new Plate(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (inside(x, y, t)) {
        const sx = x + Math.round(2 * Math.sin(y / 5 + t / 3)), col = base.c[y * W + clamp(sx, 0, W - 1)];
        p.c[y * W + x] = col;
        const edge = !inside(x - 1, y, t) || !inside(x + 1, y, t) || !inside(x, y - 1, t);
        if (edge) p.dot(x, y, INK.phos, 0.3 + 0.3 * Math.sin(t / 2 + y / 7));
      } else p.c[y * W + x] = base.c[y * W + x];
    }
    p.paint(canvas, s); t++;
  };
  frame(); keep(canvas, frame);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
  if (!still) { // eight frames a second, only while it is on screen; no queue of timers can build up
    let seen = false, last = 0;
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(canvas);
    const tick = (now) => { if (seen && !document.hidden && now - last >= 125) { last = now; frame(); } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  return canvas;
}

// ---------------------------------------------------------------- 5. sixteen-dot glyphs
// '#' the line, '+' the light. Drawn one dot at a time, to be crisp at 16 pixels.
const GLYPHS = {
  folder: ['................', '.......+........', '......+.+.......', '..####..+.......', '.#....#########.', '.#.............#', '.#.............#', '.#.............#', '.#.............#', '.#.............#', '.#.............#', '.#.............#', '..#############.', '................', '................', '................'],
  file: ['................', '...#######......', '...#.....##.....', '...#.....#.#....', '...#.....####...', '...#........#...', '...#.++++...#...', '...#........#...', '...#.++++++.#...', '...#........#...', '...#.+++....#...', '...#........#...', '...#........#...', '...##########...', '................', '................'],
  photo: ['................', '................', '.##############.', '.#............#.', '.#.........++.#.', '.#........+...#.', '.#....#...+...#.', '.#...###...++.#.', '.#...###...#..#.', '.#..#####.###.#.', '.#..#####.###.#.', '.#.#######.#..#.', '.#....#....#..#.', '.##############.', '................', '................'],
  archive: ['................', '................', '..############..', '..#....++....#..', '..############..', '...#...++...#...', '...#...++...#...', '...#..++++..#...', '...#..+..+..#...', '...#..++++..#...', '...#........#...', '...#........#...', '...##########...', '................', '................', '................'],
  disk: ['................', '......####......', '.....#....#.....', '....#......#....', '....#..++..#....', '...#..+..+..#...', '...#..+..+..#...', '...#...++...#...', '...#........#...', '...#........#...', '...#........#...', '...#........#...', '.##############.', '................', '................', '................'],
  network: ['................', '................', '...++......++...', '...++......++...', '....#......#....', '.....#....#.....', '......#..#......', '.......##.......', '.......++.......', '.......++.......', '......#..#......', '.....#....#.....', '....#......#....', '...++......++...', '...++......++...', '................'],
  trash: ['................', '........++......', '.......+..+.....', '......+..+......', '.......++.......', '................', '..############..', '...#........#...', '...#.#..#.#.#...', '...#.#..#.#.#...', '...#.#..#.#.#...', '...#........#...', '....########....', '................', '................', '................'],
  terminal: ['................', '.##############.', '.#............#.', '.#.+..........#.', '.#..+.........#.', '.#...+........#.', '.#..+.........#.', '.#.+...+++....#.', '.#............#.', '.#............#.', '.##############.', '................', '................', '................', '................', '................'],
  pin: ['................', '..........##....', '.........####...', '........#####...', '.........###....', '........#.......', '.......#........', '......#.........', '.....+..........', '....+...........', '...+............', '................', '................', '................', '................', '................'],
};
GLYPHS.circle = (() => { const g = Array.from({ length: 16 }, () => [...'................']);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.round(7.5 + Math.cos(a) * 5.5 - 0.5), y = Math.round(7.5 + Math.sin(a) * 5.5 - 0.5);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (g[y + dy]) g[y + dy][x + dx] = i % 2 ? '#' : '+'; }
  return g.map((r) => r.join('')); })();
function glyph(canvas, name, { s = 4, ink = 'dusk' } = {}) {
  const d = ink === 'dusk', p = new Plate(16, 16).fill(d ? INK.ground : INK.paper);
  GLYPHS[name].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') p.dot(x, y, d ? INK.text : INK.bark); else if (ch === '+') p.dot(x, y, d ? INK.moss : INK.bmoss); }));
  return p.paint(canvas, s);
}

// ---------------------------------------------------------------- 6. seals for places
function placeSeal(canvas, name, { s = 3, ink = 'dusk', col } = {}) {
  const d = ink === 'dusk', p = new Plate(16, 16);
  seal(p, name, 2, 2, 6, col || (d ? INK.moss : INK.bmoss), { bar: 2, ringR: 1 });
  return p.paint(canvas, s);
}

window.GROVE_MADE = { INK, canopy, roots, icon, thermoptic, glyph, placeSeal, GLYPHS, digits, Plate, line, cedar, lit, fbm, rng, clamp, rgba, asImage, keep };
