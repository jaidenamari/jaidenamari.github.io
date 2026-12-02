// Spriggan as a grove: a mock. Rutile, 2 December 2026.
// The page's own list of places and things is the truth. The wood is planted once (STAND, below) and
// does not grow with what is written: a place is one of its trees, and things are assigned to places.
// Walking is moving the keyboard's focus along the list; the wood shows the link that has focus.
// Three planes: the sky and moon stand still, the far row drifts, the ground and its trees slide.
'use strict';
(async () => {
const { INK, Plate, fbm, rng, clamp, rgba } = window.GROVE_MADE;
const { GLOW, CORD } = window.GROVE_MADE2;
const { skeleton, draw, backdrop, DRESS, MOOD, BRIGHT } = window.GROVE_MADE4;
const { text, setting, LIGHT, FONTS } = window.GROVE_MADE5;
const lerp = (a, b, t) => a + (b - a) * t;
const $ = (id) => document.getElementById(id);

const root = document.documentElement, wood = $('wood'), reader = $('reader'), page = $('page'), prompt = $('prompt'), line = $('line'), guess = $('guess');
const places = [...document.querySelectorAll('#places section')].map((sec, i) => {
  const P = { i, sec, id: sec.id, name: sec.querySelector('h2').textContent.trim(), tree: +sec.dataset.tree, light: sec.dataset.light, touch: sec.dataset.touch, sel: 0 };
  P.things = [...sec.querySelectorAll('li')].map((li, j) => {
    const a = li.querySelector('a');
    return { j, P, a, file: li.dataset.file, id: li.dataset.file.replace(/\.md$/, ''), note: li.dataset.note, title: a.textContent.trim(),
      opening: li.querySelector('p').textContent.trim(), words: li.querySelector('template') };
  });
  return P;
}).filter((P) => P.things.length);
if (!places.length || !wood) return;
await Promise.all([...FONTS, '500 20px Fraunces'].map((f) => document.fonts.load(f)));

// ---------------------------------------------------------------- the planting
// Thirteen trees along the row you walk; the planting is its own thing and is not counted from what is written.
// A place is one of them, by number (set in build.mjs). A birch that is a place takes the look of its light;
// the alder keeps its own, so another kind of place can be another kind of tree.
const GAP = 172;
const STAND = [
  ['young', 'lit', 170], ['clump', 'lit', 322], ['sapling', 'lit', 104], ['birch', 'low', 236], ['birch', 'lit', 310], ['young', 'lit', 188], ['bent', 'lit', 300],
  ['birch', 'low', 250], ['sapling', 'lit', 96], ['alder', 'lit', 318], ['young', 'lit', 176], ['birch', 'lit', 304], ['birch', 'low', 242],
];
const LOOK = { phos: 'lit', rose: 'rose', amber: 'amber' };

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
const B = DRESS.birch;
let S = null; // the wood as it is drawn for this window

function plant() {
  const t0 = performance.now();
  const s = innerWidth >= 900 ? 2 : 1, VW = Math.ceil(innerWidth / s), H = Math.max(300, Math.ceil(innerHeight / s));
  const narrow = VW < 520, g1 = H - 104, g2 = H - 64, g3 = H - 24;
  const lead = Math.round(VW * (narrow ? 0.5 : 0.26));
  const WW = VW + GAP * (STAND.length - 1), FW = VW + Math.ceil((WW - VW) * DRIFT);
  const r = rng(53 * 4 + 1), R = (a, b) => a + (b - a) * r();
  const tall = clamp((g2 - 40) / 330, 0.6, 1.3); // trees keep their place in a short window, and grow into a tall one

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
  // dark alders between the standing trees, so the birches carry the light
  for (let x = R(10, 60), i = 0; x < WW; x += R(90, 150), i++) {
    if (xs.some((sx) => Math.abs(sx - x) < 46)) continue;
    draw(near, skeleton('alder', 800 + i), { x: Math.round(x), gy: g2 + Math.round(R(-4, 6)), K: Math.round(R(215, 280) * tall), ...DRESS.alder.unlit, catkins: { share: 0.14, len: 0.016, ink: INK.gold } });
  }
  near.layer((x, y) => [INK.phos, 0.1 * clamp(1 - Math.abs(y - (g2 - 12)) / 30) * fbm(x / 50 + 9, y / 6) * 2], 0, g2 - 44, WW, g2 + 20);
  STAND.forEach(([kind, look, K0], i) => {
    const P = places.find((p) => p.tree === i), sk = skeleton(kind, 31 + i * 7);
    const K = Math.round(K0 * tall), gy = g2 + 12 + (i % 2) * 7, x = xs[i];
    draw(near, sk, { x, gy, K, ...(kind === 'alder' ? DRESS.alder.lit : B[P ? P.touch || LOOK[P.light] : look]), haloR: 0.08 });
    if (!P) return;
    let tip = null; // where its pane springs from: a twig end on the right, about two thirds of the way up
    for (const t of sk.tips) if (t.y > 0.5 * sk.top && t.y < 0.72 * sk.top && t.x * K <= 78 && (!tip || t.x > tip.x)) tip = t;
    tip ||= { x: 0, y: sk.top * 0.6 };
    Object.assign(P, { x, gy, thing: [Math.round(x + tip.x * K), Math.round(gy - tip.y * K)], top: Math.round(gy - sk.top * K) });
  });
  for (let i = 0; i < WW * 1.2; i++) { const x = r() * WW, h = 1 + r() * 5; near.line(x, g3 + 12 * r(), x + (r() - 0.5) * 3, g3 + 12 * r() - h, r() < 0.2 ? INK.phos : CORD, 0.9); }
  for (let i = 0; i < WW / 17; i++) near.dot(r() * WW, g1 - 30 + r() * (H - g1 + 20), r() < 0.5 ? GLOW : r() < 0.6 ? INK.gold : INK.pink, 0.9);

  wood.replaceChildren();
  const layer = (plate, name, soft) => {
    const c = document.createElement('canvas'); c.dataset.plane = name;
    if (plate) { plate.paint(c, s); if (soft) glow(c, 3 * s, soft); }
    c.style.width = `${(plate ? plate.w : VW) * s}px`; c.style.height = `${H * s}px`;
    wood.append(c); return c;
  };
  S = { s, VW, H, WW, narrow, lead, sky: layer(sky, 'sky', 0.8), far: layer(far, 'far', 0), near: layer(near, 'near', 0.8) };
  // the names of the places go on after the light, so they stay sharp; they ride with the ground
  const g = S.near.getContext('2d'), names = new Plate(WW, H);
  for (const P of places) {
    const C = LIGHT[P.light], w = width(P.name, 'hud', 13), y = Math.max(13, P.top - 9);
    names.layer(() => [INK.black, 0.7], P.x - w / 2 - 5, y - 11, P.x + w / 2 + 5, y + 4);
    text(names, P.name, P.x, y, C.hi, { center: true });
  }
  const c2 = document.createElement('canvas'); names.paint(c2, s); g.drawImage(c2, 0, 0);
  Object.assign(S, { over: layer(null, 'over', 0), plate: new Plate(VW, H), cam: 0, pane: null, rows: [] });
  root.style.setProperty('--s', s);
  root.dataset.planted = Math.round(performance.now() - t0);
}

// ---------------------------------------------------------------- what is shown at the tree you stand at
let at = 0, open = null, moving = false; // the place, the thing being read (or 'help'), and whether the walk is under way
const camOf = (P) => clamp(P.x - S.lead, 0, S.WW - S.VW);
const yOf = (dotY) => innerHeight - (S.H - dotY) * S.s; // a row of dots, as a height in the window

function frame() { // where the reader stands: beside the tree, or the whole window when there is no room
  const { s, VW, H, narrow } = S, P = places[at];
  if (narrow) return { x: 0, y: 0, w: VW, h: H - 16 };
  const x = P.thing[0] - Math.round(camOf(P)) + 64, y = 14;
  return { x, y, w: Math.min(VW - 12 - x, Math.round(900 / s)), h: H - 16 - 12 - y };
}
function wedge(p, tx, ty, r, C) { // a sheet of light thrown from the tree to what it shows
  const lay = (col, a) => p.layer((x, y) => { const t = (x - tx) / (r.x - tx); return t > 0 && t < 1 && y >= lerp(ty, r.y, t) && y <= lerp(ty, r.y + r.h, t) ? [col, a * (1 - t * 0.5)] : null; }, tx, Math.min(ty, r.y), r.x, Math.max(ty, r.y + r.h));
  lay(INK.deep, 0.62); lay(C.mid, 0.22);
  p.line(tx, ty, r.x, r.y, C.mid, 0.8); p.line(tx, ty, r.x, r.y + r.h - 1, C.mid, 0.8);
}
function paint() {
  const P = places[at], T = P.things[P.sel], p = S.plate, C = LIGHT[P.light], { VW, H } = S;
  p.c.fill(null); S.pane = null; S.rows = [];
  const tx = P.thing[0] - Math.round(S.cam), ty = P.thing[1];
  if (!moving && open) { if (!S.narrow) wedge(p, tx, ty, frame(), C); }
  else if (!moving) { // the tree's terminal: what the place holds, and the one chosen
    const w = Math.min(352, VW - 16), pad = 10, inner = w - pad * 2, n = P.things.length;
    const title = wrap(T.title, 'serif', 20, inner, 2), words = wrap(T.opening, 'hud', 13, inner, S.narrow ? 2 : 3);
    const h = 23 + 20 + 6 + n * 16 + 8 + title.length * 24 + 6 + words.length * 14 + 12 + 17;
    const r = S.narrow ? { x: Math.round((VW - w) / 2), y: 10, w, h } : { x: Math.min(VW - w - 12, tx + 86), y: clamp(ty - 30, 16, H - 30 - h), w, h };
    if (!S.narrow) wedge(p, tx, ty, r, C);
    fillr(p, r, INK.deep); fillr(p, r, C.lo, 0.2);
    fillr(p, { x: r.x, y: r.y, w: r.w, h: 23 }, C.lo); hl(p, r.x, r.x + r.w - 1, r.y, C.hi);
    const x = r.x + pad, xr = r.x + r.w - pad; let y = r.y + 16;
    text(p, P.name, x, y, INK.paper); text(p, `${n} ${n === 1 ? 'thing' : 'things'}`, xr, y, INK.text, { right: true });
    y += 20; { const w0 = text(p, 'spriggan:', x, y, C.mid); const w1 = text(p, `~/${P.id}`, x + w0, y, INK.text); text(p, ' $ ls', x + w0 + w1, y, INK.dim); }
    y += 6;
    for (const t of P.things) {
      const on = t === T, row = { x: r.x + 4, y: y, w: r.w - 8, h: 16, t };
      if (on) fillr(p, row, C.mid);
      const nw = t.note ? text(p, t.note, xr, y + 12, on ? INK.deep : INK.dim, { right: true }) : 0;
      text(p, fit(t.file, 'hud', 13, inner - nw - 14), x, y + 12, on ? INK.deep : INK.text);
      S.rows.push(row); y += 16;
    }
    y += 8; for (const ln of title) { y += 24; text(p, ln, x, y - 5, INK.paper, { font: 'serif', px: 20 }); }
    y += 6; for (const ln of words) { y += 14; text(p, ln, x, y - 2, INK.text); }
    const fy = r.y + r.h - 17; fillr(p, { x: r.x, y: fy, w: r.w, h: 17 }, C.lo); hl(p, r.x, r.x + r.w - 1, fy, C.mid, 0.6);
    text(p, 'enter', x, fy + 12, C.hi); text(p, ' read', x + width('enter', 'hud', 13), fy + 12, INK.text);
    if (n > 1) text(p, `${P.sel + 1} of ${n}`, xr, fy + 12, INK.text, { right: true });
    S.pane = r;
  }
  p.disc(tx, ty, 4, C.mid, 0.3); p.disc(tx, ty, 1, C.hi); tri(p, tx, ty - 14, 7, INK.paper);
  // the line along the foot: where you are, and what the keys do
  const y0 = H - 16, yb = y0 + 12;
  p.layer(() => [INK.black, 0.86], 0, y0, VW, H);
  p.layer((x) => [C.lo, clamp(Math.min(x, VW - x) / 160)], 0, y0, VW, y0 + 1);
  if (S.narrow) text(p, open ? fit(`~/${P.id}${open !== 'help' ? '/' + open.file : ''}`, 'hud', 13, VW - 16) : 'swipe to walk · tap to read', VW / 2, yb, INK.text, { center: true });
  else {
    const w = text(p, 'spriggan:', 12, yb, INK.dim); text(p, `~/${P.id}${open && open !== 'help' ? '/' + open.file : ''}`, 12 + w, yb, C.hi);
    const more = open && open !== 'help' && P.things.length > 1 ? '[ ] the next one   ' : '';
    text(p, open ? `esc close   ${more}/ type` : '← → walk   ↑ ↓ choose   enter read   / type   ? keys', VW - 12, yb, C.mid, { right: true });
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
  const to = camOf(places[at]), d = to - S.cam;
  if (Math.abs(d) < 0.6 || still.matches) { S.cam = to; moving = false; place(); show(); return; }
  S.cam += d * 0.15; place(); paint();
  requestAnimationFrame(step);
}
function show() { // the reader, as the state has it; then the dots
  if (moving) { reader.hidden = true; return paint(); }
  const P = places[at], C = LIGHT[P.light];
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
    if (!prompt.contains(document.activeElement)) page.focus({ preventScroll: true });
  } else {
    const was = !reader.hidden; reader.hidden = true; delete reader.dataset.shows;
    if (was || !prompt.contains(document.activeElement)) P.things[P.sel].a.focus({ preventScroll: true });
  }
  paint();
}
// The address says where you stand: #/place, or #/place/thing when it is open. Back closes what Enter opened.
function route() {
  const [, pid, tid] = decodeURIComponent(location.hash).split('/');
  if (pid === 'help') open = 'help';
  else {
    const P = places.find((p) => p.id === pid) || places[at], T = tid && P.things.find((t) => t.id === tid);
    at = P.i; if (T) P.sel = T.j; open = T || null;
  }
  if (!S) return;
  if (Math.abs(camOf(places[at]) - S.cam) > 0.6 && !moving) { moving = true; reader.hidden = true; requestAnimationFrame(step); }
  else if (!moving) show();
}
const address = (P, T) => `#/${P.id}${T ? '/' + T.id : ''}`;
const move = (P, T) => { history.replaceState(history.state, '', address(P, T)); route(); }; // no mark left in the history
function stand(i, j) { // walk to a place, or choose in it
  const P = places[clamp(i, 0, places.length - 1)];
  if (j !== undefined) P.sel = clamp(j, 0, P.things.length - 1);
  move(P, open && open !== 'help' && open.P === P ? P.things[P.sel] : null);
}
function read(T) { history.pushState({ opened: true }, '', T === 'help' ? '#/help' : address(T.P, T)); route(); }
function close() { if (history.state && history.state.opened) history.back(); else move(places[at]); }
addEventListener('popstate', route);
$('shut').addEventListener('click', close);

for (const P of places) for (const T of P.things) {
  T.a.addEventListener('focus', () => { if (walking() && !open && (at !== P.i || P.sel !== T.j)) stand(P.i, T.j); });
  T.a.addEventListener('click', (e) => { if (!walking() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); read(T); });
}

function enter(on) {
  root.classList.toggle('walking', on);
  if (!on) { reader.hidden = true; prompt.hidden = true; return; }
  if (!S) plant();
  S.cam = camOf(places[at]); place(); show(); scrollTo(0, 0);
}

// ---------------------------------------------------------------- the line you type on
// A name, or part of one, or cd / ls / open / cat / help in front of it. The wood answers by moving.
function mark(name, q) {
  if (!q) return 0;
  if (name === q) return 4; if (name.startsWith(q)) return 3; if (name.includes(q)) return 2;
  let k = 0; for (const ch of name) if (ch === q[k]) k++;
  return k === q.length ? 1 : 0;
}
function meant(str) {
  const [first, ...rest] = str.trim().toLowerCase().split(/\s+/), CMD = ['cd', 'ls', 'open', 'cat', 'read', 'help'];
  const cmd = CMD.includes(first) ? first : null, q = (cmd ? rest : [first, ...rest]).join('-').replace(/^~?\//, '').replace(/\.md$/, '');
  if (cmd === 'help' || first === '?') return { help: true, says: 'the keys' };
  if (!q || q === '..' || q === '~') return cmd ? { P: places[at], says: `~/${places[at].id}` } : null;
  let best = null;
  const offer = (m, P, T) => { if (m > (best ? best.m : 0)) best = { m, P, T, says: `~/${P.id}${T ? '/' + T.file : ''}` }; };
  if (!['open', 'cat', 'read'].includes(cmd)) for (const P of places) offer(mark(P.id, q) + 0.5, P);
  if (!['cd', 'ls'].includes(cmd)) for (const P of places) for (const T of P.things) offer(Math.max(mark(T.id, q), mark(T.title.toLowerCase().replace(/\s+/g, '-'), q) - 0.1) + (P.i === at ? 0.2 : 0), P, T);
  return best && best.m >= 1 ? best : { none: true, says: 'nothing by that name' };
}
function ask(on) {
  prompt.hidden = !on; line.value = ''; guess.textContent = on ? 'cd, ls, open, help, or part of a name' : '';
  if (on) line.focus(); else if (open) page.focus({ preventScroll: true }); else places[at].things[places[at].sel].a.focus({ preventScroll: true });
}
line.addEventListener('input', () => { const m = meant(line.value); guess.textContent = m ? '→ ' + m.says : ''; });
line.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); return ask(false); }
  if (e.key === 'Tab') { e.preventDefault(); const m = meant(line.value); if (m && m.P) line.value = m.T ? `open ${m.T.id}` : `cd ${m.P.id}`; return; }
});
prompt.addEventListener('submit', (e) => {
  e.preventDefault();
  const m = meant(line.value); if (!m || m.none) return;
  ask(false);
  if (m.help) return read('help');
  if (m.T) return read(m.T);
  if (open) move(m.P); else stand(m.P.i);
});

