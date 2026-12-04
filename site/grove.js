// spriggansecurity.com as a grove. Rutile, December 2026.
// The page's own list is the truth: places, and the things each holds. The wood is planted on its own (STAND)
// and is not counted from what is written. A place is one of its trees, and a thing is a mark on that tree.
// You begin far off with the whole grove in view and its nodes marked. What you point at takes a target, and
// panes say what it is. Going in drives up to that one tree. Reading opens a frame that grows out of the mark.
// A ring of mushrooms is a node too: it holds a terminal. Every place and every thing has an address of its own,
// and a page there (build.mjs): this script reads the list on whichever page it woke on, and brings a thing's
// words from that thing's page the first time they are wanted.
// Planes: the sky and moon stand still; far off is one plate; up close the far row drifts and the ground slides.
'use strict';
(async () => {
const { INK, Plate, fbm, rng, clamp, rgba } = window.GROVE_MADE;
const { GLOW, CORD } = window.GROVE_MADE2;
const { skeleton, draw, backdrop, DRESS, MOOD, BRIGHT, ROSE } = window.GROVE_MADE4;
const { text, setting, LIGHT, FONTS } = window.GROVE_MADE5;
const lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const $ = (id) => document.getElementById(id);

const root = document.documentElement, wood = $('wood'), reader = $('reader'), page = $('page'), prompt = $('prompt'), line = $('line'), guess = $('guess');
const places = [...document.querySelectorAll('#places section')].map((sec) => {
  const a = sec.querySelector('h2 a');
  const P = { sec, a, id: sec.id, path: a.pathname, name: a.textContent.trim(), tree: +sec.dataset.tree, light: sec.dataset.light, touch: sec.dataset.touch, sel: 0 };
  P.things = [...sec.querySelectorAll('li')].map((li, j) => {
    const link = li.querySelector('a');
    return { j, P, a: link, path: link.pathname, file: li.dataset.file, id: li.dataset.file.replace(/\.md$/, ''), note: li.dataset.note, when: li.dataset.when, tags: li.dataset.tags.split(' ').filter(Boolean),
      title: link.textContent.trim(), opening: li.querySelector('p').textContent.trim(), words: null };
  });
  return P;
}).filter((P) => P.things.length);
if (!places.length || !wood) return;
const SAYS = (document.querySelector('.mast p') || {}).textContent || '';
await Promise.all([...FONTS, '500 20px Fraunces'].map((f) => document.fonts.load(f)));

// The ring of mushrooms stands between two trees and is not in the list: what it holds is a terminal.
const RING = { id: 'terminal', path: '/terminal/', name: 'terminal', tree: 7.5, light: 'phos', ring: true, sel: 0 };
RING.things = [{ j: 0, P: RING, term: true, path: '/terminal/sh/', file: 'sh', id: 'sh', note: '', when: 'a shell', tags: [], title: 'A terminal', opening: 'Search everything written here. grep, ls, tags, cd, open, moon.' }];
const nodes = [...places, RING].sort((a, b) => a.tree - b.tree);
nodes.forEach((P, i) => { P.i = i; });
// Threads: two things that share a tag are related.
const all = nodes.flatMap((P) => P.things), written = all.filter((T) => !T.term), PAIRS = [];
for (const T of all) T.kin = [];
all.forEach((T, k) => all.slice(k + 1).forEach((U) => { const tag = T.tags.find((t) => U.tags.includes(t)); if (tag) { T.kin.push({ U, tag }); U.kin.push({ U: T, tag }); PAIRS.push([T, U]); } }));
// An old address is another one's page (build.mjs, ALSO), and says so. A thing's own page carries its words.
if (document.body.dataset.as) history.replaceState(null, '', document.body.dataset.as);
const slashed = (p) => (p.endsWith('/') ? p : p + '/');
{ const mine = $('words'), T = mine && written.find((t) => t.path === slashed(location.pathname)); if (T) T.words = mine; }
const getting = new Map();
function bring(T) { // a thing's words, from its own page; asked for once, and kept
  if (T.term || T.words) return Promise.resolve();
  if (!getting.has(T)) getting.set(T, fetch(T.path).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((html) => {
    const got = new DOMParser().parseFromString(html, 'text/html').getElementById('words');
    if (!got) throw new Error('no words');
    T.words = document.importNode(got, true);
  }).catch(() => { getting.delete(T); T.lost = true; }));
  return getting.get(T);
}
function lost(T) { // what the frame holds when they did not come
  const a = document.createElement('article');
  a.innerHTML = '<header><h1></h1><p class="about">these words did not arrive</p></header><p><a data-whole>Open the page itself</a></p>';
  a.querySelector('h1').textContent = T.title; a.querySelector('a').href = T.path;
  return a;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dotted(img, C) { // a post's picture, redrawn as the wood is drawn: dots the wood's size, the place's shade and its light
  if (!img.isConnected || !img.naturalWidth || !S) return;
  const w = Math.max(8, Math.round(img.clientWidth / S.s)), h = Math.max(4, Math.round(img.clientHeight / S.s));
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = w; c.height = h; c.className = 'cover';
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); let lo = 1, hi = 0;
  for (let i = 0; i < w * h; i++) { const v = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255; L[i] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
  g.clearRect(0, 0, w, h);
  [C.lo, C.mid].forEach((ink, tone) => { // the darkest third is left as ground
    g.fillStyle = ink;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.floor(((L[y * w + x] - lo) / (hi - lo || 1)) * 2 + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) > tone) g.fillRect(x, y, 1, 1);
  });
  img.replaceWith(c);
}
const HOME = document.body.dataset.title || document.title, NAME = HOME.split(' | ')[0];
let counted = slashed(location.pathname); // the page woken on is counted by the counter's own script
function count(path) { if (path === counted) return; counted = path; if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path }); }

// ---------------------------------------------------------------- the planting
// Thirteen trees along the row; the planting is its own table and is not counted from what is written.
// Each stands quiet: cool bark, and in some a few leaves gone pink or gold. A place is one of them, by number
// (set in build.mjs), and only the node you point at is lit, in its own light.
const B = DRESS.birch;
const touched = (ink, stray) => ({ L: B.low.L, leaves: { share: 0.34, inks: [INK.lift, CORD, CORD], glint: ink, glintAt: 0.8, stray }, catkins: { share: 0.22, len: 0.012, ink } });
const HUSH = { low: B.low, rose: touched(INK.pink, ROSE), gold: touched(INK.gold, INK.bgold), alder: { ...DRESS.alder.lit, L: B.low.L } };
const GAP = 172;
const STAND = [
  ['young', 'low', 170], ['clump', 'low', 322], ['sapling', 'rose', 104], ['birch', 'gold', 236], ['birch', 'low', 310], ['young', 'rose', 188], ['bent', 'low', 300],
  ['birch', 'low', 250], ['sapling', 'gold', 96], ['alder', 'alder', 318], ['young', 'low', 176], ['birch', 'low', 304], ['birch', 'rose', 242],
];
const DEPTH = [1, 0, 2, 1, 0, 2, 0, 1, 2, 0, 1, 0, 1]; // far off, how far back each stands; the places are in front
const AN = { birch: 'a birch', clump: 'a birch clump', bent: 'a bent birch', young: 'a young birch', sapling: 'a sapling', alder: 'an alder' };
const QUIET = { phos: 'low', rose: 'rose', amber: 'gold' }, LOOK = { phos: 'lit', rose: 'rose', amber: 'amber' };
const BAR = 16; // the line along the foot, in dots
function tipsOf(sk, n) { // where a tree carries its things: twig ends on its right, spread from high to low
  const free = sk.tips.filter((t) => t.x > 0.03 && t.x < 0.27 && t.y > 0.28 * sk.top && t.y < 0.8 * sk.top), out = [];
  for (let j = 0; j < n; j++) {
    const want = sk.top * (n === 1 ? 0.6 : lerp(0.72, 0.36, j / (n - 1))), far = (t) => Math.abs(t.y - want) - t.x * 0.4;
    let best = null; for (const t of free) if (!out.includes(t) && (!best || far(t) < far(best))) best = t;
    out.push(best && Math.abs(best.y - want) < sk.top * 0.1 ? best : { x: 0.14, y: want });
  }
  return out;
}
for (const P of places) { P.kind = STAND[P.tree][0]; P.sk = skeleton(P.kind, 31 + P.tree * 7); P.tips = tipsOf(P.sk, P.things.length); }

