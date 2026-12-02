// Grove moodboard, round 4, study 2: the interface. Rutile, 1 December 2026.
// How the Ghost in the Shell films draw their computers, restated in Grove's dots, and then a pane
// drawn six ways beside a lit birch. Loads after made.js, made2.js and made4.js.
// The words are set in the page's fonts and then taken as dots, so the fonts must be loaded first.
'use strict';
(() => {
const { INK, Plate, fbm, rng, clamp } = window.GROVE_MADE;
const { GLOW, CORD } = window.GROVE_MADE2;
const { skeleton, draw, backdrop, floor, bloom, grove, DRESS, MOOD, BRIGHT, ROSE } = window.GROVE_MADE4;
const lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

// Three lights, each with the shade under it and the pale over it.
const LIGHT = {
  phos: { hi: GLOW, mid: INK.phos, lo: CORD, look: 'lit' },
  rose: { hi: INK.paper, mid: INK.pink, lo: ROSE, look: 'rose' },
  amber: { hi: INK.paper, mid: INK.gold, lo: INK.bgold, look: 'amber' },
};

// ---------------------------------------------------------------- words as dots
const FONT = { hud: () => '13px Cozette', serif: (px) => `500 ${px}px Fraunces`, sans: (px) => `500 ${px}px "DM Sans"` };
const SET = new Map();
function setting(str, font, px) {
  const css = FONT[font](px), key = css + '\n' + str;
  let t = SET.get(key);
  if (t) return t;
  const cv = document.createElement('canvas'); let g = cv.getContext('2d'); g.font = css;
  const w = Math.ceil(g.measureText(str).width) + 2, h = Math.ceil(px * 1.5);
  cv.width = w; cv.height = h; g = cv.getContext('2d', { willReadFrequently: true });
  g.font = css; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(str, 0, px);
  const d = g.getImageData(0, 0, w, h).data, on = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 112) on.push(x, y - px);
  t = { w: w - 2, on }; SET.set(key, t);
  return t;
}
// y is the baseline. Gives back the width in dots.
function text(p, str, x, y, col, { font = 'hud', px = 13, a = 1, right = false, center = false, upto = Infinity, shadow = null, clear = null } = {}) {
  const t = setting(str, font, px), x0 = Math.round(right ? x - t.w : center ? x - t.w / 2 : x);
  if (shadow) for (let i = 0; i < t.on.length; i += 2) p.dot(x0 + t.on[i] + 1, y + t.on[i + 1] + 1, shadow);
  if (clear) for (let i = 0; i < t.on.length; i += 2) { p.dot(x0 + t.on[i] - 1, y + t.on[i + 1], clear); p.dot(x0 + t.on[i] + 1, y + t.on[i + 1], clear); }
  for (let i = 0; i < t.on.length; i += 2) if (t.on[i] < upto) p.dot(x0 + t.on[i], y + t.on[i + 1], col, a);
  return t.w;
}

// ---------------------------------------------------------------- small shapes
const hl = (p, x0, x1, y, col, a = 1) => { for (let x = Math.round(x0); x <= x1; x++) p.dot(x, y, col, a); };
const vl = (p, x, y0, y1, col, a = 1) => { for (let y = Math.round(y0); y <= y1; y++) p.dot(x, y, col, a); };
const fillr = (p, r, col, a = 1) => p.layer(() => [col, a], r.x, r.y, r.x + r.w, r.y + r.h);
const box = (p, r, col, a = 1) => { hl(p, r.x, r.x + r.w - 1, r.y, col, a); hl(p, r.x, r.x + r.w - 1, r.y + r.h - 1, col, a); vl(p, r.x, r.y, r.y + r.h - 1, col, a); vl(p, r.x + r.w - 1, r.y, r.y + r.h - 1, col, a); };
function corners(p, r, n, col) {
  const x1 = r.x + r.w - 1, y1 = r.y + r.h - 1;
  for (const [x, y, dx, dy] of [[r.x, r.y, 1, 1], [x1, r.y, -1, 1], [r.x, y1, 1, -1], [x1, y1, -1, -1]]) for (let i = 0; i < n; i++) { p.dot(x + dx * i, y, col); p.dot(x, y + dy * i, col); }
}
function tri(p, cx, cy, h, col, a = 1) { for (let j = 0; j < h; j++) hl(p, cx - (h - 1 - j), cx + (h - 1 - j), cy + j, col, a); } // points down, tip at cy + h - 1
function arc(p, cx, cy, r, a0, a1, col, w = 1, a = 1) {
  const n = Math.ceil(Math.abs(a1 - a0) * r * 1.6) + 1;
  for (let i = 0; i <= n; i++) { const t = lerp(a0, a1, i / n); for (let k = 0; k < w; k++) p.dot(cx + Math.cos(t) * (r + k), cy + Math.sin(t) * (r + k), col, a); }
}
function reticle(p, cx, cy, C, r = 7) {
  p.ring(cx, cy, r, C.mid);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = r + 3; i < r + 8; i++) p.dot(cx + dx * i, cy + dy * i, C.hi);
}
const band = (p, a, b, w, col, al = 1) => { // a wide straight stroke
  const x0 = Math.floor(Math.min(a[0], b[0]) - w), x1 = Math.ceil(Math.max(a[0], b[0]) + w), y0 = Math.floor(Math.min(a[1], b[1]) - w), y1 = Math.ceil(Math.max(a[1], b[1]) + w);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  p.layer((x, y) => { const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) <= w / 2 ? [col, al] : null; }, x0, y0, x1, y1);
};
const speck = (i, j) => fbm(i * 7.31 + 3, j * 5.17 + 11, 1); // one number per cell

