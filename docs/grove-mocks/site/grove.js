// Spriggan as a grove: a mock, second pass. Rutile, 2 December 2026.
// The page's own list is the truth, and it is a small file system: ~ holds the places, a place holds things.
// The wood is planted on its own (STAND, below) and is not counted from what is written: a place is one of
// its trees. The wood is quiet until you choose; the tree you choose lights. One pane says where you are:
// at ~ it lists the places, in a place it lists what that tree holds. The map at the foot is the whole row.
// Planes: the sky and moon stand still, the far row drifts, the ground and its trees slide.
'use strict';
(async () => {
const { INK, Plate, fbm, rng, clamp, rgba } = window.GROVE_MADE;
const { GLOW, CORD } = window.GROVE_MADE2;
const { skeleton, draw, backdrop, DRESS, MOOD, BRIGHT, ROSE } = window.GROVE_MADE4;
const { text, setting, LIGHT, FONTS } = window.GROVE_MADE5;
const lerp = (a, b, t) => a + (b - a) * t;
const $ = (id) => document.getElementById(id);

const root = document.documentElement, wood = $('wood'), reader = $('reader'), page = $('page'), prompt = $('prompt'), line = $('line'), guess = $('guess');
const places = [...document.querySelectorAll('#places section')].map((sec) => {
  const a = sec.querySelector('h2 a');
  const P = { sec, a, id: sec.id, name: a.textContent.trim(), tree: +sec.dataset.tree, light: sec.dataset.light, touch: sec.dataset.touch, sel: 0 };
  P.things = [...sec.querySelectorAll('li')].map((li, j) => {
    const link = li.querySelector('a');
    return { j, P, a: link, file: li.dataset.file, id: li.dataset.file.replace(/\.md$/, ''), note: li.dataset.note, title: link.textContent.trim(),
      opening: li.querySelector('p').textContent.trim(), words: li.querySelector('template') };
  });
  return P;
}).filter((P) => P.things.length);
places.forEach((P, i) => { P.i = i; });
if (!places.length || !wood) return;
const SAYS = (document.querySelector('.mast p') || {}).textContent || '';
await Promise.all([...FONTS, '500 20px Fraunces'].map((f) => document.fonts.load(f)));

// ---------------------------------------------------------------- the planting
// Thirteen trees along the row you walk; the planting is its own table and is not counted from what is written.
// Each stands quiet: cool bark, and in some a few leaves gone pink or gold. A place is one of them, by number
// (set in build.mjs), and only the place you have chosen is lit, in its own light. The alder is another kind
// of tree for another kind of place.
const B = DRESS.birch;
const touched = (ink, stray) => ({ L: B.low.L, leaves: { share: 0.34, inks: [INK.lift, CORD, CORD], glint: ink, glintAt: 0.8, stray }, catkins: { share: 0.22, len: 0.012, ink } });
const HUSH = { low: B.low, rose: touched(INK.pink, ROSE), gold: touched(INK.gold, INK.bgold), alder: { ...DRESS.alder.lit, L: B.low.L } };
const GAP = 172;
const STAND = [
  ['young', 'low', 170], ['clump', 'low', 322], ['sapling', 'rose', 104], ['birch', 'gold', 236], ['birch', 'low', 310], ['young', 'rose', 188], ['bent', 'low', 300],
  ['birch', 'low', 250], ['sapling', 'gold', 96], ['alder', 'alder', 318], ['young', 'low', 176], ['birch', 'low', 304], ['birch', 'rose', 242],
];
const QUIET = { phos: 'low', rose: 'rose', amber: 'gold' }, LOOK = { phos: 'lit', rose: 'rose', amber: 'amber' };
const BAR = 16, MAP = 40; // the line along the foot, and the map over it, in dots

// ---------------------------------------------------------------- small shapes, as in the interface study
const hl = (p, x0, x1, y, col, a = 1) => { for (let x = Math.round(x0); x <= x1; x++) p.dot(x, y, col, a); };
const fillr = (p, r, col, a = 1) => p.layer(() => [col, a], r.x, r.y, r.x + r.w, r.y + r.h);
function tri(p, cx, cy, h, col) { for (let j = 0; j < h; j++) hl(p, cx - (h - 1 - j), cx + (h - 1 - j), cy + j, col); }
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

// The moon as it is tonight. lit is how much of the face shows; the shadow comes over from the side the light is leaving.
function moonNow(p, mx, my, R, when = new Date()) {
  const turn = (((when - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1; // 0 new, 0.5 full
  const lit = (1 - Math.cos(turn * 2 * Math.PI)) / 2, side = turn < 0.5 ? -1 : 1, HR = R * 3.2;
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
// where you are: the place chosen (-1 for none), whether you have gone into it, and the thing being read (or 'help')
let at = -1, deep = 0, open = null, moving = false;

function plant() {
  const t0 = performance.now();
  const s = innerWidth >= 900 ? 2 : 1, VW = Math.ceil(innerWidth / s), H = Math.max(300, Math.ceil(innerHeight / s));
  const narrow = VW < 520, g3 = H - BAR - MAP - 12, g2 = g3 - 40, g1 = g2 - 40;
  const lead = Math.round(VW * (narrow ? 0.5 : 0.26));
  const WW = VW + GAP * (STAND.length - 1), FW = VW + Math.ceil((WW - VW) * DRIFT);
  const r = rng(53 * 4 + 1), R = (a, b) => a + (b - a) * r();
  const tall = clamp((g2 - 40) / 330, 0.6, 1.3); // trees keep their place in a short window, and grow into a tall one
  const made = (plate, soft) => { // a plate as a canvas of the right size, with the soft light if asked
    const c = document.createElement('canvas'); plate.paint(c, s); if (soft) glow(c, 3 * s, soft);
    c.style.width = `${plate.w * s}px`; c.style.height = `${plate.h * s}px`; return c;
  };

  // the sky stands still
  const sky = new Plate(VW, H);
  backdrop(sky, VW, H, g1, MOOD.night, 4);
  moonNow(sky, Math.round(VW * 0.78), Math.round(H * 0.17), narrow ? 18 : 28);

  // the far row
  const far = new Plate(FW, H), nf = Math.round(FW / 69);
  for (let i = 0; i < nf; i++) {
    const x = ((i + R(0.15, 0.85)) / nf) * FW, K = Math.round(R(120, 175) * tall), gy = g1 + Math.round(R(0, 5));
    draw(far, skeleton(i % 5 === 3 ? 'clump' : 'birch', 400 + i), { x, gy, K, ...(i % 6 === 2 ? B.farRose : i % 6 === 5 ? B.farAmber : B.far) });
  }
  far.layer((x, y) => [INK.phos, 0.16 * clamp(1 - Math.abs(y - (g1 - 24)) / 46) * fbm(x / 70 + 2, y / 9) * 2], 0, g1 - 70, FW, g1 + 6);

  // the ground, and what stands on it
  const near = new Plate(WW, H);
  near.layer(() => [INK.soil, 1], 0, g1 + 6, WW, H);
  near.layer((x, y) => [INK.ground, clamp((y - g1) / (H - g1)) * 0.7 * fbm(x / 30, y / 4) * 2], 0, g1 + 6, WW, H);
  const xs = STAND.map((_, i) => lead + i * GAP + (i % 3 - 1) * 14);
  // a row between the far one and yours: thin and cool, and now and then a pink or a gold one
  for (let x = R(20, 70), i = 0; x < WW; x += R(64, 112), i++) {
    const look = i % 7 === 3 ? B.farRose : i % 7 === 5 ? B.farAmber : i % 4 === 1 ? B.low : B.far;
    draw(near, skeleton(i % 5 === 2 ? 'clump' : i % 3 ? 'young' : 'birch', 600 + i), { x: Math.round(x), gy: Math.round(lerp(g1 + 8, g2 - 4, r())), K: Math.round(R(150, 215) * tall), ...look });
  }
  // a few dark alders, so there is something for the light to stand against
  for (let x = R(80, 200), i = 0; x < WW; x += R(260, 420), i++) {
    if (xs.some((sx) => Math.abs(sx - x) < 46)) continue;
    draw(near, skeleton('alder', 800 + i), { x: Math.round(x), gy: g2 + Math.round(R(-4, 6)), K: Math.round(R(215, 280) * tall), ...DRESS.alder.unlit, catkins: { share: 0.14, len: 0.016, ink: INK.gold } });
  }
  near.layer((x, y) => [INK.phos, 0.1 * clamp(1 - Math.abs(y - (g2 - 12)) / 30) * fbm(x / 50 + 9, y / 6) * 2], 0, g2 - 44, WW, g2 + 20);
  const lit = [], signs = [];
  STAND.forEach(([kind, hush, K0], i) => {
    const P = places.find((p) => p.tree === i), sk = skeleton(kind, 31 + i * 7);
    const K = Math.round(K0 * tall), gy = g2 + 12 + (i % 2) * 7, x = xs[i];
    draw(near, sk, { x, gy, K, ...HUSH[kind === 'alder' ? 'alder' : P ? QUIET[P.light] : hush] });
    if (!P) return;
    let tip = null; // where its pane springs from: a twig end on the right, about two thirds of the way up
    for (const t of sk.tips) if (t.y > 0.5 * sk.top && t.y < 0.72 * sk.top && t.x * K <= 78 && (!tip || t.x > tip.x)) tip = t;
    tip ||= { x: 0, y: sk.top * 0.6 };
    Object.assign(P, { x, gy, thing: [Math.round(x + tip.x * K), Math.round(gy - tip.y * K)], top: Math.round(gy - sk.top * K) });
    // the same tree alight, on a plate of its own that is shown when the place is chosen
    const pad = 16, ox = Math.floor(x + sk.left * K) - pad, oy = P.top - pad, sp = new Plate(Math.ceil((sk.right - sk.left) * K) + pad * 2, gy - oy + 6);
    draw(sp, sk, { x: x - ox, gy: gy - oy, K, ...(kind === 'alder' ? DRESS.alder.lit : B[P.touch || LOOK[P.light]]), haloR: 0.08 });
    const c = made(sp, 0.8); c.className = 'lit'; c.classList.toggle('on', P.i === at);
    Object.assign(c.style, { left: `${ox * s}px`, top: `${oy * s}px` }); P.lit = c; lit.push(c);
    // and its name, over the crown
    const w = Math.ceil(width(P.name, 'hud', 13)) + 10, sg = new Plate(w, 15);
    sg.layer(() => [INK.black, 0.7], 0, 0, w, 15); text(sg, P.name, 5, 11, LIGHT[P.light].hi);
    const n = made(sg, 0); Object.assign(n.style, { left: `${Math.round(x - w / 2) * s}px`, top: `${(Math.max(13, P.top - 9) - 11) * s}px` }); signs.push(n);
  });
  // whips in front, away from the trees that are places
  for (let x = R(60, 140), i = 0; x < WW; x += R(120, 210), i++) {
    if (xs.some((sx) => Math.abs(sx - x) < 34)) continue;
    draw(near, skeleton('sapling', 900 + i), { x: Math.round(x), gy: Math.round(lerp(g2 + 16, g3 + 4, r())), K: Math.round(R(44, 104)), ...[HUSH.low, HUSH.rose, HUSH.low, HUSH.gold][i % 4] });
  }
  for (let i = 0; i < WW * 1.2; i++) { const x = r() * WW, h = 1 + r() * 5; near.line(x, g3 + 12 * r(), x + (r() - 0.5) * 3, g3 + 12 * r() - h, r() < 0.2 ? INK.phos : CORD, 0.9); }
  for (let i = 0; i < WW / 17; i++) near.dot(r() * WW, g1 - 30 + r() * (g3 - g1 + 30), r() < 0.5 ? GLOW : r() < 0.6 ? INK.gold : INK.pink, 0.9);

  // the map: the same row, small, with every tree in it and the places in their lights
  const map = new Plate(VW, H), my = H - BAR - MAP, m0 = narrow ? 24 : 40, mx = (x) => Math.round(m0 + ((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * (VW - m0 * 2));
  map.layer(() => [INK.black, 0.88], 0, my, VW, H);
  hl(map, 0, VW - 1, my, CORD, 0.5);
  hl(map, 0, VW - 1, my + 27, CORD, 0.35);
  STAND.forEach(([kind, , K0], i) => {
    const P = places.find((p) => p.tree === i);
    draw(map, skeleton(kind, 31 + i * 7), { x: mx(xs[i]), gy: my + 26, K: Math.max(7, Math.round(K0 * 0.066)), ...(kind === 'alder' ? DRESS.alder.lit : P ? B[LOOK[P.light]] : B.far), halo: null, stout: 1.6 });
    if (P) P.mx = mx(xs[i]);
  });
  let edge = 3; // their names under them, nudged apart where two would touch; a name is also where a pointer finds the place
  for (const P of places) { P.label = narrow ? P.name : `${P.i + 1} ${P.name}`; P.lw = Math.ceil(width(P.label, 'hud', 13)); P.lx = Math.max(edge, P.mx - Math.round(P.lw / 2)); edge = P.lx + P.lw + 8; }
  edge = VW - 3;
  for (const P of [...places].reverse()) { P.lx = Math.min(P.lx, edge - P.lw); edge = P.lx - 8; P.tab = { x: P.lx - 4, y: my, w: P.lw + 8, h: MAP }; }

  wood.replaceChildren();
  const box = document.createElement('div'); box.dataset.plane = 'near';
  Object.assign(box.style, { width: `${WW * s}px`, height: `${H * s}px` });
  const ground = made(near, 0.5); Object.assign(ground.style, { left: 0, top: 0 }); box.append(ground, ...lit, ...signs);
  const over = document.createElement('canvas'); Object.assign(over.style, { width: `${VW * s}px`, height: `${H * s}px` });
  S = { s, VW, H, WW, narrow, lead, sky: made(sky, 0.8), far: made(far, 0), near: box, map: made(map, 0), over, plate: new Plate(VW, H), cam: 0, pane: null, rows: [], mx };
  wood.append(S.sky, S.far, S.near, S.map, S.over);
  root.style.setProperty('--s', s);
  root.dataset.planted = Math.round(performance.now() - t0);
}

// ---------------------------------------------------------------- what is shown where you stand
const camOf = (i) => clamp(places[Math.max(0, i)].x - S.lead, 0, S.WW - S.VW); // with nothing chosen you stand by the first place
const yOf = (dotY) => innerHeight - (S.H - dotY) * S.s; // a row of dots, as a height in the window
const lightOf = (P) => LIGHT[P ? P.light : 'phos'];

function frame() { // where the reader stands: beside the tree, or the whole window when there is no room
  const { s, VW, H, narrow, lead } = S, P = places[at];
  if (narrow) return { x: 0, y: 0, w: VW, h: H - BAR };
  const x = (P ? P.thing[0] - Math.round(camOf(at)) : lead) + 64, y = 14;
  return { x, y, w: Math.min(VW - 12 - x, Math.round(900 / s)), h: H - BAR - MAP - 8 - y };
}
function wedge(p, tx, ty, r, C) { // a sheet of light thrown from the tree to what it shows
  const lay = (col, a) => p.layer((x, y) => { const t = (x - tx) / (r.x - tx); return t > 0 && t < 1 && y >= lerp(ty, r.y, t) && y <= lerp(ty, r.y + r.h, t) ? [col, a * (1 - t * 0.5)] : null; }, tx, Math.min(ty, r.y), r.x, Math.max(ty, r.y + r.h));
  lay(INK.deep, 0.62); lay(C.mid, 0.22);
  p.line(tx, ty, r.x, r.y, C.mid, 0.8); p.line(tx, ty, r.x, r.y + r.h - 1, C.mid, 0.8);
}
// What the pane says. At ~ it lists the places; in a place it lists what the tree holds.
function sheet(P, inner) {
  if (!deep) {
    const more = P ? P.things.slice(0, 3).map((t, k) => (k === 2 && P.things.length > 3 ? `and ${P.things.length - 2} more` : fit(t.title, 'hud', 13, inner))) : wrap(SAYS, 'hud', 13, inner, 3);
    return { name: 'spriggan', count: `${places.length} places`, path: '~', title: [], lines: [...more, '', ''].slice(0, 3),
      rows: places.map((Q) => ({ label: Q.id + '/', note: String(Q.things.length), on: Q === P, P: Q })),
      key: S.narrow ? ['tap', P ? ' to go in' : ' a place'] : P ? ['enter', ' go in'] : ['↑ ↓', ' choose a place'], tally: P ? `${P.i + 1} of ${places.length}` : '' };
  }
  const T = P.things[P.sel], n = P.things.length;
  return { name: P.name, count: `${n} ${n === 1 ? 'thing' : 'things'}`, path: `~/${P.id}`, title: wrap(T.title, 'serif', 20, inner, 2), lines: wrap(T.opening, 'hud', 13, inner, S.narrow ? 2 : 3),
    rows: P.things.map((t) => ({ label: t.file, note: t.note, on: t === T, t })), key: ['enter', ' read'], tally: n > 1 ? `${P.sel + 1} of ${n}` : '' };
}
function pane(p, P, from, C) {
  const { VW, H, narrow, lead } = S, w = Math.min(352, VW - 16), pad = 10, inner = w - pad * 2, sh = sheet(P, inner);
  const h = 23 + 20 + 6 + sh.rows.length * 16 + 8 + sh.title.length * 24 + (sh.title.length ? 6 : 0) + sh.lines.length * 14 + 12 + 17, low = H - BAR - MAP - 14 - h;
  const r = narrow ? { x: Math.round((VW - w) / 2), y: 10, w, h }
    : deep ? { x: Math.min(VW - w - 12, from[0] + 86), y: clamp(from[1] - 30, 16, low), w, h }
    : { x: Math.min(VW - w - 12, lead + 164), y: clamp(Math.round(H * 0.2), 16, low), w, h };
  if (from && !narrow && r.x > from[0] + 12) wedge(p, from[0], from[1], r, C);
  fillr(p, r, INK.deep); fillr(p, r, C.lo, 0.2);
  fillr(p, { x: r.x, y: r.y, w: r.w, h: 23 }, C.lo); hl(p, r.x, r.x + r.w - 1, r.y, C.hi);
  const x = r.x + pad, xr = r.x + r.w - pad; let y = r.y + 16;
  text(p, sh.name, x, y, INK.paper); text(p, sh.count, xr, y, INK.text, { right: true });
  y += 20; { const w0 = text(p, 'spriggan:', x, y, C.mid); const w1 = text(p, sh.path, x + w0, y, INK.text); text(p, ' $ ls', x + w0 + w1, y, INK.dim); }
  y += 6;
  for (const row of sh.rows) {
    Object.assign(row, { x: r.x + 4, y, w: r.w - 8, h: 16 });
    if (row.on) fillr(p, row, C.mid);
    const nw = row.note ? text(p, row.note, xr, y + 12, row.on ? INK.deep : INK.dim, { right: true }) : 0;
    text(p, fit(row.label, 'hud', 13, inner - nw - 14), x, y + 12, row.on ? INK.deep : INK.text);
    S.rows.push(row); y += 16;
  }
  y += 8; for (const ln of sh.title) { y += 24; text(p, ln, x, y - 5, INK.paper, { font: 'serif', px: 20 }); }
  if (sh.title.length) y += 6;
  for (const ln of sh.lines) { y += 14; if (ln) text(p, ln, x, y - 2, deep ? INK.text : INK.dim); }
  const fy = r.y + r.h - 17; fillr(p, { x: r.x, y: fy, w: r.w, h: 17 }, C.lo); hl(p, r.x, r.x + r.w - 1, fy, C.mid, 0.6);
  text(p, sh.key[0], x, fy + 12, C.hi); text(p, sh.key[1], x + width(sh.key[0], 'hud', 13), fy + 12, INK.text);
  if (sh.tally) text(p, sh.tally, xr, fy + 12, INK.text, { right: true });
  S.pane = r;
}
function paint() {
  const p = S.plate, { VW, H, narrow } = S, P = places[at], C = lightOf(P);
  p.c.fill(null); S.pane = null; S.rows = [];
  const from = P && !moving ? [P.thing[0] - Math.round(S.cam), P.thing[1]] : null;
  if (open) { if (from && !narrow) wedge(p, from[0], from[1], frame(), C); }
  else if (!deep) pane(p, P, from, C); // at ~ the list stays up while you walk, so choosing reads as one motion
  else if (from) pane(p, P, from, C);
  const hid = from && S.pane && from[0] > S.pane.x - 8 && from[0] < S.pane.x + S.pane.w && from[1] > S.pane.y - 16 && from[1] < S.pane.y + S.pane.h; // where the pane has had to cover the twig
  if (from && !hid) { p.disc(from[0], from[1], 4, C.mid, 0.3); p.disc(from[0], from[1], 1, C.hi); tri(p, from[0], from[1] - 14, 7, INK.paper); }
  // the map: the names of the places under their trees, and a mark for where the window is
  const my = H - BAR - MAP;
  for (const Q of places) {
    const on = Q === P, CQ = LIGHT[Q.light], nw = narrow ? 0 : text(p, `${Q.i + 1} `, Q.lx, my + 38, INK.dim);
    if (on) fillr(p, { x: Q.lx - 3, y: my + 28, w: Q.lw + 6, h: 12 }, CQ.mid);
    text(p, Q.label, Q.lx, my + 38, on ? INK.deep : nw ? INK.dim : CQ.hi);
    if (nw && !on) text(p, Q.name, Q.lx + nw, my + 38, CQ.hi);
  }
  hl(p, Math.max(0, S.mx(S.cam)), Math.min(VW - 1, S.mx(S.cam + VW)), my, C.hi); // how much of the row the window shows
  tri(p, S.mx(S.cam + S.lead), my + 2, 4, INK.paper);
  // the line along the foot: where you are, and what the keys do
  const y0 = H - BAR, yb = y0 + 12, here = `~${deep && P ? '/' + P.id : ''}${open && open !== 'help' ? '/' + open.file : ''}`;
  p.layer(() => [INK.black, 0.9], 0, y0, VW, H);
  p.layer((x) => [C.lo, clamp(Math.min(x, VW - x) / 160)], 0, y0, VW, y0 + 1);
  if (narrow) text(p, open ? fit(here, 'hud', 13, VW - 16) : deep ? 'tap to read · swipe to walk' : 'tap a place', VW / 2, yb, INK.text, { center: true });
  else {
    const w = text(p, 'spriggan:', 12, yb, INK.dim); text(p, here, 12 + w, yb, C.hi);
    const more = open && open !== 'help' && P.things.length > 1 ? '[ ] the next one   ' : '';
    const keys = open ? `esc close   ${more}/ type` : deep ? '← → walk   ↑ ↓ choose   enter read   esc back   / type' : '↑ ↓ choose   enter go in   / type   ? keys';
    text(p, keys, VW - 12, yb, C.mid, { right: true });
  }
  p.paint(S.over, S.s);
}

// ---------------------------------------------------------------- walking, choosing, reading
const still = matchMedia('(prefers-reduced-motion: reduce)');
const walking = () => root.classList.contains('walking');
function place() {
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
  const P = places[at], to = open ? page : deep && P ? P.things[P.sel].a : P ? P.a : null;
  if (to) to.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
function show() { // the reader, as the state has it; then the dots
  if (moving) { reader.hidden = true; return paint(); }
  const P = places[at], C = lightOf(P);
  if (open) {
    const f = frame(), s = S.s;
    Object.assign(reader.style, { left: `${f.x * s}px`, top: `${Math.max(0, yOf(f.y))}px`, width: `${f.w * s}px`, height: `${yOf(f.y + f.h) - Math.max(0, yOf(f.y))}px` });
    for (const k of ['hi', 'mid', 'lo']) reader.style.setProperty('--' + k, C[k]);
    const key = open === 'help' ? 'help' : `${P.id}/${open.id}`;
    const fresh = reader.dataset.shows !== key;
    if (fresh) {
      page.replaceChildren((open === 'help' ? $('help') : open.words).content.cloneNode(true));
      $('where').textContent = open === 'help' ? 'spriggan:~ $ help' : `spriggan:~/${P.id} $ cat ${open.file}`;
      reader.dataset.shows = key; reader.hidden = true; void reader.offsetWidth; // so the frame unrolls again for the next one
    }
    reader.hidden = false; if (fresh) page.scrollTop = 0;
  } else { reader.hidden = true; delete reader.dataset.shows; }
  if (!prompt.contains(document.activeElement)) settle();
  paint();
}
function go() { // the state has changed: light the tree, then walk to it or show it where it stands
  if (!S) return;
  for (const Q of places) Q.lit.classList.toggle('on', Q.i === at);
  if (Math.abs(camOf(at) - S.cam) > 0.6) { if (!moving) { moving = true; reader.hidden = true; requestAnimationFrame(step); } }
  else if (!moving) show();
}
// The address says where you are: #/ is the grove, #/place is inside a place, #/place/thing is a thing open.
// Enter leaves a mark in the history, so Back is one step out, the same as Esc.
function route() {
  const [, pid, tid] = decodeURIComponent(location.hash).split('/');
  if (pid === 'help') open = 'help';
  else {
    const P = places.find((p) => p.id === pid), T = P && tid ? P.things.find((t) => t.id === tid) : null;
    open = T || null; deep = P ? 1 : 0;
    if (P) at = P.i;
    if (T) P.sel = T.j;
  }
  go();
}
const address = (P, T) => `#/${P ? P.id + (T ? '/' + T.id : '') : ''}`;
const move = (P, T) => { history.replaceState(history.state, '', address(P, T)); route(); }; // no mark left in the history
const push = (hash) => { history.pushState({ up: true }, '', hash); route(); };
function mark(i) { at = clamp(i, -1, places.length - 1); go(); } // at ~: choose a place without going in
function stand(i, j) { // in a place: walk to another, or choose in it
  const P = places[clamp(i, 0, places.length - 1)];
  if (j !== undefined) P.sel = clamp(j, 0, P.things.length - 1);
  move(P, open && open !== 'help' && open.P === P ? P.things[P.sel] : null);
}
const into = (P) => (deep || open ? move(P) : push(address(P)));
const read = (T) => push(T === 'help' ? '#/help' : address(T.P, T));
function close() { // one step out: from reading to the place, from the place to ~
  if (history.state && history.state.up) return history.back();
  move(open && open !== 'help' ? open.P : null);
}
const walkBy = (d) => (deep ? stand(at + d) : mark(at < 0 ? (d > 0 ? 0 : places.length - 1) : clamp(at + d, 0, places.length - 1)));
addEventListener('popstate', route);
$('shut').addEventListener('click', close);

// Walking is also moving the keyboard's focus along the real list: Tab goes through every place and thing in order.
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
  if (!S) plant();
  S.cam = camOf(at); place(); show(); scrollTo(0, 0);
}

// ---------------------------------------------------------------- the line you type on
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
  if (cmd === 'help' || first === '?') return { help: true, says: 'the keys' };
  if (!q || q === '..' || q === '~') return !cmd ? null : cmd === 'cd' || !deep ? { home: true, says: '~' } : { P: places[at], says: `~/${places[at].id}` };
  let best = null;
  const offer = (m, P, T) => { if (m > (best ? best.m : 0)) best = { m, P, T, says: `~/${P.id}${T ? '/' + T.file : ''}` }; };
  if (!['open', 'cat', 'read'].includes(cmd)) for (const P of places) offer(near(P.id, q) + 0.5, P);
  if (!['cd', 'ls'].includes(cmd)) for (const P of places) for (const T of P.things) offer(Math.max(near(T.id, q), near(T.title.toLowerCase().replace(/\s+/g, '-'), q) - 0.1) + (P.i === at ? 0.2 : 0), P, T);
  return best && best.m >= 1 ? best : { none: true, says: 'nothing by that name' };
}
function ask(on) {
  prompt.hidden = !on; line.value = ''; guess.textContent = on ? 'cd, ls, open, help, or part of a name' : '';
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
  ask(false);
  if (m.help) return read('help');
  if (m.home) return move(null);
  if (m.T) return read(m.T);
  into(m.P);
});

// ---------------------------------------------------------------- keys, pointer, wheel
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const P = places[at];
  if (e.key === 'i' && !open) { const on = !walking(); enter(on); (P ? (deep ? P.things[P.sel].a : P.a) : places[0].a).focus(); e.preventDefault(); return; }
  if (!walking()) { if (e.key === 'Escape') enter(true); return; }
  if (e.key === '/' || e.key === ':') { ask(true); e.preventDefault(); return; }
  if (open) {
    const j = open === 'help' ? -1 : open.j, to = { ']': j + 1, n: j + 1, '[': j - 1, p: j - 1 }[e.key];
    if (e.key === 'Escape' || e.key === 'q') close();
    else if (to !== undefined && j >= 0 && P.things[to]) move(P, P.things[to]);
    else if (e.key === 'j' || e.key === 'k') page.scrollBy({ top: e.key === 'j' ? 80 : -80 });
    else return;
    e.preventDefault(); return;
  }
  const side = { ArrowRight: 1, l: 1, d: 1, ArrowLeft: -1, h: -1, a: -1 }[e.key], up = { ArrowDown: 1, j: 1, s: 1, ArrowUp: -1, k: -1, w: -1 }[e.key];
  if (/^[1-9]$/.test(e.key) && places[e.key - 1]) into(places[e.key - 1]);
  else if (e.key === '?') read('help');
  else if (e.key === 'Home' || e.key === 'End') (deep ? stand : mark)(e.key === 'Home' ? 0 : places.length - 1);
  else if (side) walkBy(side);
  else if (up) { if (deep) stand(at, P.sel + up); else walkBy(up); }
  else if (e.key === 'Escape' || e.key === 'q') { if (deep) close(); else mark(-1); }
  else if (e.key === 'Enter' && P && document.activeElement !== (deep ? P.things[P.sel].a : P.a)) { if (deep) read(P.things[P.sel]); else into(P); }
  else return;
  e.preventDefault();
});
// A pointer: a name on the map or a tree is gone into, a row is opened, and either side of the window is a step that way.
function under(e) {
  const x = e.clientX / S.s, y = (e.clientY - (innerHeight - S.H * S.s)) / S.s, inside = (b) => b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
  const tab = places.find((Q) => inside(Q.tab)), row = !tab && !open && S.rows.find(inside), body = !tab && !open && inside(S.pane);
  const tree = !tab && !row && !body && !open && y < S.H - BAR - MAP && places.find((Q) => Math.abs(Q.x - (x + S.cam)) < 44 && y > Q.top - 22 && y < Q.gy);
  return { x, tab, row, body, tree };
}
let down = null;
wood.addEventListener('pointermove', (e) => { if (S && !moving) { const u = under(e); wood.style.cursor = u.tab || u.row || u.tree ? 'pointer' : ''; } });
wood.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
wood.addEventListener('pointerup', (e) => {
  if (!down || !S) return;
  const dx = e.clientX - down[0], u = under(e), P = places[at]; down = null;
  if (u.tab) return into(u.tab);
  if (open) return close();
  if (Math.abs(dx) > 40) return walkBy(dx < 0 ? 1 : -1);
  if (u.row) return u.row.t ? read(u.row.t) : into(u.row.P);
  if (u.body) return deep ? read(P.things[P.sel]) : P ? into(P) : undefined;
  if (u.tree) return u.tree === P && deep ? read(P.things[P.sel]) : into(u.tree);
  const d = u.x > S.VW * 0.62 ? 1 : u.x < S.VW * 0.38 ? -1 : 0;
  if (d) walkBy(d);
});
let wheeled = 0;
wood.addEventListener('wheel', (e) => {
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = performance.now();
  if (open || Math.abs(d) < 12 || now - wheeled < 320) return;
  wheeled = now; walkBy(d > 0 ? 1 : -1);
}, { passive: true });
let again = 0;
addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { if (!walking()) { S = null; return; } plant(); S.cam = camOf(at); place(); show(); }, 180); });

route();
enter(true);
})();