// ---------------------------------------------------------------- small shapes, as in the interface studies
const hl = (p, x0, x1, y, col, a = 1) => { for (let x = Math.round(x0); x <= x1; x++) p.dot(x, y, col, a); };
const vl = (p, x, y0, y1, col, a = 1) => { for (let y = Math.round(y0); y <= y1; y++) p.dot(x, y, col, a); };
const fillr = (p, r, col, a = 1) => p.layer(() => [col, a], r.x, r.y, r.x + r.w, r.y + r.h);
function edge(p, r, col, a = 1) { hl(p, r.x, r.x + r.w - 1, r.y, col, a); hl(p, r.x, r.x + r.w - 1, r.y + r.h - 1, col, a); vl(p, r.x, r.y, r.y + r.h - 1, col, a); vl(p, r.x + r.w - 1, r.y, r.y + r.h - 1, col, a); }
const width = (str, font, px) => setting(str, font, px).w;
function fit(str, font, px, wide) { // one line, cut with a mark when it is too long
  if (width(str, font, px) <= wide) return str;
  let s = str; while (s && width(s + '…', font, px) > wide) s = s.slice(0, -1);
  return s + '…';
}
function wrap(str, font, px, wide, most) {
  const lines = []; let cur = '';
  for (const word of str.split(/\s+/)) {
    const next = cur ? cur + ' ' + word : word;
    if (width(next, font, px) <= wide || !cur) { cur = next; continue; }
    lines.push(cur); cur = word;
  }
  lines.push(cur);
  if (lines.length <= most) return lines;
  let last = lines[most - 1];
  while (last.includes(' ') && width(last + '…', font, px) > wide) last = last.slice(0, last.lastIndexOf(' '));
  return [...lines.slice(0, most - 1), last.replace(/[,;:.]$/, '') + '…'];
}
function cap(p, x, gy, r, ink, a = 1) { // a mushroom standing on gy: a stem and a cap r dots to each side
  const stem = Math.max(2, r), top = Math.max(1, Math.round(r * 0.8));
  vl(p, x, gy - stem, gy, ink === GLOW ? INK.text : INK.fog, a);
  for (let j = 0; j <= top; j++) hl(p, x - Math.round(r * Math.sqrt(1 - (j / (top + 0.6)) ** 2)), x + Math.round(r * Math.sqrt(1 - (j / (top + 0.6)) ** 2)), gy - stem - j, ink, a);
}
function tuft(p, x, gy, seed, ink, big = 1) { // a few of them together, and the light they give
  const r = rng(seed), n = 2 + Math.floor(r() * 3), R = Math.round(11 * big);
  p.layer((px, py) => { const d = Math.hypot(px - x, (py - gy + 3) * 1.7); return d < R ? [ink, 0.3 * (1 - d / R) ** 2] : null; }, x - R, gy - R, x + R + 1, gy + 4);
  for (let k = 0; k < n; k++) cap(p, Math.round(x + (k - (n - 1) / 2) * 5 * big + (r() - 0.5) * 3), gy + Math.round(r() * 2), Math.max(1, Math.round((1 + r() * 2.2) * big)), ink);
}
function fairy(p, x, gy, rx, ry, ink, mid) { // a ring of them on the ground, the far side first, and one in the middle
  const n = Math.max(7, Math.round(rx / 2.4)), big = rx > 20 ? 1 : 0;
  const around = [...Array(n)].map((_, k) => ((k + 0.5) / n) * TAU).sort((a, b) => Math.sin(a) - Math.sin(b));
  around.forEach((t, k) => { if (k === n >> 1 && mid) cap(p, x, gy, mid, ink); cap(p, Math.round(x + Math.cos(t) * rx), Math.round(gy + Math.sin(t) * ry), (Math.sin(t) > 0 ? 2 : 1) + big, ink); });
}
// Stones on the open ground, thin, and of several sizes: low ones and blocks, and two odd ones that are one each.
// One stands with a hole through it and leans, as a thing does that has been there a long while; one has a crack in
// its crown that a seed found. The two are six trees apart, the sprout by `the woods` and the holed one by `about`,
// so that up close a window has to be more than about 2100 px wide to hold both. Each is a shape
// with flat faces, lit from the upper left, mossed where it faces up, and sunk a little into the turf. They hold
// nothing and nothing points at them.
// STONES: the kind, where along the row (in trees: 4.5 is midway between the fifth and the sixth), how near
// (0 at the back, 1 in front), and how many dots across it is up close. A narrow window far off has every other one.
const STONES = [
  ['sprout', 5.5, 0.4, 60], ['low', 0.42, 0.3, 64], ['holed', 11.6, 0.45, 80], ['low', 6.5, 0.8, 50], ['block', 1.55, 0.95, 90], ['low', 10.4, 0.3, 70],
  ['low', 9.45, 0.85, 58], ['low', 4.52, 0.85, 56], ['low', 3.4, 0.7, 48], ['block', 2.5, 0.4, 70], ['block', 12.45, 0.55, 68], ['low', 8.5, 0.25, 74],
];
const SHAPES = { // corners from the left foot over the top to the right foot: across from -0.5 to 0.5, and up, in widths
  low: [[-0.5, -0.1], [-0.47, 0.12], [-0.3, 0.27], [0.02, 0.33], [0.3, 0.26], [0.46, 0.1], [0.5, -0.1]],
  block: [[-0.5, -0.11], [-0.48, 0.23], [-0.37, 0.43], [-0.03, 0.55], [0.18, 0.51], [0.33, 0.36], [0.44, 0.21], [0.5, -0.11]],
  holed: [[-0.5, -0.08], [-0.5, 0.42], [-0.36, 0.8], [-0.08, 1], [0.2, 0.96], [0.42, 0.7], [0.5, 0.36], [0.48, -0.08]],
};
SHAPES.sprout = SHAPES.block;
const RISE = { low: 0.33, block: 0.55, sprout: 0.55, holed: 1 }; // how tall each stands, in widths
const GRANITE = [INK.deep, INK.rule, INK.fog, INK.dim, INK.text], MOSSED = [INK.cedar, INK.bmoss], LEAF = [INK.lift, INK.cedar, INK.bmoss, INK.moss], SEED = [INK.deep, INK.soil, INK.bgold, INK.gold]; // the leaves stop short of the inks that glow, and the seed keeps a few dots of gold: the sprout is found, not shown
const speck = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function toned(p, x, y, ramp, t) { // a tone from 0 to 1 on a ramp of inks, dithered between the two nearest
  const k = ramp.length - 1, v = clamp(t) * k, lo = Math.min(k - 1, Math.floor(v));
  p.dot(x, y, ramp[lo]); p.dot(x, y, ramp[lo + 1], v - lo);
}
function leaf(p, ax, ay, bx, by, across, hi) { // an almond from a to b, lit along its upper edge
  const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, m = Math.ceil(across);
  for (let y = Math.floor(Math.min(ay, by)) - m; y <= Math.max(ay, by) + m; y++) for (let x = Math.floor(Math.min(ax, bx)) - m; x <= Math.max(ax, bx) + m; x++) {
    const rx = x + 0.5 - ax, ry = y + 0.5 - ay, a = (rx * ux + ry * uy) / len, c = -rx * uy + ry * ux;
    if (a >= 0 && a <= 1 && Math.abs(c) <= (across * Math.sin(Math.PI * a ** 0.8)) / 2) toned(p, x, y, LEAF, hi - 0.34 * ((c * (ux >= 0 ? -1 : 1)) / across + 0.5) + 0.25 * a);
  }
}
function stone(p, kind, x, gy, w, seed) { // one of them, w dots across, its foot on gy
  const r = rng(seed), plain = kind === 'sprout', old = kind === 'holed', flip = !plain && !old && r() < 0.5, lean = old ? 0.24 : 0, u = w / 53; // u: its size against the block it was first drawn as
  const pts = SHAPES[kind].map(([a, b], i, all) => { // no two alike: each corner is moved a little, and half of the ordinary ones are turned round
    const free = !plain && i > 0 && i < all.length - 1, up = b + (free ? (r() - 0.5) * 0.06 : 0);
    return [x + ((flip ? -a : a) + (free ? (r() - 0.5) * 0.07 : 0) + lean * up) * w, gy - up * w];
  });
  if (flip) pts.reverse();
  const sides = pts.slice(0, -1).map(([ax, ay], i) => { const [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay); return { ax, ay, nx: (by - ay) / len, ny: -(bx - ax) / len }; }); // each side is a face, and its normal points out
  const x0 = Math.floor(Math.min(...pts.map((q) => q[0]))) - 1, x1 = Math.ceil(Math.max(...pts.map((q) => q[0]))) + 1, y0 = Math.floor(Math.min(...pts.map((q) => q[1]))) - 1, bevel = Math.max(2, 15 * u);
  const hole = kind === 'holed' ? { x: x + lean * 0.47 * w, y: gy - 0.47 * w, rx: 0.19 * w, ry: 0.22 * w } : null;
  // the split in the sprout's stone: from the crown down, a little crooked; gap is its half width at this height
  const crown = Math.round(gy - 0.547 * w), base = crown + Math.round(5 * u);
  const crackX = (y) => x + Math.round(u * (0.5 + 2.2 * Math.sin(((y - crown) / u + 1) * 0.55) + 1.5 * (speck(3, y) - 0.5)));
  const gap = (y) => { const t = (y - crown) / (19 * u); return !plain || t < 0 || t > 1 ? -1 : Math.max(0.7, 2 * u) * (1 - t) ** 0.8; };
  for (let py = y0; py <= gy + Math.ceil(0.11 * w); py++) for (let px = x0; px <= x1; px++) {
    let e = Infinity, face;
    for (const s of sides) { const d = -((px + 0.5 - s.ax) * s.nx + (py + 0.5 - s.ay) * s.ny); if (d < e) { e = d; face = s; } } // how far inside the nearest side
    e += Math.min(1, u) * (fbm(px * 0.2 + seed, py * 0.2) - 0.5); // the edge is chipped, not ruled
    if (e < 0 || (py > gy - 2 && speck(px, py) > (gy + 0.11 * w - py) / (0.11 * w + 2))) continue; // and its foot is lost in the turf
    const g = gap(py), off = px - crackX(py);
    if (g >= 0 && Math.abs(off) < g) { p.dot(px, py, INK.black); continue; } // inside the split: the dark
    if (hole) {
      const hx = (px + 0.5 - hole.x) / hole.rx, hy = (py + 0.5 - hole.y) / hole.ry, rough = 0.14 * (fbm(px * 0.3, py * 0.3 + seed) - 0.5);
      if (Math.hypot(hx, hy) + rough < 1) { // through it: nothing is drawn, so what is behind it shows; but on its lower right, the inside of the stone, lit
        if (Math.hypot(hx + 0.34, hy + 0.3) + rough >= 1) toned(p, px, py, GRANITE, 0.5 + 0.3 * speck(px, py));
        continue;
      }
    }
    const turn = clamp(1 - e / bevel), lip = g >= 0 && Math.abs(off) < g + 2.6, h = speck(px, py); // near a side the face turns toward it; the heart faces us
    let t = 0.12 + 0.74 * clamp(-0.8 * face.nx * turn - 0.7 * face.ny * turn + 0.44 * Math.sqrt(1 - turn * turn));
    if (g >= 0 && off > 0 && off < g + 2.2) t += 0.22; // the lit lip of the split
    if (g >= 0 && off < 0 && off > -g - 1.6) t -= 0.2; // and its shaded lip
    t += 0.16 * (fbm(px * 0.45 + seed, py * 0.45) - 0.5) - (0.012 * Math.max(0, py - gy + 10 * u)) / u; // the grain; darker toward the foot
    if (!lip && fbm(px / (5 + 4 * u) + seed * 1.7, py / (3 + 2 * u)) - 0.5 * face.ny * turn > (old ? 0.7 : 0.8)) { toned(p, px, py, MOSSED, t * 1.3); continue; } // moss, mostly where it faces up, and more of it on the old one
    if (!lip) { if (h > 0.92) t -= 0.3; else if (h < 0.06) t += 0.26; } // mica and feldspar, kept off the lips of the split
    toned(p, px, py, GRANITE, t);
  }
  if (plain) { // the sprout: a stem that wiggles up out of the split, two seed leaves, and the seed still holding its foot
    const top = Math.round(base - 20 * u), stemX = (y) => crackX(base) + u * 2.1 * Math.sin(((base - y) / u) * 0.46) + (base - y) * 0.07;
    for (let y = base; y >= top; y--) { const sx = Math.round(stemX(y)); toned(p, sx, y, LEAF, 0.8); if (u > 0.7) toned(p, sx + 1, y, LEAF, 0.42); if (u > 1.4) toned(p, sx - 1, y, LEAF, 0.6); }
    const tx = stemX(top) + 0.5, ty = top + 1.5 * u;
    leaf(p, tx, ty, tx + 11.5 * u, ty - 6.5 * u, Math.max(1.6, 6.5 * u), 0.72); leaf(p, tx, ty, tx - 10.5 * u, ty - 8.5 * u, Math.max(1.6, 6 * u), 0.86);
    const sx = Math.max(1, 3.8 * u), sy = Math.max(0.8, 2.6 * u);
    for (let y = Math.floor(base - sy); y <= base + 3 * sy; y++) for (let px = Math.floor(crackX(base) - sx); px <= crackX(base) + sx + 1; px++) {
      const ex = (px - crackX(base)) / sx, ey = (y + 0.5 - base - 1.5 * u) / sy, d = ex * ex + ey * ey;
      if (d < 1 && px !== Math.round(stemX(y))) toned(p, px, y, SEED, 0.66 - 0.26 * ex - 0.26 * ey - 0.3 * d);
    }
  }
  for (let i = 0, n = Math.round(w / (old ? 3 : 6)); i < n; i++) { // grass has come up against it
    const bx = x + (r() - 0.5) * w * 1.04, by = gy + 1 + r() * 0.08 * w;
    p.line(bx, by, bx + (r() - 0.5) * 2, by - 1 - r() * Math.max(1, 4 * u), r() < 0.2 ? INK.phos : CORD, 0.9);
  }
}
function sag(p, a, b, col, al, every = 1, slack = 0.22) { // a thread between two things: it hangs lower than both its ends
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d * 1.4) + 2, low = Math.max(a[1], b[1]) + 10 + d * slack;
  for (let k = 0; k <= n; k++) { if (k % every) continue; const t = k / n, u = 1 - t; p.dot(u * u * a[0] + u * t * (a[0] + b[0]) + t * t * b[0], u * u * a[1] + 2 * u * t * low + t * t * b[1], col, al); }
}
function target(p, x, y, C, r = 8) { // what you are pointing at: a ring, a broken ring round it, and cross-hairs
  p.disc(x, y, r + 1, INK.deep, 0.6); p.ring(x, y, r, INK.paper); p.ring(x, y, r - 3, C.mid, 0.8);
  for (let k = 0; k < 28; k += 2) p.dot(x + Math.cos((k / 28) * TAU) * (r + 6), y + Math.sin((k / 28) * TAU) * (r + 6), C.mid);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { p.line(x + dx * (r + 3), y + dy * (r + 3), x + dx * (r + 13), y + dy * (r + 13), C.hi); p.dot(x + dx * 2, y + dy * 2, INK.paper); }
  p.dot(x, y, INK.paper);
}
function leader(p, a, b, C) { // a hairline from what is pointed at to the pane that speaks for it
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 30) return;
  p.line(a[0] + ((b[0] - a[0]) / d) * 17, a[1] + ((b[1] - a[1]) / d) * 17, b[0], b[1], C.mid, 0.75);
}
function wedge(p, tx, ty, r, C) { // a sheet of light thrown from the mark to the frame that grew out of it
  const lay = (col, a) => p.layer((x, y) => { const t = (x - tx) / (r.x - tx); return t > 0 && t < 1 && y >= lerp(ty, r.y, t) && y <= lerp(ty, r.y + r.h, t) ? [col, a * (1 - t * 0.5)] : null; }, tx, Math.min(ty, r.y), r.x, Math.max(ty, r.y + r.h));
  lay(INK.deep, 0.62); lay(C.mid, 0.22);
  p.line(tx, ty, r.x, r.y, C.mid, 0.8); p.line(tx, ty, r.x, r.y + r.h - 1, C.mid, 0.8);
}
// A pane: a sheet in dots behind it, a plain dark body for the words, a hairline, corner marks and a heading.
function box(p, r, C, head, tail) {
  const b = { x: r.x + 5, y: r.y - 4, w: r.w, h: r.h };
  fillr(p, b, INK.deep, 0.55); edge(p, b, C.lo);
  fillr(p, r, INK.deep); edge(p, r, C.mid, 0.5);
  for (const [cx, sx] of [[r.x, 1], [r.x + r.w - 1, -1]]) for (const [cy, sy] of [[r.y, 1], [r.y + r.h - 1, -1]]) { hl(p, Math.min(cx, cx + sx * 6), Math.max(cx, cx + sx * 6), cy, C.hi); vl(p, cx, Math.min(cy, cy + sy * 6), Math.max(cy, cy + sy * 6), C.hi); }
  text(p, head, r.x + 9, r.y + 13, C.hi); if (tail) text(p, tail, r.x + r.w - 9, r.y + 13, INK.dim, { right: true });
  hl(p, r.x + 1, r.x + r.w - 2, r.y + 18, C.lo);
}
function rowsOf(p, r, y, rows, C) { // rows of a pane; a row that can be gone to is also where a pointer finds it
  for (const row of rows) {
    const b = { x: r.x + 3, y, w: r.w - 6, h: 15 };
    const nw = row.right ? text(p, row.right, r.x + r.w - 9, y + 11, INK.dim, { right: true }) : 0;
    text(p, fit(row.left, 'hud', 13, r.w - 18 - (nw ? nw + 10 : 0)), r.x + 9, y + 11, row.hi ? C.hi : row.dim ? INK.dim : INK.text);
    if (row.tap) S.hits.push({ ...b, tap: row.tap });
    y += 15;
  }
}
function foot(p, r, C, key) { const fy = r.y + r.h - 17; hl(p, r.x + 1, r.x + r.w - 2, fy, C.lo); const w = text(p, key[0], r.x + 9, fy + 12, C.hi); text(p, key[1], r.x + 9 + w, fy + 12, INK.dim); }
function tag(p, Q, b, on, tap, over) { // a node's name, on a slip; filled when it is the one pointed at
  const CQ = LIGHT[Q.light];
  fillr(p, b, on ? CQ.mid : INK.black); text(p, Q.name, b.x + 5, b.y + 11, on ? INK.deep : CQ.hi);
  if (tap) S.hits.push({ ...b, tap, over });
}