// ---------------------------------------------------------------- the board: eight things the films do
const BW = 280, BH = 176;
const DEVICE = {
  // 1995, the security system: floors as planes of light lying over each other, with small bright cells in them
  slabs(p) {
    p.fill(INK.black);
    const slabs = [[-78, 62, -14, 22, 0], [-22, 20, -74, 58, 10], [30, 84, -40, -6, 20]];
    p.layer((x, y) => {
      let n = 0, lit = 0;
      for (const [u0, u1, v0, v1, z] of slabs) {
        const s = (y - 92 + z) / 0.44, u = (x - 140 + s) / 2, v = (s - (x - 140)) / 2;
        if (u < u0 || u > u1 || v < v0 || v > v1) continue;
        n++;
        const k = speck(Math.floor(u / 7) + z, Math.floor(v / 5));
        if (((u % 7) + 7) % 7 > 1.6 && ((v % 5) + 5) % 5 > 1.4 && k > 0.56) lit = Math.max(lit, k > 0.76 ? 2 : 1);
      }
      if (!n) return null;
      if (lit === 2) return [GLOW, 1];
      if (lit === 1) return [INK.phos, 0.8];
      return n > 1 ? [INK.phos, 0.5] : [CORD, 0.72];
    });
    text(p, 'pressure', 10, BH - 10, INK.text);
  },
  // 1995, the chase: flat roads on black, one bar of words, small pale markers, and one yellow one for the thing hunted
  bars(p) {
    p.fill(INK.black);
    band(p, [-10, 150], [290, 60], 26, CORD); band(p, [60, -10], [150, 190], 20, CORD, 0.85); band(p, [-10, 40], [290, 120], 14, CORD, 0.6);
    band(p, [-10, 150], [290, 60], 1, INK.phos, 0.5);
    for (const [x, y, n] of [[70, 112, 'R26'], [196, 70, 'R25']]) { tri(p, x, y, 5, INK.paper); text(p, n, x + 8, y + 6, INK.paper, { shadow: INK.black }); }
    tri(p, 132, 96, 9, INK.gold); p.ring(132, 100, 14, INK.gold, 0.5);
    fillr(p, { x: 150, y: 12, w: 120, h: 34 }, CORD); hl(p, 150, 269, 12, INK.phos);
    text(p, 'temple.heic', 157, 26, INK.paper); text(p, '15 MB', 263, 26, INK.paper, { right: true }); text(p, 'moving to Kyoto', 157, 40, INK.paper);
    fillr(p, { x: 10, y: BH - 28, w: 112, h: 18 }, CORD); text(p, 'one thing at a time', 14, BH - 15, INK.paper);
  },
  // 1995, the brain scan: a frame passes through the thing; what it has passed stays lit, with a trail that dims
  scan(p) {
    p.fill(INK.black);
    const t = new Plate(BW, BH), sk = skeleton('birch', 7);
    draw(t, sk, { x: 136, gy: 164, K: 150, ...DRESS.birch.lit, halo: null });
    const xs = (y) => 150 + (y - 88) * 0.22;
    p.layer((x, y) => { const d = xs(y) - x; return d > 0 && d < 46 ? [CORD, 0.4 * (1 - d / 46) ** 1.5] : null; }, 0, 8, BW, 168);
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      const c = t.c[y * BW + x];
      if (!c) continue;
      const d = xs(y) - x;
      p.dot(x, y, Math.abs(d) < 2 ? GLOW : d > 0 ? c : INK.lift, d < 0 ? 0.6 : 1);
    }
    for (let y = 8; y <= 168; y++) { p.dot(xs(y), y, INK.phos); p.dot(xs(y) + 14, y - 5, INK.phos, 0.35); }
    p.line(xs(8), 8, xs(8) + 14, 3, INK.phos); p.line(xs(168), 168, xs(168) + 14, 163, INK.phos);
    text(p, 'reading Kyoto', 8, 16, INK.phos); text(p, '1 042 of 3 310', BW - 8, BH - 8, INK.phos, { right: true });
    p.line(16, BH - 14, 16, BH - 30, INK.phos, 0.8); p.line(16, BH - 14, 32, BH - 10, INK.phos, 0.8); p.line(16, BH - 14, 6, BH - 8, INK.phos, 0.8);
  },
  // 1995, the dials and the tank's eye: bars on a ring, and arcs that grow in number and weight as the machine grows sure
  rings(p) {
    p.fill(INK.black);
    const cx = 78, cy = 88;
    arc(p, cx, cy, 30, 0, TAU, CORD);
    for (let i = 0; i < 40; i++) {
      const t = -Math.PI * 0.75 + (i / 40) * TAU * 0.75, n = i < 27 ? 6 + Math.round(12 * fbm(i / 3, 2)) : 3;
      for (let k = 0; k < n; k++) p.dot(cx + Math.cos(t) * (34 + k), cy + Math.sin(t) * (34 + k), i < 27 ? (k > n - 3 ? GLOW : INK.phos) : CORD);
    }
    text(p, '27', cx, cy + 2, GLOW, { center: true }); text(p, 'of 40', cx, cy + 15, CORD, { center: true });
    const rx = 204, ry = 88;
    p.dot(rx, ry, INK.paper); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 3; i < 8; i++) p.dot(rx + dx * i, ry + dy * i, INK.paper);
    [[14, 0.35, 1, 0.5], [22, 0.6, 1, 0.8], [30, 0.9, 1, 1], [39, 1.2, 2, 1]].forEach(([r, span, w, a], i) => {
      for (const side of [0, Math.PI]) arc(p, rx, ry, r, side - span, side + span, i > 1 ? INK.paper : INK.dim, w, a);
    });
  },
  // 2004, Innocence: one hot colour on black; readings as boxes stacked up, over a floor of dots
  amber(p) {
    p.fill(INK.black);
    for (let j = 0; j < 9; j++) { const y = 104 + j * j * 0.9 + j * 2, k = 1 + j * 0.16; for (let i = -14; i <= 14; i++) p.dot(140 + i * 9 * k, y, j > 5 ? INK.gold : INK.bgold, j > 5 ? 0.8 : 1); }
    for (let b = 0; b < 4; b++) {
      const r = { x: 96, y: 14 + b * 24, w: 88, h: 20 };
      fillr(p, r, INK.black); fillr(p, r, INK.bgold, 0.35); box(p, r, INK.gold);
      for (let l = 0; l < 3; l++) hl(p, r.x + 4, r.x + 4 + Math.round(76 * (0.3 + 0.7 * fbm(b * 3.1 + l, 4.2 + l * 2, 2))), r.y + 5 + l * 5, l === 0 ? INK.paper : INK.gold);
    }
    vl(p, 140, 110, 160, INK.gold, 0.6); p.ring(140, 132, 16, INK.gold, 0.6); p.ring(140, 132, 23, INK.bgold);
  },
  // 2017: upright lines of light give a picture in the air a body, and show where it is thrown from
  volume(p) {
    p.fill(INK.black);
    const t = new Plate(BW, BH), sk = skeleton('clump', 5);
    draw(t, sk, { x: 140, gy: 150, K: 132, ...DRESS.birch.rose, halo: null });
    p.layer((x, y) => (x % 3 === 0 && Math.abs(x - 140) < 70 + (150 - y) * 0.06 ? [ROSE, 0.18 + 0.5 * clamp((y - 20) / 130) ** 2] : null), 60, 16, 222, 151);
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const c = t.c[y * BW + x]; if (c && x % 3 !== 1) p.dot(x, y, c === ROSE ? INK.pink : c); }
    hl(p, 62, 218, 151, INK.paper); hl(p, 70, 210, 152, INK.pink); hl(p, 84, 196, 153, ROSE);
    p.layer((x, y) => [INK.pink, 0.3 * (1 - (y - 153) / 14) * clamp(1 - Math.abs(x - 140) / 80)], 60, 154, 220, 168);
  },
  // 1995, the opening: the whole city in one green, told apart only by how bright, with white marks on top
  onegreen(p) {
    p.fill(CORD);
    p.layer((x, y) => [INK.deep, 0.55 * fbm(x / 40, y / 22)], 0, 0, BW, BH);
    for (let i = -14; i <= 14; i++) p.line(140 + i * 4, -10, 140 + i * 34, BH + 10, INK.phos, 0.4);
    for (let j = 1; j < 9; j++) arc(p, 140, -60, 40 + j * j * 3.4 + j * 8, 0.2, Math.PI - 0.2, INK.phos, 1, 0.4);
    const R = rng(12);
    for (let i = 0; i < 26; i++) { const x = R() * BW, y = 30 + R() * 130, w = 5 + R() * 16, h = 3 + R() * 7; p.layer(() => [R() < 0.3 ? GLOW : INK.phos, 0.75], x, y, x + w, y + h); }
    for (const [x, y, n] of [[92, 70, '267'], [176, 104, '268']]) { tri(p, x, y, 5, INK.paper); text(p, n, x + 8, y + 6, INK.paper, { shadow: INK.deep }); }
  },
  // 1995: a column of checks that runs faster than anyone reads, and wide bars that fill beside it
  flood(p) {
    p.fill(INK.black);
    const words = ['check', 'connect', 'next', 'calling', 'no rejection', 'check', 'next', 'compress', 'access', 'check', 'connect', 'calling'];
    words.forEach((w, i) => { const y = 16 + i * 13, on = i === 7; if (on) { fillr(p, { x: 122, y: y - 10, w: 150, h: 13 }, CORD); text(p, w, 128, y, GLOW); text(p, 'temple.heic', 266, y, GLOW, { right: true }); } else text(p, w, 128, y, CORD, { a: i < 7 ? 0.55 + i * 0.06 : 1 }); });
    for (let b = 0; b < 4; b++) {
      const y = 26 + b * 34, n = Math.round(94 * [0.9, 0.62, 0.34, 0.12][b]);
      box(p, { x: 10, y, w: 100, h: 16 }, CORD);
      p.layer((x, yy) => [x > 12 + n - 5 ? GLOW : INK.phos, x % 2 ? 1 : 0.55], 13, y + 3, 13 + n, y + 13);
    }
  },
};
function device(canvas, { name, s = 2, glow = true } = {}) {
  const p = new Plate(BW, BH);
  DEVICE[name](p);
  p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, 3 * s, 0.55);
  return canvas;
}