// ---------------------------------------------------------------- keys, pointer, wheel
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'i' && !open) { const on = !walking(); enter(on); places[at].things[places[at].sel].a.focus(); e.preventDefault(); return; }
  if (!walking()) { if (e.key === 'Escape') enter(true); return; }
  if (e.key === '/' || e.key === ':') { ask(true); e.preventDefault(); return; }
  const P = places[at];
  if (open) {
    const j = open === 'help' ? -1 : open.j, to = { ']': j + 1, n: j + 1, '[': j - 1, p: j - 1 }[e.key];
    if (e.key === 'Escape' || e.key === 'q') close();
    else if (to !== undefined && j >= 0 && P.things[to]) move(P, P.things[to]);
    else if (e.key === 'j' || e.key === 'k') page.scrollBy({ top: e.key === 'j' ? 80 : -80 });
    else return;
    e.preventDefault(); return;
  }
  const walk = { ArrowRight: at + 1, l: at + 1, d: at + 1, ArrowLeft: at - 1, h: at - 1, a: at - 1, Home: 0, End: places.length - 1 }[e.key];
  const pick = { ArrowDown: P.sel + 1, j: P.sel + 1, s: P.sel + 1, ArrowUp: P.sel - 1, k: P.sel - 1, w: P.sel - 1 }[e.key];
  if (walk !== undefined) stand(walk);
  else if (pick !== undefined) stand(at, pick);
  else if (e.key === '?') read('help');
  else if (e.key === 'Enter' && document.activeElement !== P.things[P.sel].a) read(P.things[P.sel]);
  else return;
  e.preventDefault();
});
// a pointer: a row is chosen and then read, a tree is walked to, and either side of the window is a step that way
let down = null;
wood.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
wood.addEventListener('pointerup', (e) => {
  if (!down || !S) return;
  const dx = e.clientX - down[0], x = e.clientX / S.s, y = (e.clientY - (innerHeight - S.H * S.s)) / S.s, r = S.pane; down = null;
  if (open) return close();
  if (Math.abs(dx) > 40) return stand(at + (dx < 0 ? 1 : -1));
  const P = places[at], inside = (b) => b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
  const row = S.rows.find(inside);
  if (row) return row.t === P.things[P.sel] ? read(row.t) : stand(at, row.t.j);
  if (inside(r)) return read(P.things[P.sel]);
  const wx = x + S.cam, hit = places.find((Q) => Math.abs(Q.x - wx) < 44 && y > Q.top - 22 && y < Q.gy);
  if (hit) return hit.i === at && S.narrow ? read(P.things[P.sel]) : stand(hit.i);
  stand(at + (x > S.VW * 0.62 ? 1 : x < S.VW * 0.38 ? -1 : 0));
});
let wheeled = 0;
wood.addEventListener('wheel', (e) => {
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = performance.now();
  if (open || Math.abs(d) < 12 || now - wheeled < 320) return;
  wheeled = now; stand(at + (d > 0 ? 1 : -1));
}, { passive: true });
let again = 0;
addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { if (!walking()) { S = null; return; } plant(); S.cam = camOf(places[at]); place(); show(); }, 180); });

route();
enter(true);
})();