// The moon as it is tonight. lit is how much of the face shows; the shadow comes over from the side the light is leaving.
const moonAt = (when = new Date()) => { const turn = (((when - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1; return { turn, lit: (1 - Math.cos(turn * TAU)) / 2 }; }; // turn: 0 new, 0.5 full
const PHASE = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
function moonNow(p, mx, my, R) {
  const { turn, lit } = moonAt(), side = turn < 0.5 ? -1 : 1, HR = R * 3.2;
  p.layer((x, y) => { const d = Math.hypot(x - mx, y - my); return d < HR && d > R ? [INK.text, 0.34 * (0.3 + 0.7 * lit) * (1 - (d - R) / (HR - R)) ** 2.2] : null; }, Math.floor(mx - HR), Math.floor(my - HR), Math.ceil(mx + HR), Math.ceil(my + HR));
  p.layer((x, y) => {
    const dx = x - mx, dy = y - my; if (Math.hypot(dx, dy) > R) return null;
    if (Math.hypot(dx - side * R * 2 * lit, dy) < R) return [INK.lift, 0.8];
    return [fbm(x / (R * 0.3) + 4, y / (R * 0.3)) > 0.62 ? INK.dim : INK.paper, 1];
  }, Math.floor(mx - R), Math.floor(my - R), Math.ceil(mx + R) + 1, Math.ceil(my + R) + 1);
}

// The kit's soft light, for a plate with clear air in it: where there was nothing, the light itself is laid down.
function glow(canvas, radius, gain) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, img = g.getImageData(0, 0, W, H), d = img.data;
  const want = new Set(BRIGHT.map((c) => rgba(c))), px = new Uint32Array(d.buffer);
  const ch = [0, 1, 2].map(() => new Float32Array(W * H)), tmp = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) if (want.has(px[i])) { ch[0][i] = d[i * 4]; ch[1][i] = d[i * 4 + 1]; ch[2][i] = d[i * 4 + 2]; }
  const pass = (src, dst, n, stride, len) => {
    for (let ln = 0; ln < n; ln++) {
      const o = stride === 1 ? ln * W : ln; let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += src[o + clamp(i, 0, len - 1) * stride];
      for (let i = 0; i < len; i++) { dst[o + i * stride] = sum / (2 * radius + 1); sum += src[o + Math.min(len - 1, i + radius + 1) * stride] - src[o + Math.max(0, i - radius) * stride]; }
    }
  };
  for (const c of ch) for (let k = 0; k < 3; k++) { pass(c, tmp, H, 1, W); pass(tmp, c, W, W, H); }
  for (let i = 0; i < W * H; i++) {
    const r = ch[0][i] * gain, gg = ch[1][i] * gain, b = ch[2][i] * gain, o = i * 4;
    if (d[o + 3]) { d[o] = Math.min(255, d[o] + r); d[o + 1] = Math.min(255, d[o + 1] + gg); d[o + 2] = Math.min(255, d[o + 2] + b); continue; }
    const top = Math.max(r, gg, b); if (top < 2) continue;
    d[o] = (r / top) * 255; d[o + 1] = (gg / top) * 255; d[o + 2] = (b / top) * 255; d[o + 3] = Math.min(255, top);
  }
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- the wood
const DRIFT = 0.4; // how much of the walk the far row follows
let S = null; // the wood as it is drawn for this window
// where you are: the node pointed at (-1 for none), whether you have gone in to it, and the thing open (or 'help')
let at = -1, deep = 0, open = null, moving = false, zooming = false, pending = '';

function made(plate, soft) { // a plate as a canvas of the right size, with the soft light if asked
  const c = document.createElement('canvas'), s = S.s; plate.paint(c, s); if (soft) glow(c, 3 * s, soft);
  c.style.width = `${plate.w * s}px`; c.style.height = `${plate.h * s}px`; return c;
}
function alight(P, x, gy, K) { // the same tree alight, on a plate of its own that is shown when it is pointed at
  const sk = P.sk, pad = 16, ox = Math.floor(x + sk.left * K) - pad, oy = Math.round(gy - sk.top * K) - pad, sp = new Plate(Math.ceil((sk.right - sk.left) * K) + pad * 2, gy - oy + 6);
  draw(sp, sk, { x: x - ox, gy: gy - oy, K, ...(P.kind === 'alder' ? DRESS.alder.lit : B[P.touch || LOOK[P.light]]), haloR: 0.08 });
  const c = made(sp, 0.8); c.className = 'lit'; Object.assign(c.style, { left: `${ox * S.s}px`, top: `${oy * S.s}px` }); return c;
}
function ringLit(x, gy, rx, ry, mid) { // and the ring alight
  const pad = 14, ox = x - rx - pad, oy = gy - ry - pad - 8, sp = new Plate(rx * 2 + pad * 2 + 1, ry * 2 + pad * 2 + 12), cx = x - ox, cy = gy - oy;
  sp.layer((px, py) => { const d = Math.hypot((px - cx) / (rx + pad), (py - cy) / (ry + pad)); return d < 1 ? [INK.phos, 0.34 * (1 - d) ** 1.5] : null; });
  fairy(sp, cx, cy, rx, ry, GLOW, mid);
  const c = made(sp, 1); c.className = 'lit'; Object.assign(c.style, { left: `${ox * S.s}px`, top: `${oy * S.s}px` }); return c;
}
function view(id, ...kids) { const d = document.createElement('div'); d.id = id; d.className = 'view'; Object.assign(d.style, { width: `${S.VW * S.s}px`, height: `${S.H * S.s}px` }); d.append(...kids); return d; }

function lay() { // the measures both views share
  const s = innerWidth >= 900 ? 2 : 1, VW = Math.ceil(innerWidth / s), H = Math.max(300, Math.ceil(innerHeight / s));
  const narrow = VW < 520, g3 = H - BAR - 12, g2 = g3 - 40, g1 = g2 - 40, lead = Math.round(VW * (narrow ? 0.5 : 0.26)), WW = VW + GAP * (STAND.length - 1);
  const pw = narrow ? VW - 22 : Math.min(300, VW - lead - 200), px = narrow ? 9 : VW - 17 - pw; // the panes up close: on the right, or across a narrow window
  S = { s, VW, H, narrow, g1, g2, g3, lead, WW, pw, px, FW: VW + Math.ceil((WW - VW) * DRIFT), tall: clamp((g2 - 40) / 330, 0.6, 1.3), // trees keep their place in a short window, and grow into a tall one
    xs: STAND.map((_, i) => lead + i * GAP + (i % 3 - 1) * 14), cam: 0, hits: [], plate: new Plate(VW, H), close: null, fits: { key: '', h: 0 } };
  root.style.setProperty('--s', s);
}

// The ground, as thick with dots as the trees are: turf that coarsens toward you, and moss in patches.
// clear is [x, y, across]: a place left open, so what stands there can be seen.
function turf(p, W, y0, y1, clear) {
  const bare = (x, y) => (clear ? clamp(Math.hypot((x - clear[0]) / clear[2], (y - clear[1]) / (clear[2] * 0.4)) - 0.55) : 1);
  p.layer((x, y) => { const t = clamp((y - y0) / (y1 - y0)); return [CORD, bare(x, y) * (0.08 + 0.45 * fbm(x / (16 + 40 * t), y / (4 + 10 * t))) * (0.6 + 0.4 * t)]; }, 0, y0, W, y1);
  p.layer((x, y) => { const c = fbm(x / 60 + 5, y / 18 + 1); return c > 0.56 ? [INK.bmoss, bare(x, y) * clamp((c - 0.56) * 6) * 0.55] : null; }, 0, y0, W, y1);
}

// Far off: the whole grove on one plate, every tree of the row in its order, the places in front.
function plantWhole() {
  const t0 = performance.now(), { VW, H, narrow, g1 } = S, r = rng(977), R = (a, b) => a + (b - a) * r();
  const hz = Math.round(H * (narrow ? 0.46 : 0.62)), m = narrow ? 26 : Math.round(VW * 0.085), sp = (VW - 2 * m) / (STAND.length - 1);
  const sky = new Plate(VW, H), rs = rng(4242);
  backdrop(sky, VW, H, g1, MOOD.night, 4);
  // the air is as full as the wood: more stars, thin cloud, and two ridges behind the trees
  for (let i = 0; i < (VW * hz) / 420; i++) sky.dot(rs() * VW, rs() * hz * 0.85, rs() < 0.15 ? INK.paper : rs() < 0.5 ? INK.text : INK.fog);
  sky.layer((x, y) => { const c = fbm(x / 130 + 7, y / 11 + 2); return c > 0.54 ? [INK.fog, 0.5 * clamp((c - 0.54) * 5) * clamp(1.15 - y / hz)] : null; }, 0, 0, VW, hz);
  [[104, 150, INK.ground, INK.rule, INK.lift], [50, 64, INK.soil, INK.rule, INK.ground]].forEach(([tall, wide, body, rim, face], k) => {
    const high = tall * (narrow ? 0.6 : 1), tops = Array.from({ length: VW }, (_, x) => hz - high * (0.25 + 0.9 * fbm(x / wide + 9 * k + 3, k + 0.5) + 0.12 * fbm(x / 9, k + 4)));
    sky.layer((x, y) => { const d = y - tops[x]; return d < 0 ? null : [d < 1 ? rim : body, 1]; }, 0, Math.floor(hz - high * 1.3), VW, g1);
    sky.layer((x, y) => { const d = y - tops[x]; return d < 1 ? null : [face, 0.6 * Math.max(0.3, 1 - d / (high * 0.6)) * (0.4 + 1.2 * fbm(x / 8 + k, y / 5))]; }, 0, Math.floor(hz - high * 1.3), VW, g1); // dots all the way down, so a tall window shows no flat slab
  });
  moonNow(sky, Math.round(VW * 0.5), Math.round(H * 0.12), narrow ? 18 : 24);

  const kw = clamp((hz - 150) / 322, 0.3, narrow ? 0.45 : 0.6), you = [Math.round(VW / 2), H - BAR - 6], w = new Plate(VW, H);
  for (let x = R(2, 10), i = 0; x < VW; x += R(9, 17), i++) // a far row along the edge of the ground
    draw(w, skeleton(i % 4 === 1 ? 'young' : 'birch', 1200 + i), { x: Math.round(x), gy: hz - Math.round(R(0, 4)), K: Math.round(R(40, 78) * kw * 1.5), ...(i % 7 === 3 ? B.farRose : i % 7 === 5 ? B.farAmber : B.far) });
  w.layer(() => [INK.soil, 1], 0, hz, VW, H);
  w.layer((x, y) => [INK.ground, clamp((y - hz) / (H - hz)) * 0.7 * fbm(x / 30, y / 4) * 2], 0, hz, VW, H);
  w.layer((x, y) => [INK.phos, 0.14 * clamp(1 - Math.abs(y - (hz - 8)) / 26) * fbm(x / 60 + 2, y / 8) * 2], 0, hz - 34, VW, hz + 18);
  // the ring stands out on the open ground, between the trees and where you stand
  const gx = Math.round(m + RING.tree * sp), gy = Math.round(lerp(hz, you[1], 0.38)), rx = narrow ? 9 : 13;
  RING.w = { x: gx, gy, top: gy - 12, n: [gx, gy - 2] }; RING.things[0].w = [gx, gy - 2];
  turf(w, VW, hz, H, [gx, gy, narrow ? 30 : 46]);
  const lit = [], rows = STAND.map(([kind, hush, K0], i) => ({ kind, hush, i, d: DEPTH[i], x: Math.round(m + i * sp), K: Math.round(K0 * kw * (1 - 0.13 * DEPTH[i])), gy: hz + 12 - DEPTH[i] * 8 }));
  for (const t of rows) { const P = places.find((p) => p.tree === t.i); if (P) P.w = { x: t.x, gy: t.gy, top: Math.round(t.gy - P.sk.top * t.K), n: [t.x, Math.round(t.gy - P.sk.top * t.K * 0.58)] }; }
  for (let i = 0; i < VW * 3; i++) {
    const x = r() * VW, y = lerp(hz + 4, H - BAR, r() ** 0.7), h = 1 + r() * (1 + (5 * (y - hz)) / (H - hz)); if (Math.hypot(x - gx, (y - gy) * 2.5) < 40) continue;
    w.line(x, y, x + (r() - 0.5) * 2, y - h, r() < 0.15 ? INK.phos : CORD, 0.8);
  }
  // The trees, the far ones first, each kept for the ground (standing, below): how near it stands, and its foot.
  const top = hz - 18, front = new Int16Array(VW * (H - BAR - top)), blocks = [], stood = standing(w, top, H - BAR, front, blocks);
  for (const t of [...rows].sort((a, b) => b.d - a.d)) {
    const P = places.find((p) => p.tree === t.i);
    stood(P ? P.sk : skeleton(t.kind, 31 + t.i * 7), { x: t.x, gy: t.gy, K: t.K, ...HUSH[t.kind === 'alder' ? 'alder' : P ? QUIET[P.light] : t.hush] });
    if (t.i % 3 !== 1) tuft(w, t.x + (t.i % 2 ? 8 : -7), t.gy + 3, 40 + t.i, [GLOW, INK.pink, GLOW, INK.gold][t.i % 4], 0.7);
    if (!P) continue;
    P.things.forEach((T, j) => { T.w = [Math.round(t.x + P.tips[j].x * t.K), Math.round(t.gy - P.tips[j].y * t.K)]; });
    P.wlit = alight(P, t.x, t.gy, t.K); lit.push(P.wlit);
  }
  for (let i = 0; i < (narrow ? 8 : 16); i++) { // whips on the open ground, larger the nearer they stand, and none in the ring's clearing
    const x = Math.round(R(6, VW - 6)), y = Math.round(lerp(hz + 24, H - BAR - 4, r() ** 0.8)); if (Math.hypot(x - gx, (y - gy) * 2.5) < 60) continue;
    stood(skeleton(i % 4 ? 'sapling' : 'young', 1500 + i), { x, gy: y, K: Math.round(R(20, 34) * (1 + (y - hz) / (H - hz))), ...[HUSH.low, HUSH.low, HUSH.rose, HUSH.gold][i % 4] });
  }
  // the stones, in the places they have up close, larger the nearer they lie; the far ones first, each giving way to whatever already stands nearer
  const rocks = STONES.map(([kind, at, fore, across], i) => { const y = Math.round(lerp(hz + 22, H - BAR - 8, fore)); return { kind, x: Math.round(m + at * sp), y, w: Math.max(7, Math.round(across * kw * 0.5 * (1 + (y - hz) / (H - hz)))), seed: 700 + i }; })
    .filter((_, i) => !narrow || i % 2 === 0).sort((a, b) => a.y - b.y);
  for (const k of rocks) stood.kept(k.y, () => stone(w, k.kind, k.x, k.y, k.w, k.seed), true);
  for (let i = 0; i < (narrow ? 5 : 9); i++) { // mushrooms here and there, but none that a stone would hide
    const x = Math.round(R(10, VW - 10)), y = Math.round(lerp(hz + 26, H - BAR - 8, r())), big = 0.8 + r() * 0.7;
    if (!rocks.some((k) => y <= k.y && y > k.y - k.w * RISE[k.kind] - 4 && Math.abs(x - k.x) < k.w / 2 + 8)) tuft(w, x, y, 300 + i, [GLOW, GLOW, INK.pink, INK.gold][i % 4], big);
  }
  fairy(w, gx, gy, rx, 3, LIGHT.phos.mid, 2); RING.wlit = ringLit(gx, gy, rx, 3, 2); lit.push(RING.wlit);
  for (let i = 0; i < VW / 12; i++) w.dot(r() * VW, hz - 70 + r() * 100, r() < 0.5 ? GLOW : r() < 0.6 ? INK.gold : INK.pink, 0.9);
  // the names of the nodes, on slips over the crowns at two heights
  const crown = Math.min(...places.map((P) => P.w.top));
  nodes.forEach((Q, k) => { const tw = Math.ceil(width(Q.name, 'hud', 13)) + 10; Q.tag = { x: clamp(Math.round(Q.w.x - tw / 2), 3, VW - 3 - tw), y: crown - (k % 2 ? 38 : 22), w: tw, h: 15 }; });

  for (const c of lit) c.classList.toggle('on', nodes[at] && c === nodes[at].wlit);
  const base = made(w, 0.6), over = document.createElement('canvas'), folk = document.createElement('canvas');
  Object.assign(over.style, { width: `${VW * S.s}px`, height: `${H * S.s}px` });
  Object.assign(folk.style, { top: `${top * S.s}px`, width: `${VW * S.s}px`, height: `${(H - BAR - top) * S.s}px` });
  Object.assign(S, { hz, sky: made(sky, 0.8), whole: view('whole', base, ...lit, folk), over, floor: { top, front, blocks, canvas: folk } });
  wood.replaceChildren(S.sky, S.whole, over);
  root.dataset.planted = Math.round(performance.now() - t0);
  arrive();
}

// Up close: the row you walk along, one tree to a stride.
function plantClose() {
  const t0 = performance.now(), { s, VW, H, g1, g2, g3, lead, WW, FW, tall, xs } = S, r = rng(53 * 4 + 1), R = (a, b) => a + (b - a) * r();
  const far = new Plate(FW, H), nf = Math.round(FW / 69);
  for (let i = 0; i < nf; i++) {
    const x = ((i + R(0.15, 0.85)) / nf) * FW, K = Math.round(R(120, 175) * tall), gy = g1 + Math.round(R(0, 5));
    draw(far, skeleton(i % 5 === 3 ? 'clump' : 'birch', 400 + i), { x, gy, K, ...(i % 6 === 2 ? B.farRose : i % 6 === 5 ? B.farAmber : B.far) });
  }
  far.layer((x, y) => [INK.phos, 0.16 * clamp(1 - Math.abs(y - (g1 - 24)) / 46) * fbm(x / 70 + 2, y / 9) * 2], 0, g1 - 70, FW, g1 + 6);

  const near = new Plate(WW, H), top = g2 - 48, front = new Int16Array(WW * (H - top)), blocks = [], stood = standing(near, top, H, front, blocks);
  near.layer(() => [INK.soil, 1], 0, g1 + 6, WW, H);
  near.layer((x, y) => [INK.ground, clamp((y - g1) / (H - g1)) * 0.7 * fbm(x / 30, y / 4) * 2], 0, g1 + 6, WW, H);
  turf(near, WW, g1 + 6, H);
  // a row between the far one and yours: thin and cool, and now and then a pink or a gold one
  for (let x = R(20, 70), i = 0; x < WW; x += R(64, 112), i++) {
    const look = i % 7 === 3 ? B.farRose : i % 7 === 5 ? B.farAmber : i % 4 === 1 ? B.low : B.far;
    stood(skeleton(i % 5 === 2 ? 'clump' : i % 3 ? 'young' : 'birch', 600 + i), { x: Math.round(x), gy: Math.round(lerp(g1 + 8, g2 - 4, r())), K: Math.round(R(150, 215) * tall), ...look });
  }
  // a few dark alders, so there is something for the light to stand against
  for (let x = R(80, 200), i = 0; x < WW; x += R(260, 420), i++) {
    if (xs.some((sx) => Math.abs(sx - x) < 46)) continue;
    stood(skeleton('alder', 800 + i), { x: Math.round(x), gy: g2 + Math.round(R(-4, 6)), K: Math.round(R(215, 280) * tall), ...DRESS.alder.unlit, catkins: { share: 0.14, len: 0.016, ink: INK.gold } });
  }
  near.layer((x, y) => [INK.phos, 0.1 * clamp(1 - Math.abs(y - (g2 - 12)) / 30) * fbm(x / 50 + 9, y / 6) * 2], 0, g2 - 44, WW, g2 + 20);
  const lit = [];
  STAND.forEach(([kind, hush, K0], i) => {
    const P = places.find((p) => p.tree === i), K = Math.round(K0 * tall), gy = g2 + 12 + (i % 2) * 7, x = xs[i];
    stood(P ? P.sk : skeleton(kind, 31 + i * 7), { x, gy, K, ...HUSH[kind === 'alder' ? 'alder' : P ? QUIET[P.light] : hush] });
    if (i % 3 !== 1) tuft(near, x + (i % 2 ? 15 : -13), gy + 3, 40 + i, [GLOW, INK.pink, GLOW, INK.gold][i % 4], 1.3);
    if (!P) return;
    Object.assign(P, { x, gy, top: Math.round(gy - P.sk.top * K) });
    P.things.forEach((T, j) => { T.n = [Math.round(x + P.tips[j].x * K), Math.round(gy - P.tips[j].y * K)]; });
    P.lit = alight(P, x, gy, K); lit.push(P.lit);
  });
  // the ring, in front of the row and between two of its trees
  const gx = Math.round((xs[7] + xs[8]) / 2), gy = g3 - 1;
  fairy(near, gx, gy, 30, 7, LIGHT.phos.mid, 5);
  Object.assign(RING, { x: gx, gy, top: gy - 30, lit: ringLit(gx, gy, 30, 7, 5) }); RING.things[0].n = [gx, gy - 9]; lit.push(RING.lit);
  // whips in front, away from the nodes
  for (let x = R(60, 140), i = 0; x < WW; x += R(120, 210), i++) {
    if (xs.some((sx) => Math.abs(sx - x) < 34) || Math.abs(gx - x) < 48) continue;
    stood(skeleton('sapling', 900 + i), { x: Math.round(x), gy: Math.round(lerp(g2 + 16, g3 + 4, r())), K: Math.round(R(44, 104)), ...[HUSH.low, HUSH.rose, HUSH.low, HUSH.gold][i % 4] });
  }
  // the stones, the far ones first, each giving way to whatever already stands nearer
  STONES.map(([kind, at, fore, across], i) => ({ kind, x: Math.round(lead + at * GAP), gy: Math.round(lerp(g2 - 4, g3 + 3, fore)), w: Math.round(across * tall * lerp(0.62, 1, fore)), seed: 700 + i }))
    .sort((a, b) => a.gy - b.gy).forEach((k) => stood.kept(k.gy, () => stone(near, k.kind, k.x, k.gy, k.w, k.seed), true));
  for (let i = 0; i < WW * 1.2; i++) { const x = r() * WW, h = 1 + r() * 5; near.line(x, g3 + 12 * r(), x + (r() - 0.5) * 3, g3 + 12 * r() - h, r() < 0.2 ? INK.phos : CORD, 0.9); }
  for (let i = 0; i < WW / 17; i++) near.dot(r() * WW, g1 - 30 + r() * (g3 - g1 + 30), r() < 0.5 ? GLOW : r() < 0.6 ? INK.gold : INK.pink, 0.9);

  for (const c of lit) c.classList.toggle('on', nodes[at] && c === nodes[at].lit);
  const box = document.createElement('div'), ground = made(near, 0.5);
  Object.assign(box.style, { width: `${WW * s}px`, height: `${H * s}px` }); box.append(ground, ...lit);
  Object.assign(S, { far: made(far, 0), near: box, nook: { top, front, blocks, box } }); S.close = view('close', S.far, box);
  wood.insertBefore(S.close, S.over); void S.close.offsetWidth;
  root.dataset.close = Math.round(performance.now() - t0);
  lodge();
}

// ---------------------------------------------------------------- who lives on the ground
// A few sticky spirits, to be found and not shown: they keep to the trees, and mostly all there is of one is half
// a face beside a trunk. They are the motes study's (site/kit/motes: three files, brought once the grove is on the
// glass), and all this does is give them a floor: one far off, and one up close, where they watch whoever walks
// the row. They are not nodes, nothing points at them and they point at nothing. Who is there changes with the day.
let MOTES = null, alive = 0;
const BOX = 72, today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const motes = () => (MOTES = MOTES || import('/kit/motes/studies/spirits/spirit.js'));
// A tree drawn on a plate, and what the ground needs to know of it kept: how near it stands, wherever it wrote on
// the band from top down to bottom (front), and its foot (blocks). So whatever lives on the ground can pass behind
// one tree and in front of another.
function standing(w, top, bottom, front, blocks) {
  const W = w.w;
  const kept = (gy, fn, behind) => { // whatever fn draws stands at gy; with behind, none of it lands where something nearer already stands
    w.dot = function (x, y, col, a = 1) {
      x = Math.round(x); y = Math.round(y);
      const k = x >= 0 && x < W && y >= top && y < bottom ? (y - top) * W + x : -1, was = k < 0 ? null : this.c[y * W + x];
      if (behind && k >= 0 && front[k] > gy - top) return;
      Plate.prototype.dot.call(this, x, y, col, a);
      if (k >= 0 && (a >= 1 || this.c[y * W + x] !== was) && front[k] < gy - top) front[k] = gy - top;
    };
    fn(); delete w.dot;
  };
  const stood = (sk, o) => {
    kept(o.gy, () => draw(w, sk, o));
    for (const st of sk.stems) if (!st.t0) blocks.push({ x: o.x + st.tx(0) * o.K, y: o.gy - top, w: st.tw(0.01) * o.K });
  };
  return Object.assign(stood, { kept });
}
// A piece of the ground's band, its corner at (ox, oy) on it, drawn on in the band's own measure: a dot is left out
// where something nearer stands. near is how near the drawer is; with none, a dot lies where it falls.
class Veil extends Plate {
  constructor(w, h, front, fw) { super(w, h); Object.assign(this, { front, fw, ox: 0, oy: 0, near: null }); }
  dot(x, y, col, a = 1) {
    x = Math.round(x); y = Math.round(y);
    const i = x - this.ox, j = y - this.oy;
    if (i < 0 || j < 0 || i >= this.w || j >= this.h || this.front[y * this.fw + x] > (this.near ?? y)) return;
    if (a >= 1 || this.lit(a, x, y)) this.c[j * this.w + i] = col;
  }
  layer(fn, x0, y0, x1, y1) {
    for (let y = Math.max(this.oy, y0); y < Math.min(this.oy + this.h, y1); y++) for (let x = Math.max(this.ox, x0); x < Math.min(this.ox + this.w, x1); x++) {
      const r = fn(x, y); if (r) this.dot(x, y, r[0], r[1]);
    }
    return this;
  }
  lit(a, x, y) { return window.GROVE_MADE.lit(a, x, y); } // the motes plate is asked this by what draws on it; this kit keeps it beside the plate
}
function arrive() { // far off: three in a wide window, two in a narrow one, small, and each begins behind a tree if one will have it
  const mine = S;
  motes().then((M) => {
    if (S !== mine) return; // the window changed while they were on their way
    const { VW, H, narrow, hz, floor } = S, day = today(), r = rng(day * 131 + 7), kinds = Object.keys(M.LOOKS);
    const y0 = hz + 3 - floor.top, y1 = H - BAR - 7 - floor.top, [far, near] = narrow ? [3, 5.6] : [2.4, 4.6]; // a dot is half the size on a narrow window, so they are a little more dots there
    const world = { x0: 4, x1: VW - 5, y0, y1, size: (y) => lerp(far, near, clamp((y - y0) / (y1 - y0)) ** 1.2), blocks: floor.blocks, drops: [], spirits: [], shy: 0.6 };
    for (let i = 0; i < (narrow ? 2 : 3); i++) {
      const sp = M.spirit(world, { seed: day * 50 + i, x: lerp(12, VW - 12, r()), y: lerp(y0, y1, r() ** 0.8), look: kinds[Math.floor(r() * kinds.length)] });
      world.spirits.push(sp); M.tuck(sp, world);
    }
    Object.assign(floor, { M, world, plate: new Veil(VW, H - BAR - floor.top, floor.front, VW), t: 0, last: 0 });
    for (let k = 0; k < 90; k++) pass(floor); // three seconds go by unseen, so they are found as they would be
    world.drops.length = 0;
    drawn(floor); wake();
  }).catch(() => { MOTES = null; }); // without them the wood is as it was
}
function lodge() { // up close: three, or two, each with eyes and a small plate of its own that goes where it goes
  const mine = S;
  motes().then((M) => {
    if (S !== mine || S.nook.M) return;
    const { WW, narrow, g2, g3, nook } = S, day = today(), r = rng(day * 173 + 3), kinds = Object.keys(M.LOOKS);
    const y0 = g2 - 30 - nook.top, y1 = g3 - 3 - nook.top, [far, near] = narrow ? [6, 8.6] : [5.2, 7.4]; // from among the row behind yours to the open ground before it
    const world = { x0: 6, x1: WW - 7, y0, y1, size: (y) => lerp(far, near, clamp((y - y0) / (y1 - y0))), blocks: nook.blocks, drops: [], spirits: [], shy: 0.92 };
    const folk = Array.from({ length: narrow ? 2 : 3 }, (_, i) => {
      const sp = M.spirit(world, { seed: day * 50 + 20 + i, x: lerp(6, WW - 7, r()), y: lerp(y0, y1, r()), look: kinds[Math.floor(r() * kinds.length)], eyes: true }), canvas = document.createElement('canvas'); // anywhere on the row, should no tree in the window have it
      world.spirits.push(sp); nook.box.insertBefore(canvas, nook.box.children[1] || null);
      return { sp, canvas, plate: new Veil(BOX, BOX, nook.front, WW) };
    });
    Object.assign(nook, { M, world, folk, t: 0, last: 0 });
    if (deep) watched(true);
    wake();
  }).catch(() => { MOTES = null; });
}
// Up close they watch whoever walks the row, from behind the trees in the window that the panes leave clear, and
// never the tree stood at. One that is out of the window you come to is found already hidden there, having got
// there while the row went by; one that is still in it makes its own way.
function watched(fresh) {
  const F = S.nook; if (!F || !F.M) return;
  const cam = camOf(at), W = F.world;
  fresh = fresh || !W.watch || still.matches;
  W.watch = { x: nodes[Math.max(0, at)].x, x0: cam + 10, x1: cam + (S.narrow ? S.VW : S.px) - 10 };
  for (const sp of W.spirits) if (fresh || sp.x < cam - 24 || sp.x > cam + S.VW + 24) F.M.tuck(sp, W);
  if (fresh) for (let k = 0; k < 60; k++) pass(F);
  peeked(F);
}
function pass(F) { F.t += 1 / 30; for (const sp of F.world.spirits) F.M.step(sp, F.world, 1 / 30, F.t); }
function drawn(F) { // far off, the band again: what they have dropped, then each of them, the farthest first
  const p = F.plate; p.c.fill(null); p.near = null; F.M.drops(p, F.world, 1 / 30);
  for (const sp of [...F.world.spirits].sort((a, b) => a.y - b.y)) { p.near = sp.y; F.M.draw(p, sp, F.t); }
  p.paint(F.canvas, S.s);
}
function peeked(F) { // up close, each one's own plate again and moved to where it is: only those in the window
  const { s, VW } = S, cam = camOf(at);
  F.world.drops.length = 0;
  for (const { sp, plate, canvas } of F.folk) {
    canvas.hidden = sp.x < Math.min(cam, S.cam) - BOX || sp.x > Math.max(cam, S.cam) + VW + BOX; if (canvas.hidden) continue;
    Object.assign(plate, { ox: Math.round(sp.x) - BOX / 2, oy: Math.round(sp.y - sp.r) - BOX / 2, near: sp.y });
    plate.c.fill(null); F.M.draw(plate, sp, F.t); plate.paint(canvas, s);
    canvas.style.transform = `translate(${plate.ox * s}px,${(F.top + plate.oy) * s}px)`;
  }
}
// They move only while they can be seen, thirty times a second, and not at all for someone who asked for stillness.
const seen = () => S && walking() && !open && !still.matches && (deep ? S.nook && S.nook.M : S.floor.M);
function wake() { if (!alive && seen()) alive = requestAnimationFrame(live); }
function live(now) {
  alive = 0; if (!seen()) return;
  const F = deep ? S.nook : S.floor;
  if (now - F.last >= 32) { F.last = now; pass(F); (deep ? peeked : drawn)(F); }
  alive = requestAnimationFrame(live);
}

// ---------------------------------------------------------------- what is shown where you stand
const camOf = (i) => clamp(nodes[Math.max(0, i)].x - S.lead, 0, S.WW - S.VW);
const yOf = (dotY) => innerHeight - (S.H - dotY) * S.s; // a row of dots, as a height in the window
const lightOf = (P) => LIGHT[P ? P.light : 'phos'];
const reading = () => (open && open !== 'help' ? open : null);

const keyOf = (P, T) => (T ? `${P.id}/${T.id}` : 'help');
function frame() { // where the reader stands: beside the tree, or the whole window when there is no room; no taller than what it holds
  const { s, VW, H, narrow, lead, fits } = S, P = nodes[at], T = reading(), need = fits.key === keyOf(P, T) ? fits.h : 0;
  if (narrow) { const h = need && need < H - BAR ? need : H - BAR; return { x: 0, y: H - BAR - h, w: VW, h, n: 0 }; } // a short one lies along the foot
  const n = T && !T.term ? Math.min(2, P.things.length - 1) : 0, x = lead + 128, y = 12 + n * 14, h = H - BAR - 8 - y, w = Math.min(VW - 12 - n * 8 - x, Math.round(900 / s)); // room over it for the sheets behind
  if (!need || need >= h) return { x, y, w, h, n };
  return { x, y: T ? clamp(Math.round(T.n[1] - need / 2), y, y + h - need) : y, w, h: need, n }; // a short one stands level with its mark
}
function trace(p, rows, C) { // where you are, from ~ down
  const r = { x: 12, y: 18, w: Math.min(156, S.VW - 24), h: 18 + rows.length * 15 + 6 };
  box(p, r, C, 'TRACE'); rowsOf(p, r, r.y + 21, rows, C);
}

function paintFar(p, P, C) {
  const { VW, H, narrow } = S;
  for (const Q of nodes) S.hits.push({ x: Q.w.x - 20, y: Q.w.top - 4, w: 40, h: Q.w.gy - Q.w.top + 10, tap: () => (at === Q.i ? into(Q) : mark(Q.i)), over: () => { if (at !== Q.i) mark(Q.i); } });
  if (P) { // what the node pointed at is tied to: one quiet thread to each such node, and none while nothing is pointed at
    const tied = new Set(); for (const [T, U] of PAIRS) if ((T.P === P) !== (U.P === P)) tied.add(T.P === P ? U.P : T.P);
    for (const Q of tied) sag(p, P.w.n, Q.w.n, C.mid, 0.6, 3, 0.07);
  }
  for (const Q of nodes) {
    const CQ = LIGHT[Q.light], on = Q === P, b = Q.tag;
    p.line(b.x + (b.w >> 1), b.y + b.h, Q.w.n[0], Q.w.n[1] - (on ? 16 : 5), on ? CQ.hi : CQ.mid, on ? 0.9 : 0.5);
    for (const T of Q.things) if (!Q.ring) { if (on) { p.disc(T.w[0], T.w[1], 2, INK.deep); p.ring(T.w[0], T.w[1], 2, INK.paper); } else p.disc(T.w[0], T.w[1], 1, CQ.mid); }
    if (!on) { p.disc(Q.w.n[0], Q.w.n[1], 3, INK.deep, 0.7); p.ring(Q.w.n[0], Q.w.n[1], 3, CQ.mid); p.dot(Q.w.n[0], Q.w.n[1], CQ.hi); }
    tag(p, Q, b, on, () => (at === Q.i ? into(Q) : mark(Q.i)), () => { if (at !== Q.i) mark(Q.i); });
  }
  if (P) target(p, P.w.n[0], P.w.n[1], C);
  if (!narrow) trace(p, [{ left: '≡ ~' }, ...(P ? [{ left: `↓ ${P.id}`, dim: true, tap: () => into(P) }] : [])], C);
  // what is pointed at, and what it holds: two panes on the ground, either side of where you stand, and the sky left alone
  const w = narrow ? Math.min(264, VW - 24) : Math.min(264, (VW - 60) >> 1), n = P ? P.things.length : 0, hh = 18 + n * 15 + 9, lines = P ? [] : wrap(SAYS, 'hud', 13, w - 18, 3);
  const h = 18 + 30 + (P ? 16 + 6 + 17 : lines.length * 14 + 8);
  const a = narrow ? { x: (VW - w) >> 1, y: H - BAR - 12 - h - (P ? hh + 14 : 0), w, h } : { x: 12, y: H - BAR - 12 - h, w, h };
  box(p, a, C, P ? `NODE · ${P.ring ? 'TERMINAL' : 'PLACE'}` : '~', P ? `${P.i + 1} of ${nodes.length}` : `${nodes.length} nodes · ${all.length} things`);
  text(p, P ? P.name : 'Spriggan', a.x + 9, a.y + 40, INK.paper, { font: 'serif', px: 20 });
  let y = a.y + 48;
  if (P) text(p, P.ring ? 'a ring of mushrooms' : `${n} ${n === 1 ? 'thing' : 'things'} · ${AN[P.kind]}`, a.x + 9, y + 12, INK.text);
  else for (const ln of lines) { y += 14; text(p, ln, a.x + 9, y - 2, INK.dim); }
  if (!P) return;
  foot(p, a, C, narrow ? ['tap', ' again to go in'] : ['enter', ' go in']);
  S.hits.push({ ...a, tap: () => into(P) });
  const b = { x: narrow ? a.x : VW - 17 - w, y: H - BAR - 12 - hh, w, h: hh };
  box(p, b, C, 'HOLDS', String(n));
  rowsOf(p, b, b.y + 21, P.things.map((T) => ({ left: T.file, right: T.note, tap: () => { P.sel = T.j; into(P); } })), C);
  leader(p, P.w.n, narrow ? [a.x + (w >> 1), a.y] : [a.x + a.w - 1, a.y], C);
}

function paintNear(p, P, C) {
  const { VW, H, narrow, lead, pw, px } = S, cam = Math.round(S.cam), T = P.things[P.sel], on = (pt) => [pt[0] - cam, pt[1]], pt = on(T.n);
  // what is pointed at, and what it is tied to: measured first, so the names in the wood keep clear of them
  const inner = pw - 18, title = wrap(T.title, 'serif', 20, inner, 2), lines = wrap(T.opening, 'hud', 13, inner, narrow ? 2 : 3), tags = T.tags.length ? fit(T.tags.join(' · '), 'hud', 13, inner) : '';
  const a = open ? null : { x: px, y: narrow ? 36 : 18, w: pw, h: 18 + 8 + title.length * 24 + 16 + (tags ? 14 : 0) + 6 + lines.length * 14 + 8 + 17 };
  const kin = T.kin.slice(0, 5), kh = 18 + kin.length * 15 + 9, b = a && !narrow && kin.length && H - BAR - 12 - kh >= a.y + a.h + 12 ? { x: px, y: H - BAR - 12 - kh, w: pw, h: kh } : null;
  // and, while reading, the headings of what is read
  const f = open && !narrow ? frame() : null, most = Math.min(9, Math.floor((H - BAR - 12 - 125) / 15)), from = clamp(head - (most >> 1), 0, Math.max(0, heads.length - most));
  let o = f && T === reading() && heads.length ? { x: 12, y: 101, w: 156, h: 18 + Math.min(most, heads.length) * 15 + 6 } : null;
  if (o && pt[0] < 184 && pt[1] > o.y - 14 && pt[1] < o.y + o.h + 14) o = null; // never over the mark it came from
  const right = narrow ? VW : f ? f.x : px, under = o ? o.y + o.h + 6 : 96;
  for (const Q of nodes) { // the nodes in sight: the tree is a way to it, and the others' names stand over them
    const x = Q.x - cam; if (x < -60 || x > VW + 60) continue;
    S.hits.push({ x: x - 40, y: Q.top - 6, w: 80, h: Q.gy - Q.top + 10, tap: Q === P ? () => read(T) : () => stand(Q.i) });
    const t = { x: Math.round(x - Q.tag.w / 2), y: Math.max(4, Q.top - 22), w: Q.tag.w, h: 15 };
    if (Q !== P && (narrow ? t.y > 170 : (t.x > 176 || t.y > under) && t.x + t.w < right - 4)) tag(p, Q, t, false, () => stand(Q.i));
  }
  if (moving) return;
  // every thing in sight is a mark on its tree; the threads of the one pointed at hang between them
  for (const { U } of T.kin) sag(p, pt, on(U.n), C.mid, 0.8, 2);
  for (const Q of nodes) for (const U of Q.things) {
    const [x, y] = on(U.n); if (x < -8 || x > VW + 8 || U === T) continue;
    p.disc(x, y, 2, INK.deep); p.ring(x, y, 2, LIGHT[Q.light].mid);
    if (Q !== P) S.hits.push({ x: x - 6, y: y - 6, w: 12, h: 12, tap: () => stand(Q.i, U.j) });
  }
  const beside = (r, y) => r && y + 9 > r.y - 6 && y - 9 < r.y + r.h;
  if (!open && !P.ring) for (const U of P.things) { // and each of this tree's things is named beside its mark
    const [x, y] = on(U.n), sel = U === T, lx = x + (sel ? 25 : 8), room = Math.min(190, (beside(a, y) || beside(b, y) ? px : VW) - lx - 8); if (room < 40) continue;
    const label = fit(U.file, 'hud', 13, room - 8), l = { x: lx, y: y - 8, w: Math.ceil(width(label, 'hud', 13)) + 8, h: 15 };
    fillr(p, l, sel ? C.mid : INK.black); text(p, label, l.x + 4, l.y + 11, sel ? INK.deep : INK.text);
    S.hits.push({ x: x - 7, y: l.y, w: l.x + l.w - x + 7, h: 15, tap: () => read(U), over: sel ? null : () => stand(P.i, U.j) });
  }
  if (f) wedge(p, pt[0], pt[1], f, C);
  target(p, pt[0], pt[1], C, 7);
  if (narrow) { // the way out, where a thumb looks for it and wide enough to find: its reach is wider than its drawing
    const b = { x: 6, y: 4, w: Math.ceil(width('↑ out to the grove', 'hud', 13)) + 16, h: 22 };
    fillr(p, b, INK.black); edge(p, b, C.mid); text(p, '↑ out to the grove', b.x + 8, b.y + 15, C.hi);
    S.hits.push({ x: 0, y: 0, w: b.x + b.w + 10, h: 31, tap: () => (open ? move(null) : close()) });
  }
  else trace(p, [{ left: '↑ ~', tap: () => (open ? move(null) : close()) }, { left: `${open ? '↑' : '≡'} ${P.id}`, tap: open ? close : null }, { left: `${open ? '≡' : '↓'} ${T.file}`, dim: !open, tap: open ? null : () => read(T) }], C);
  if (o) {
    box(p, o, C, 'OUTLINE', `${Math.max(1, head + 1)} of ${heads.length}`);
    rowsOf(p, o, o.y + 21, heads.slice(from, from + most).map((hd, k) => ({ left: hd.textContent, hi: from + k === head, dim: from + k !== head, tap: () => page.scrollTo({ top: hd.offsetTop - 16, behavior: still.matches ? 'auto' : 'smooth' }) })), C);
  }
  if (!a) return;
  box(p, a, C, `NODE · ${T.term ? 'TERMINAL' : T.file.endsWith('.md') ? 'POST' : P.name.toUpperCase()}`, P.things.length > 1 ? `${T.j + 1} of ${P.things.length}` : '');
  let y = a.y + 26;
  for (const ln of title) { y += 24; text(p, ln, a.x + 9, y - 5, INK.paper, { font: 'serif', px: 20 }); }
  y += 16; text(p, T.when, a.x + 9, y - 3, C.hi);
  if (tags) { y += 14; text(p, tags, a.x + 9, y - 3, INK.dim); }
  y += 6; for (const ln of lines) { y += 14; text(p, ln, a.x + 9, y - 3, INK.text); }
  foot(p, a, C, narrow ? ['tap', T.term ? ' to open' : ' to read'] : ['enter', T.term ? ' open' : ' read']);
  S.hits.push({ ...a, tap: () => read(T) });
  if (narrow) return;
  leader(p, pt, [a.x, a.y + a.h - 1], C);
  if (!b) return;
  box(p, b, C, 'THREADS', String(T.kin.length));
  rowsOf(p, b, b.y + 21, kin.map(({ U, tag: why }) => ({ left: U.file, right: why, tap: () => stand(U.P.i, U.j) })), C);
  leader(p, pt, [b.x, b.y], C);
}

function paint() {
  const p = S.plate, { VW, H, narrow } = S, P = nodes[at], C = lightOf(P), T = reading();
  p.c.fill(null); S.hits = [];
  if (!zooming) { if (deep && P) paintNear(p, P, C); else paintFar(p, P, C); }
  // the line along the foot: where you are, and what the keys do
  const y0 = H - BAR, yb = y0 + 12, here = `~${deep && P ? '/' + P.id : ''}${T ? '/' + T.file : ''}`;
  p.layer(() => [INK.black, 1], 0, y0, VW, H);
  p.layer((x) => [C.lo, clamp(Math.min(x, VW - x) / 160)], 0, y0, VW, y0 + 1);
  if (narrow) text(p, open ? fit(here, 'hud', 13, VW - 16) : deep ? fit('tap a mark · swipe to walk · ↑ to leave', 'hud', 13, VW - 16) : 'tap a node', VW / 2, yb, INK.text, { center: true });
  else {
    const keys = open ? `esc close   ${T && !T.term && P.things.length > 1 ? '[ ] the next sheet   ' : ''}/ type` : deep && P ? (P.ring ? '← → walk   enter open   esc out   / type' : '↑ ↓ choose   ← → walk   enter read   t thread   esc out   / type') : '← → point   enter go in   / type   ? keys';
    const w = text(p, 'spriggan:', 12, yb, INK.dim); text(p, fit(here, 'hud', 13, VW - 44 - w - width(keys, 'hud', 13)), 12 + w, yb, C.hi); // the path gives way to the keys
    text(p, keys, VW - 12, yb, C.mid, { right: true });
  }
  p.paint(S.over, S.s);
}

// ---------------------------------------------------------------- pointing, driving in, walking, reading
const still = matchMedia('(prefers-reduced-motion: reduce)');
const walking = () => root.classList.contains('walking');
function place() {
  if (!S.close) return;
  S.near.style.transform = `translate3d(${-Math.round(S.cam * S.s)}px,0,0)`;
  S.far.style.transform = `translate3d(${-Math.round(S.cam * DRIFT * S.s)}px,0,0)`;
}
function step() {
  const to = camOf(at), d = to - S.cam;
  if (Math.abs(d) < 0.6 || still.matches) { S.cam = to; moving = false; place(); show(); return; }
  S.cam += d * 0.15; place(); paint();
  requestAnimationFrame(step);
}
function settle() { // the keyboard's focus follows: the reader, the thing, the place, or nothing
  const P = nodes[at], T = reading(), to = open ? (T && T.term && $('cmd')) || page : deep && P ? P.things[P.sel].a : P ? P.a : null;
  if (to) to.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
let heads = [], head = -1; // the headings of what is being read, and the one you are under
function sofar() { // the rail down the frame's side: how far down you are
  const most = page.scrollHeight - page.clientHeight, t = most > 4 ? page.scrollTop / most : 0;
  $('rail').style.setProperty('--at', t); $('sofar').textContent = most > 4 ? `${Math.round(t * 100)}%` : '';
  head = -1; heads.forEach((h, i) => { if (h.offsetTop <= page.scrollTop + 60) head = i; });
}
page.addEventListener('scroll', () => { const was = head; sofar(); if (head !== was && open && !moving && !zooming) paint(); }, { passive: true });
function show() { // the reader, as the state has it; then the dots
  if (moving || zooming) { reader.hidden = true; return paint(); }
  const P = nodes[at], C = lightOf(P), T = reading();
  if (open && T && !T.term && !T.words && !T.lost) { reader.hidden = true; bring(T).then(() => { if (reading() === T) show(); }); return paint(); }
  if (open) {
    const s = S.s, key = keyOf(P, T), fresh = reader.dataset.shows !== key;
    for (const k of ['hi', 'mid', 'lo']) reader.style.setProperty('--' + k, C[k]);
    if (fresh) {
      page.replaceChildren(T ? (T.term ? $('tty').content.cloneNode(true) : (T.words || lost(T)).cloneNode(true)) : $('help').content.cloneNode(true));
      if (T && !T.term) { page.firstElementChild.removeAttribute('id'); count(T.path); }
      $('where').textContent = T ? `spriggan:~/${P.id} $ ${T.term ? 'sh' : 'cat ' + T.file}` : 'spriggan:~ $ help';
      reader.dataset.shows = key; reader.hidden = true; void reader.offsetWidth; // so the frame grows again for the next one
    }
    reader.hidden = false;
    if (S.fits.key !== key) { // how tall the words are, at the width they will have; the shell is left its whole height, since it grows
      S.fits.key = ''; Object.assign(reader.style, { width: `${frame().w * s}px`, height: '0px' });
      S.fits = { key, h: T && T.term ? 0 : Math.max(60, Math.ceil((page.scrollHeight + reader.querySelector('.bar').offsetHeight + 2) / s)) };
    }
    const f = frame(), top = Math.max(0, yOf(f.y));
    Object.assign(reader.style, { left: `${f.x * s}px`, top: `${top}px`, width: `${f.w * s}px`, height: `${yOf(f.y + f.h) - top}px` });
    if (fresh) {
      // the frame is the front of a stack: the place's other things are the sheets behind it
      $('stack').replaceChildren(...[...Array(f.n)].map((_, k) => {
        const U = P.things[(T.j + k + 1) % P.things.length], b = document.createElement('button');
        b.type = 'button'; b.className = 'sheet'; b.style.setProperty('--n', k + 1); b.textContent = U.file; b.addEventListener('click', () => move(P, U)); return b;
      }));
      reader.style.transformOrigin = `0 ${T && !S.narrow ? Math.round(yOf(T.n[1]) - top) : 0}px`; // it grows out of the mark
      page.scrollTop = 0; if (T && T.term) tty();
      for (const img of page.querySelectorAll('img.cover')) { if (img.complete) dotted(img, C); else img.addEventListener('load', () => dotted(img, C), { once: true }); }
      const tall = page.scrollHeight; heads = T && !T.term ? [...page.querySelectorAll('h2')] : []; // a tick on the rail for each heading
      $('rail').replaceChildren(...heads.map((h) => { const i = document.createElement('i'); i.style.top = `${(h.offsetTop / tall) * 100}%`; return i; }));
      sofar();
    }
  } else {
    reader.hidden = true; delete reader.dataset.shows; counted = '';
    if (deep && P && !P.ring) bring(P.things[P.sel]); // the one you stand at is brought ahead, so it opens at once
  }
  if (!prompt.contains(document.activeElement)) settle();
  paint();
}
let zoomT = 0;
function go() { // the state has changed: light the node, then drive, walk, or show it where it stands
  if (!S) return;
  wake();
  const lvl = deep ? 1 : 0, P = nodes[Math.max(0, at)];
  if (lvl && !S.close) plantClose();
  if (lvl) watched(lvl !== S.lvl);
  for (const Q of nodes) { Q.wlit.classList.toggle('on', Q.i === at); if (Q.lit) Q.lit.classList.toggle('on', Q.i === at); }
  if (lvl !== S.lvl) { // driving in, or back out: both views turn about the node
    S.lvl = lvl; if (lvl) { S.cam = camOf(at); place(); }
    S.whole.style.transformOrigin = `${P.w.n[0] * S.s}px ${P.w.n[1] * S.s}px`;
    if (S.close) S.close.style.transformOrigin = `${(P.x - Math.round(S.cam)) * S.s}px ${Math.round(lerp(P.gy, P.top, 0.58)) * S.s}px`;
    wood.dataset.deep = lvl; zooming = true; reader.hidden = true; paint();
    clearTimeout(zoomT); zoomT = setTimeout(() => { zooming = false; show(); }, still.matches ? 0 : 440);
    return;
  }
  if (lvl && Math.abs(camOf(at) - S.cam) > 0.6) { if (!moving) { moving = true; reader.hidden = true; requestAnimationFrame(step); } }
  else if (!moving && !zooming) show();
}
// The address says where you are: / is the grove from far off, a place's is up close at its tree, and a thing's
// is that thing open. Enter leaves a mark in the history, so Back is one step out, the same as Esc.
function whereIs(pathname) {
  const path = slashed(decodeURIComponent(pathname));
  if (path === '/help/') return { help: true };
  for (const P of nodes) { if (P.path === path) return { P }; const T = P.things.find((t) => t.path === path); if (T) return { P, T }; }
  return path === '/' ? {} : null;
}
function route() {
  const { help, P, T } = whereIs(location.pathname) || {}; // an address nothing lives at is the grove from far off
  if (help) open = 'help';
  else {
    open = T || null; deep = P ? 1 : 0;
    if (P) at = P.i;
    if (T) P.sel = T.j;
  }
  document.title = help ? `Keys | ${NAME}` : T ? `${T.title === NAME ? T.file : T.title} | ${NAME}` : P ? `${P.name} | ${NAME}` : HOME;
  go();
}
const address = (P, T) => (T ? T.path : P ? P.path : '/');
const move = (P, T) => { history.replaceState(history.state, '', address(P, T)); route(); }; // no mark left in the history
const push = (path) => { history.pushState({ up: true }, '', path); route(); };
function mark(i) { at = clamp(i, -1, nodes.length - 1); go(); } // far off: point at a node without going in
function stand(i, j) { // up close: walk to another node, or choose a thing on this one
  const P = nodes[clamp(i, 0, nodes.length - 1)], T = reading();
  if (j !== undefined) P.sel = clamp(j, 0, P.things.length - 1);
  move(P, T && T.P === P ? P.things[P.sel] : null);
}
const into = (P) => (deep || open ? move(P) : push(address(P)));
const read = (T) => { if (T !== 'help') T.lost = false; push(T === 'help' ? '/help/' : address(T.P, T)); };
function close() { // one step out: from reading to the tree, from the tree to the whole grove
  if (history.state && history.state.up) return history.back();
  const T = reading(); move(T ? T.P : null);
}
const walkBy = (d) => (deep ? stand(at + d) : mark(at < 0 ? (d > 0 ? 0 : nodes.length - 1) : clamp(at + d, 0, nodes.length - 1)));
addEventListener('popstate', route);
addEventListener('click', (e) => { // a link to somewhere in the grove is a step there, not a new page
  const a = walking() && plain(e) && !e.defaultPrevented && e.target.closest && e.target.closest('a[href]');
  if (!a || a.origin !== location.origin || a.target || 'whole' in a.dataset || !whereIs(a.pathname)) return;
  e.preventDefault(); push(slashed(a.pathname));
});
$('shut').addEventListener('click', close);

// Pointing is also moving the keyboard's focus along the real list: Tab goes through every place and thing in order.
const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button);
for (const P of places) {
  P.a.addEventListener('focus', () => { if (!walking() || open || (!deep && at === P.i)) return; at = P.i; if (deep) move(null); else go(); });
  P.a.addEventListener('click', (e) => { if (!walking() || !plain(e)) return; e.preventDefault(); into(P); });
  for (const T of P.things) {
    T.a.addEventListener('focus', () => { if (walking() && !open && !(deep && at === P.i && P.sel === T.j)) stand(P.i, T.j); });
    T.a.addEventListener('click', (e) => { if (!walking() || !plain(e)) return; e.preventDefault(); read(T); });
  }
}

function enter(on) {
  root.classList.toggle('walking', on);
  if (!on) { reader.hidden = true; prompt.hidden = true; return; }
  if (!S) {
    lay(); plantWhole(); S.lvl = deep ? 1 : 0; wood.dataset.deep = S.lvl;
    if (deep) plantClose(); else setTimeout(() => { if (S && !S.close && walking()) { plantClose(); go(); } }, 60); // the row up close is planted once the grove is on the glass
  }
  if (S.close) { S.cam = camOf(at); place(); }
  go(); scrollTo(0, 0);
}

// ---------------------------------------------------------------- typing: the line at the foot, and the terminal in the ring
// A name, or part of one, or cd / ls / open / cat / help in front of it. The wood answers by moving.
function near(name, q) {
  if (!q) return 0;
  if (name === q) return 4; if (name.startsWith(q)) return 3; if (name.includes(q)) return 2;
  let k = 0; for (const ch of name) if (ch === q[k]) k++;
  return k === q.length ? 1 : 0;
}
function meant(str) {
  const [first, ...rest] = str.trim().toLowerCase().split(/\s+/), CMD = ['cd', 'ls', 'open', 'cat', 'read', 'help'];
  const cmd = CMD.includes(first) ? first : null, q = (cmd ? rest : [first, ...rest]).join('-').replace(/^~?\//, '').replace(/\/$/, '').replace(/\.md$/, '');
  if (['grep', 'tags', 'moon'].includes(first)) return { term: str.trim(), says: 'the terminal answers that' };
  if (first === 'dither') return { out: '/dither/', says: '/dither/, a page outside the grove' };
  if (cmd === 'help' || first === '?') return { help: true, says: 'the keys' };
  if (!q || q === '..' || q === '~') return !cmd ? null : cmd === 'cd' || !deep ? { home: true, says: '~' } : { P: nodes[at], says: `~/${nodes[at].id}` };
  let best = null;
  const offer = (m, P, T) => { if (m > (best ? best.m : 0)) best = { m, P, T, says: `~/${P.id}${T ? '/' + T.file : ''}` }; };
  if (!['open', 'cat', 'read'].includes(cmd)) for (const P of nodes) offer(near(P.id, q) + 0.5, P);
  if (!['cd', 'ls'].includes(cmd)) for (const T of written) offer(Math.max(near(T.id, q), near(T.title.toLowerCase().replace(/\s+/g, '-'), q) - 0.1) + (T.P.i === at ? 0.2 : 0), T.P, T);
  return best && best.m >= 1 ? best : { none: true, says: 'nothing by that name' };
}
function act(m) { // go where the words meant
  if (m.out) return location.assign(m.out);
  if (m.term) { pending = m.term; return read(RING.things[0]); }
  if (m.help) return read('help');
  if (m.home) return move(null);
  if (m.T) return read(m.T);
  into(m.P);
}
function ask(on) {
  prompt.hidden = !on; line.value = ''; guess.textContent = on ? 'cd, open, grep, help, or part of a name' : '';
  if (on) line.focus(); else settle();
}
line.addEventListener('input', () => { const m = meant(line.value); guess.textContent = m ? '→ ' + m.says : ''; });
line.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); return ask(false); }
  if (e.key === 'Tab') { e.preventDefault(); const m = meant(line.value); if (m && m.P) line.value = m.T ? `open ${m.T.id}` : `cd ${m.P.id}`; }
});
prompt.addEventListener('submit', (e) => {
  e.preventDefault();
  const m = meant(line.value); if (!m || m.none) return;
  ask(false); act(m);
});