// ---------------------------------------------------------------- a pane beside a tree, six ways
const FILES = {
  kyoto: { name: 'Kyoto', path: '~/Pictures/Trips', sum: '3 files · 41 MB', sel: 2,
    rows: [['IMG_3001.heic', '12 MB', 'same trip', 12], ['IMG_3002.heic', '14 MB', 'same day', 14], ['temple.heic', '15 MB', 'same trip', 15]] },
  receipts: { name: 'Receipts', path: '~/Documents/2026', sum: '3 files · 2 MB', sel: 0,
    rows: [['seeds.pdf', '310 KB', 'this week', 5], ['rent.pdf', '1 MB', 'this month', 16], ['power.pdf', '640 KB', 'this month', 10]] },
};
let F = FILES.kyoto;
const PAD = 10;

function scene(W, H, light, seed = 3) {
  const gy = H - 26, p = new Plate(W, H), r = backdrop(p, W, H, gy, MOOD.night, seed), B = DRESS.birch;
  [[0.4, 150, 'far'], [0.53, 132, 'far'], [0.67, 172, 'farRose'], [0.8, 140, 'far'], [0.94, 160, 'farAmber']].forEach(([fx, K, look], i) => draw(p, skeleton(i === 2 ? 'clump' : 'birch', seed * 9 + i), { x: Math.round(fx * W), gy: gy - 1, K, ...B[look] }));
  p.layer((x, y) => [INK.phos, 0.14 * clamp(1 - Math.abs(y - (gy - 16)) / 30) * fbm(x / 60 + 2, y / 8) * 2], 0, gy - 50, W, gy);
  const sk = skeleton('birch', 7), K = Math.round((gy - 12) / sk.top), x = Math.round(W * 0.17);
  draw(p, sk, { x, gy, K, ...B[LIGHT[light].look], haloR: 0.07 });
  floor(p, W, H, gy, MOOD.night, r);
  // the thing the pane is about: one catkin end on the right of the crown
  let tip = sk.tips[0];
  for (const t of sk.tips) if (t.y > 0.5 && t.y < 0.66 && t.x > tip.x) tip = t;
  const thing = [Math.round(x + tip.x * K), Math.round(gy - tip.y * K)];
  return { p, W, H, gy, x, K, thing };
}
function spark(p, [x, y], C) { p.disc(x, y, 4, C.mid, 0.3); p.disc(x, y, 1, C.hi); }
// title, what it holds, where it is, and its three rows; gives back the baselines of the rows
function body(p, r, C, { ink = INK.text, dim = INK.dim, title = C.hi, serif = false, sel = null, on = [C.hi, C.hi, C.mid], clear = null } = {}) {
  const x = r.x + PAD, xr = r.x + r.w - PAD; let y = r.y + (serif ? 24 : 17);
  text(p, F.name, x, y, title, serif ? { font: 'serif', px: 22 } : { clear });
  text(p, F.sum, xr, y, dim, { right: true, clear });
  y += 14; text(p, F.path, x, y, dim, { clear });
  const ys = F.rows.map((_, i) => y + 24 + i * 16);
  F.rows.forEach((row, i) => {
    const lit = i === F.sel;
    if (lit && sel) sel(ys[i]);
    text(p, row[0], x, ys[i], lit ? on[0] : ink, { clear }); text(p, row[1], x + 122, ys[i], lit ? on[1] : dim, { right: true, clear }); text(p, row[2], xr, ys[i], lit ? on[2] : dim, { right: true, clear });
  });
  return ys;
}
const STYLE = {
  // round 2's pane: a thin line round a darker patch, ticks at the corners, a straight line to the thing
  hairline(p, S, r, C) {
    const [tx, ty] = S.thing;
    p.line(tx + 10, ty - 3, r.x, r.y + 13, C.lo);
    fillr(p, r, INK.deep, 0.86); box(p, r, C.lo); corners(p, r, 6, C.mid);
    hl(p, r.x + PAD, r.x + r.w - PAD - 1, r.y + 39, C.lo, 0.6);
    body(p, r, C, { sel: (y) => { vl(p, r.x + 4, y - 8, y, C.mid); vl(p, r.x + 5, y - 8, y, C.mid); } });
    spark(p, S.thing, C); reticle(p, tx, ty, C);
  },
  // the films' planes of light: no outline; a lit sheet you can see the wood through, thrown from the thing itself, with the chosen row a solid slab
  slab(p, S, r, C) {
    const [tx, ty] = S.thing;
    const left = tx < r.x, ex = left ? r.x : r.x + r.w - 1;
    const wedge = (col, a) => p.layer((x, y) => {
      const t = (x - tx) / (ex - tx);
      if (t <= 0 || t >= 1) return null;
      return y >= lerp(ty, r.y, t) && y <= lerp(ty, r.y + r.h, t) ? [col, a * (1 - t * 0.5)] : null;
    }, Math.min(tx, ex), Math.min(ty, r.y), Math.max(tx, ex), Math.max(ty, r.y + r.h));
    wedge(INK.deep, 0.62); wedge(C.mid, 0.24);
    p.line(tx, ty, ex, r.y, C.mid, 0.8); p.line(tx, ty, ex, r.y + r.h - 1, C.mid, 0.8);
    p.layer(() => [INK.deep, 0.9], r.x, r.y, r.x + r.w, r.y + r.h); p.layer(() => [C.lo, 0.5], r.x, r.y, r.x + r.w, r.y + r.h);
    fillr(p, { x: r.x, y: r.y, w: r.w, h: 23 }, C.lo); hl(p, r.x, r.x + r.w - 1, r.y, C.hi);
    const row = F.sel * 16 + r.y + 55;
    body(p, r, C, { ink: INK.paper, dim: INK.text, title: INK.paper, on: [INK.deep, INK.deep, INK.deep], sel: (y) => fillr(p, { x: left ? r.x - 5 : r.x, y: y - 11, w: r.w + 5, h: 15 }, C.mid) });
    vl(p, left ? r.x - 6 : r.x + r.w + 5, row - 11, row + 3, C.hi);
    spark(p, S.thing, C); tri(p, tx, ty - 14, 7, INK.paper);
  },
  // thrown from the ground: upright lines of light, brightest at the foot, and the fan of the throw under it
  thrown(p, S, r, C) {
    const [tx, ty] = S.thing, cx = r.x + r.w / 2, sy = S.gy + 9, by = r.y + r.h;
    for (let k = -22; k <= 22; k++) p.line(cx + (k / 22) * 44, sy, cx + (k / 22) * (r.w / 2), by, C.mid, 0.26);
    p.layer((x, y) => [C.mid, 0.35 * (1 - Math.abs(y - sy) / 9) * clamp(1 - Math.abs(x - cx) / 70)], cx - 70, sy - 8, cx + 70, sy + 9);
    hl(p, cx - 44, cx + 44, sy, C.hi); hl(p, cx - 56, cx + 56, sy + 1, C.mid, 0.7);
    p.layer((x, y) => (x % 3 ? [INK.deep, 0.74] : [C.lo, lerp(0.35, 1, ((y - r.y) / r.h) ** 1.6)]), r.x, r.y, r.x + r.w, by);
    hl(p, r.x - 3, r.x + r.w + 2, by, C.hi); hl(p, r.x, r.x + r.w - 1, r.y, C.mid, 0.7);
    body(p, r, C, { ink: C.hi, dim: C.mid, clear: INK.deep, sel: (y) => { fillr(p, { x: r.x, y: y - 11, w: r.w, h: 15 }, INK.deep, 0.6); hl(p, r.x, r.x + r.w - 1, y + 3, C.mid); } });
    spark(p, S.thing, C); p.ring(tx, ty, 7, C.mid); p.ring(tx, ty, 11, C.lo);
  },
  // no sheet at all: four corners, a serif name, and a yellow mark on the thing with its name beside it
  corners(p, S, r, C) {
    const [tx, ty] = S.thing;
    p.layer((x, y) => { const e = Math.min(x - r.x, r.x + r.w - 1 - x, y - r.y, r.y + r.h - 1 - y); return [INK.deep, 0.8 * clamp(e / 12)]; }, r.x, r.y, r.x + r.w, r.y + r.h);
    corners(p, r, 9, C.mid);
    body(p, r, C, { serif: true, title: INK.paper, sel: (y) => tri(p, r.x + 4, y - 8, 4, INK.gold) });
    for (let x = tx + 12; x < r.x - 4; x += 3) p.dot(x, ty - 12, C.mid);
    for (let y = ty - 12; y > r.y + 30; y -= 3) p.dot(r.x - 5, y, C.mid);
    tri(p, tx, ty - 14, 8, INK.gold);
    text(p, F.rows[F.sel][0], tx + 12, ty - 16, INK.paper, { shadow: INK.black });
  },
  // while Grove is still reading the folder: a bright line comes down the pane and leaves the rows behind it
  written(p, S, r, C) {
    const [tx, ty] = S.thing, x = r.x + PAD, xr = r.x + r.w - PAD;
    fillr(p, r, INK.deep, 0.86); box(p, r, C.lo, 0.7);
    text(p, F.name, x, r.y + 17, C.hi); text(p, '2 of 3', xr, r.y + 17, C.mid, { right: true }); text(p, F.path, x, r.y + 31, INK.dim);
    const ys = F.rows.map((_, i) => r.y + 55 + i * 16), scan = ys[1] + 3;
    p.layer((xx, y) => [C.mid, 0.3 * (1 - (scan - y) / 14)], r.x + 1, scan - 14, r.x + r.w - 1, scan);
    text(p, F.rows[0][0], x, ys[0], INK.text); text(p, F.rows[0][1], x + 122, ys[0], INK.dim, { right: true }); text(p, F.rows[0][2], xr, ys[0], INK.dim, { right: true });
    text(p, F.rows[1][0], x, ys[1], C.hi, { upto: 52 });
    for (let i = 0; i < 28; i++) if (i !== 13 && i !== 14 && i !== 20) { if (i > 8) hl(p, x + i * 6 + 1, x + i * 6 + 3, ys[1] - 4, C.mid); hl(p, x + i * 6 + 1, x + i * 6 + 3, ys[2] - 4, C.lo); }
    hl(p, r.x - 9, r.x + r.w + 8, scan, C.hi);
    for (let y = r.y + 4; y < r.y + r.h - 2; y += 4) hl(p, r.x + r.w + 2, r.x + r.w + ((y - r.y) % 16 === 4 ? 7 : 4), y, y < scan ? C.mid : C.lo);
    p.line(tx + 10, ty, r.x - 9, scan, C.lo, 0.6);
    spark(p, S.thing, C); arc(p, tx, ty, 8, -2.2, -0.2, C.hi, 2); arc(p, tx, ty, 8, 0.9, 2.9, C.mid);
  },
  // Innocence's way: each row a box of its own with a bar in it for its size, standing on a floor of dots
  boxes(p, S, r, C) {
    const [tx, ty] = S.thing, x = r.x + PAD, xr = r.x + r.w - PAD, cx = r.x + r.w / 2;
    for (let j = 0; j < 5; j++) { const y = S.gy + 4 + j * 5, k = 1 + j * 0.2; for (let i = -12; i <= 12; i++) p.dot(cx + i * 10 * k, y, C.mid, j ? 1 : 0.6); }
    vl(p, cx, r.y + r.h + 2, S.gy + 3, C.lo);
    text(p, F.name, x, r.y + 20, C.hi, { font: 'serif', px: 22, shadow: INK.black }); text(p, F.sum, xr, r.y + 20, C.mid, { right: true, shadow: INK.black });
    F.rows.forEach((row, i) => {
      const b = { x: r.x, y: r.y + 30 + i * 22, w: r.w, h: 19 }, on = i === F.sel;
      fillr(p, b, INK.black, 0.9); fillr(p, { x: b.x + 2, y: b.y + 2, w: Math.round((b.w - 4) * row[3] / 18), h: b.h - 4 }, C.lo, on ? 1 : 0.5); box(p, b, on ? C.mid : C.lo);
      text(p, row[0], x, b.y + 13, on ? C.hi : C.mid); text(p, row[1], x + 122, b.y + 13, on ? C.hi : C.mid, { right: true }); text(p, row[2], xr, b.y + 13, C.mid, { right: true });
    });
    p.line(tx + 9, ty, r.x, r.y + 30 + 2 * 22 + 9, C.lo);
    spark(p, S.thing, C); p.ring(tx, ty, 7, C.mid); p.ring(tx, ty, 10, C.lo);
  },
};
const PANE_LIGHT = { boxes: 'amber' };
function pane(canvas, { style = 'hairline', light = PANE_LIGHT[style] || 'phos', W = 588, H = 330, s = 2, glow = true } = {}) {
  const S = scene(W, H, light), C = LIGHT[light], serif = style === 'corners';
  const r = { x: 306, y: 84, w: 244, h: style === 'boxes' ? 96 : serif ? 104 : 97 };
  STYLE[style](S.p, S, r, C);
  S.p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, 3 * s, 0.5);
  return canvas;
}