// What the terminal answers on its own: lines of words and links. Anything else is a place to go.
const link = (P, T, label) => { const a = document.createElement('a'); a.href = address(P, T); a.textContent = label || `~/${P.id}${T ? '/' + T.file : ''}`; return a; };
let SOURCE = null; // every thing's source, by address (build.mjs writes it): brought the first time something is searched
const source = () => (SOURCE = SOURCE || fetch('/grep.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch(() => { SOURCE = null; return null; }));
async function say(str) {
  const [cmd, ...rest] = str.trim().split(/\s+/), q = rest.join(' ').toLowerCase();
  if (cmd === 'help') return ['grep <word>    every line written here that has it', 'ls [place]     what is here', 'tags [tag]     what shares a tag', 'cd <place>     go there', 'open <name>    read it', 'moon           tonight', 'dither         a picture of yours into dots', 'clear'];
  if (cmd === 'moon') { const { turn, lit } = moonAt(); return [`${PHASE[Math.round(turn * 8) % 8]}, ${Math.round(lit * 100)}% lit`]; }
  if (cmd === 'ls') {
    const P = nodes.find((p) => p.id === q.replace(/^~?\//, '').replace(/\/$/, ''));
    return P ? P.things.map((T) => [link(P, T, T.file), T.note ? `   ${T.note}` : '']) : q ? ['no such place'] : nodes.map((Q) => [link(Q, null, Q.id + '/'), `   ${Q.things.length}`]);
  }
  if (cmd === 'tags') {
    if (q) { const got = written.filter((T) => T.tags.includes(q)); return got.length ? got.map((T) => [link(T.P, T)]) : ['nothing carries that tag']; }
    const n = new Map(); for (const T of written) for (const t of T.tags) n.set(t, (n.get(t) || 0) + 1);
    return [[...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([t, k]) => `${t} ${k}`).join(' · ')];
  }
  if (cmd === 'grep') {
    if (!q) return ['grep what?'];
    const src = await source(), out = []; let lines = 0, k = 0;
    if (!src) return ['what is written here could not be brought to search'];
    for (const T of written) {
      const hits = (src[T.path] || '').split('\n').map((l) => l.trim()).filter((l) => l.toLowerCase().includes(q));
      if (!hits.length) continue;
      k++; lines += hits.length; out.push([link(T.P, T), `   ${hits.length}`]);
      for (const h of hits.slice(0, 2)) { const a = Math.max(0, h.toLowerCase().indexOf(q) - 20); out.push(`    ${a ? '…' : ''}${h.slice(a, a + 60)}${h.length > a + 60 ? '…' : ''}`); }
    }
    return [...out, `${lines} ${lines === 1 ? 'line' : 'lines'} in ${k} of ${written.length}`];
  }
  return null;
}
const LOG = []; // what has been said in the terminal, kept while the page is
function tty() {
  const out = $('out'), cmd = $('cmd');
  const put = (parts, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; d.append(...[].concat(parts)); LOG.push(d); out.append(d); };
  out.append(...LOG);
  if (!LOG.length) put('A terminal in the wood. It can search what is written here: help says how.', 'dim');
  const run = async (str) => {
    if (str === 'clear') { LOG.length = 0; return out.replaceChildren(); }
    put(`spriggan:~ $ ${str}`, 'said');
    const lines = await say(str);
    if (lines) for (const l of lines) put(l);
    else { const m = meant(str); if (m && !m.none) return act(m); put(m ? m.says : '', 'dim'); }
    page.scrollTop = page.scrollHeight;
  };
  $('sh').addEventListener('submit', (e) => { e.preventDefault(); const v = cmd.value.trim(); cmd.value = ''; if (v) run(v); });
  cmd.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  if (pending) { const v = pending; pending = ''; run(v); }
}

// ---------------------------------------------------------------- keys, pointer, wheel
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const P = nodes[at], T = reading();
  if (e.key === 'i' && !open) { const on = !walking(); enter(on); (P && P.a ? (deep ? P.things[P.sel].a : P.a) : places[0].a).focus(); e.preventDefault(); return; }
  if (!walking()) { if (e.key === 'Escape') enter(true); return; }
  if (e.key === '/' || e.key === ':') { ask(true); e.preventDefault(); return; }
  if (open) {
    const d = { ']': 1, n: 1, '[': -1, p: -1 }[e.key], n = T ? P.things.length : 0;
    if (e.key === 'Escape' || e.key === 'q') close();
    else if (d && n > 1) move(P, P.things[(T.j + d + n) % n]);
    else if (e.key === 'j' || e.key === 'k') page.scrollBy({ top: e.key === 'j' ? 80 : -80 });
    else return;
    e.preventDefault(); return;
  }
  const side = { ArrowRight: 1, l: 1, d: 1, ArrowLeft: -1, h: -1, a: -1 }[e.key], up = { ArrowDown: 1, j: 1, s: 1, ArrowUp: -1, k: -1, w: -1 }[e.key];
  if (/^[1-9]$/.test(e.key) && nodes[e.key - 1]) into(nodes[e.key - 1]);
  else if (e.key === '?') read('help');
  else if (e.key === 'Home' || e.key === 'End') (deep ? stand : mark)(e.key === 'Home' ? 0 : nodes.length - 1);
  else if (side) walkBy(side);
  else if (up) { if (deep) stand(at, P.sel + up); else walkBy(up); }
  else if (e.key === 't' && deep) { const k = P.things[P.sel].kin[0]; if (k) stand(k.U.P.i, k.U.j); }
  else if (e.key === 'Escape' || e.key === 'q') { if (deep) close(); else mark(-1); }
  else if (e.key === 'Enter' && P && document.activeElement !== (deep ? P.things[P.sel].a : P.a)) { if (deep) read(P.things[P.sel]); else into(P); }
  else if (e.key === 'Enter' && P && !P.a) { if (deep) read(P.things[P.sel]); else into(P); }
  else return;
  e.preventDefault();
});
// A pointer: whatever was drawn as a way somewhere is one (S.hits, the last drawn on top); a mouse resting on a node points at it.
function under(e) {
  const x = e.clientX / S.s, y = (e.clientY - (innerHeight - S.H * S.s)) / S.s;
  for (let k = S.hits.length - 1; k >= 0; k--) { const b = S.hits[k]; if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return { x, hit: b }; }
  return { x, hit: null };
}
let down = null;
wood.addEventListener('pointermove', (e) => {
  if (!S || moving || zooming) return;
  const { hit } = under(e); wood.style.cursor = hit ? 'pointer' : '';
  if (hit && hit.over && e.pointerType === 'mouse') hit.over();
});
wood.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; e.preventDefault(); }); // a tap in the wood leaves the keyboard's focus where the state put it
wood.addEventListener('pointerup', (e) => {
  if (!down || !S || moving || zooming) return;
  const dx = e.clientX - down[0], { x, hit } = under(e); down = null;
  if (Math.abs(dx) > 40) return walkBy(dx < 0 ? 1 : -1);
  if (hit && hit.tap) return hit.tap();
  if (open) return close();
  if (!deep) return;
  const d = x > S.VW * 0.62 ? 1 : x < S.VW * 0.38 ? -1 : 0;
  if (d) walkBy(d);
});
let wheeled = 0;
wood.addEventListener('wheel', (e) => {
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = performance.now();
  if (open || Math.abs(d) < 12 || now - wheeled < 320) return;
  wheeled = now; walkBy(d > 0 ? 1 : -1);
}, { passive: true });
let again = 0;
addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { S = null; if (walking()) enter(true); }, 180); });

route();
enter(true);
})();