// the status line, three ways, on bare ground
function strip(p, W, y0, C, way) {
  const yb = y0 + 12, where = '~/Pictures/Trips/', name = 'Kyoto', what = 'temple.heic · 15 MB · same trip', doing = 'reading 2 of 3';
  if (way === 'words') {
    p.layer(() => [INK.black, 0.84], 0, y0, W, y0 + 16);
    p.layer((x) => [C.lo, clamp(Math.min(x, W - x) / 160)], 0, y0, W, y0 + 1);
    const w = text(p, where, 12, yb, INK.dim); text(p, name, 12 + w, yb, C.hi);
    text(p, what, W / 2, yb, INK.text, { center: true }); text(p, doing, W - 12, yb, C.mid, { right: true });
  } else if (way === 'bar') {
    fillr(p, { x: 0, y: y0, w: W, h: 16 }, C.lo);
    const w = text(p, where, 12, yb, INK.paper), n = setting(name, 'hud', 13).w;
    fillr(p, { x: 12 + w - 3, y: y0, w: n + 6, h: 16 }, C.mid); text(p, name, 12 + w, yb, INK.deep);
    text(p, what, W / 2, yb, INK.paper, { center: true });
    const d = setting(doing, 'hud', 13).w; fillr(p, { x: W - 12 - d - 6, y: y0, w: Math.round((d + 12) * 2 / 3), h: 16 }, C.mid, 0.5); text(p, doing, W - 12, yb, INK.paper, { right: true, shadow: C.lo });
  } else {
    const w = text(p, where, 12, yb - 3, INK.dim, { shadow: INK.black }); text(p, name, 12 + w, yb - 3, C.hi, { shadow: INK.black });
    text(p, what, W / 2, yb - 3, INK.text, { center: true, shadow: INK.black }); text(p, doing, W - 12, yb - 3, C.mid, { right: true, shadow: INK.black });
    for (let x = 12; x < W - 12; x += 4) { const big = (x - 12) % 40 === 0, done = x < 12 + (W - 24) * 2 / 3; vl(p, x, y0 + 16 - (big ? 5 : 2), y0 + 15, done ? (big ? C.hi : C.mid) : C.lo); }
  }
}
function status(canvas, { W = 1174, H = 108, s = 2, glow = true } = {}) {
  const p = new Plate(W, H), C = LIGHT.phos;
  p.fill(INK.deep);
  p.layer((x, y) => [CORD, 0.16 * fbm(x / 70, y / 30) * 2], 0, 0, W, H);
  ['words', 'bar', 'rule'].forEach((way, i) => strip(p, W, 14 + i * 34, C, way));
  p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, 3 * s, 0.5);
  return canvas;
}

// two panes and the status line standing in a planting of the grove, each pane in the light of its tree:
// [file, where on the tree it springs from, the pane, the light]. A green tree with a touch of pink or gold gives a pane of that touch.
const STAND = {
  first: [['kyoto', [352, 142], { x: 70, y: 176, w: 244, h: 97 }, 'phos'], ['receipts', [790, 176], { x: 872, y: 200, w: 244, h: 97 }, 'amber']],
  second: [['kyoto', [317, 222], { x: 40, y: 160, w: 244, h: 97 }, 'rose'], ['receipts', [822, 250], { x: 884, y: 196, w: 244, h: 97 }, 'amber']],
};
function standing(canvas, { style = 'slab', planting = 'first', W = 1174, H = 420, s = 2 } = {}) {
  return grove(canvas, { W, H, s, planting, over: (p, { g3 }) => {
    for (const [file, thing, r, light] of STAND[planting]) { F = FILES[file]; STYLE[style](p, { thing, gy: g3 }, r, LIGHT[light]); }
    F = FILES.kyoto; strip(p, W, H - 16, LIGHT.phos, 'words');
  } });
}

window.GROVE_MADE5 = { device, pane, status, standing, text, setting, LIGHT, STYLE, DEVICE, FONTS: ['13px Cozette', '500 22px Fraunces'], grove };
})();
