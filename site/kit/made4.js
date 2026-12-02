// Grove moodboard, round 4, study 1: trees. Rutile, 1 December 2026.
// Birches and an alder grown from a seed. The skeleton is kept in units of the tree's height, so
// the same tree can be drawn at any dot size, in any season, lit or unlit, down to an app icon.
// Loads after made.js and made2.js and uses their plate, dither and art inks.
'use strict';
(() => {
const { INK, Plate, fbm, rng, clamp, rgba } = window.GROVE_MADE;
const { GLOW, CORD, BARK } = window.GROVE_MADE2;
const ROSE = '#8a4f66'; // the shade under the pink, as CORD is under the phosphor
const TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180, lerp = (a, b, t) => a + (b - a) * t;

// How each tree holds itself. Lengths are fractions of its height; angles are from straight up.
// rise and bend are given as [at the top, at the bottom] of the crown.
// Birch: a slender leaning trunk, limbs that climb steeply, fork, and tip over at their ends; twigs that hang.
// Clump: three birch stems from one foot, splaying low and then standing, their crowns run together.
// Bent: a birch that leans hard from the ground and rights itself, with a second leader going the other way. Use few.
// Alder: a straight leader, limbs held out nearly level and forking often, short stiff twigs, a pointed crown.
const BIRCH = { bark: 'birch', stems: 'one', lean: 0.05, sway: 0.028, girth: 0.034, first: 0.24, last: 0.97, limbs: 24, reachK: 1,
  rise: [16, 46], bend: [20, 95], curve: 2.2, gens: 1, kidStep: [0.14, 0.26], kidAngle: [20, 42],
  reach: (t) => 0.07 + 0.2 * Math.sin(Math.PI * clamp((t - 0.14) / 0.86) ** 0.75), twig: 'hang', gap: 0.016, leafGap: 0.0075, leaf: 0.0042 };
const HABIT = {
  birch: BIRCH,
  clump: { ...BIRCH, stems: 'clump', girth: 0.027, first: 0.32, limbs: 15, reachK: 0.76 },
  bent: { ...BIRCH, stems: 'fork', girth: 0.036, limbs: 19, reachK: 0.92 },
  broad: { ...BIRCH, girth: 0.046, first: 0.3, limbs: 20, reachK: 1.4 },
  // a whip a few years old: a thin stem that leans, a handful of short limbs held up, stiff twigs that do not hang yet
  sapling: { ...BIRCH, lean: 0.12, sway: 0.05, girth: 0.02, first: 0.34, limbs: 7, reachK: 0.62, rise: [10, 30], bend: [6, 46], twig: 'side', gap: 0.05, leafGap: 0.02, leaf: 0.012, twigK: 1.5 },
  // a pole of fifteen years or so: the crown still narrow and held up, the twigs only beginning to hang
  young: { ...BIRCH, lean: 0.08, girth: 0.026, first: 0.26, limbs: 13, reachK: 0.8, rise: [12, 38], bend: [12, 72], gap: 0.026, leafGap: 0.012, leaf: 0.007, twigK: 1.25 },
  alder: { bark: 'alder', stems: 'one', lean: 0.02, sway: 0.012, girth: 0.044, first: 0.16, last: 0.97, limbs: 30, reachK: 1,
    rise: [40, 80], bend: [-25, 10], curve: 1.5, gens: 1, kidStep: [0.1, 0.18], kidAngle: [30, 58],
    reach: (t) => 0.035 + 0.2 * (1 - t) ** 0.6 * clamp((t - 0.08) / 0.25), twig: 'side', gap: 0.014, leafGap: 0.007, leaf: 0.0068 },
};

function skeleton(kind, seed) {
  const h = HABIT[kind], r = rng(seed * 7919 + 13), R = (a, b) => a + (b - a) * r(), hang = h.twig === 'hang', tk = h.twigK ?? 1;
  const lean = R(-h.lean, h.lean);
  const stems = [], limbs = [], twigs = [], leaves = [], tips = [], marks = [];
  const addTwig = (P, side, a0, len, back) => {
    const m = Math.max(3, Math.ceil(len / 0.004)), st = len / m, pts = [], dr = R(0, TAU);
    let x = P.x, y = P.y, since = R(0, h.leafGap), flip = r() < 0.5 ? 1 : -1;
    for (let k = 0; k <= m; k++) {
      const f = k / m;
      const a = hang ? lerp(a0, Math.PI + 0.14 * Math.sin(dr + f * 5), clamp(f * 2.8) ** 0.8) : a0 + 0.3 * Math.sin(dr + f * 3);
      pts.push({ x, y });
      if (f > 0.12 && (since += st) >= h.leafGap) { since = 0; flip = -flip; leaves.push({ x: x + flip * h.leaf * 0.9, y, back, k: r(), j: r() }); }
      x += side * Math.sin(a) * st; y += Math.cos(a) * st;
    }
    twigs.push({ pts, back }); tips.push({ x, y, back, k: r(), j: r() });
  };
  let side = 0, alt = 1;
  // u is how far up its own stem a limb starts; t is how high that is in the tree
  const branch = (x, y, a0, len, w, sd, gen, back, u, stem, t) => {
    const bend = rad(lerp(h.bend[1], h.bend[0], u) + R(-14, 14)) * (gen ? 0.8 : 1), wob = R(0, TAU);
    const n = Math.max(6, Math.round(len / 0.004)), pts = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n, th = a0 + bend * s ** h.curve + 0.12 * Math.sin(wob + s * 7);
      pts.push({ x, y, s, th });
      x += (sd * Math.sin(th) * len) / n; y += (Math.cos(th) * len) / n;
    }
    limbs.push({ pts, side: sd, back, w, t, gen, stem });
    if (gen < h.gens) for (let s = R(0.2, 0.36); s < 0.9; s += R(h.kidStep[0], h.kidStep[1])) { // it forks
      const P = pts[Math.round(s * n)]; alt = -alt;
      branch(P.x, P.y, P.th - alt * rad(R(h.kidAngle[0], h.kidAngle[1])), len * (1 - s) * R(0.75, 1.15) + 0.025, w * (1 - s) ** 1.15 * 0.8, sd, gen + 1, back !== r() < 0.2, u, stem, t);
    }
    for (let d = len * (hang ? 0.3 : 0.2); d < len; d += h.gap * R(0.7, 1.4)) {
      const P = pts[Math.min(n, Math.round((d / len) * n))];
      if (hang) addTwig(P, sd, clamp(P.th + R(-0.5, 0.5), 0.2, 3), R(0.03, 0.1) * (0.45 + 0.75 * P.s) * (1.35 - 0.7 * u) * tk, back);
      else { alt = -alt; addTwig(P, sd, P.th - alt * rad(R(28, 60)), R(0.02, 0.05) * (1.15 - 0.5 * P.s) * tk, back); }
    }
    addTwig(pts[n], sd, pts[n].th, (hang ? R(0.04, 0.09) : R(0.02, 0.04)) * tk, back);
  };
  // One stem from height t0 to hh. path(f) is how far it has gone sideways at f of its length, in units of that length.
  // bias is the side its limbs favour, so the stems of one tree grow away from each other.
  const stem = ({ t0 = 0, x0 = 0, hh = 1, path, girth = h.girth, bias = 0, n = h.limbs, first = h.first }) => {
    const span = hh - t0, ph = R(0, TAU), sway = R(0.5, 1) * h.sway, nod = R(-1, 1) * h.sway * 6, f = (t) => clamp((t - t0) / span);
    const tx = (t) => x0 + path(f(t)) * span + sway * Math.sin(ph + t * 4.2) * f(t) + nod * Math.max(0, f(t) - 0.8) ** 2; // its centre at height t
    const tw = (t) => girth * (0.06 + 0.94 * (1 - f(t)) ** 0.9) + (t0 ? 0 : girth * 0.6 * Math.exp(-t * 30)); // its width there
    const me = stems.length; stems.push({ t0, hh, tx, tw });
    if (!side) side = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const u = clamp(lerp(first, h.last, (i + R(-0.35, 0.35)) / (n - 1)), first, h.last), t = t0 + u * span;
      side = r() < 0.82 ? -side : side;
      const sd = bias && r() < 0.55 ? bias : side;
      const len = h.reach(u) * h.reachK * span * R(0.8, 1.15) * (r() < 0.12 ? 0.45 : 1); // now and then a short one, broken or shaded out
      branch(tx(t), t, rad(lerp(h.rise[1], h.rise[0], u) + R(-7, 7)), len, tw(t) * 0.5, sd, 0, r() < 0.38, u, me, t);
    }
    for (let t = t0 + 0.04; t < t0 + span * 0.93; t += R(0.007, 0.028)) marks.push({ t, stem: me, u: R(-1, 0.5), l: R(0.25, 0.9), d: r() < 0.2 ? 2 : 1 }); // the dark dashes across a birch's bark
    return stems[me];
  };
  if (h.stems === 'clump') {
    const tall = Math.floor(r() * 3);
    [-1, 0, 1].forEach((b, k) => {
      const d = b ? b * R(0.15, 0.22) : R(-0.04, 0.04);
      stem({ x0: b * h.girth * 0.7, hh: k === tall ? 1 : R(0.8, 0.93), path: (f) => d * (1 - Math.exp(-f * 3.2)), bias: b });
    });
  } else if (h.stems === 'fork') {
    const sg = r() < 0.5 ? -1 : 1, L = sg * R(0.2, 0.28), back = -sg * R(0.22, 0.3);
    const main = stem({ path: (f) => (L * (1 - Math.exp(-f * 2.2))) / (1 - Math.exp(-2.2)), bias: sg });
    const t0 = R(0.3, 0.4);
    stem({ t0, x0: main.tx(t0), hh: R(0.8, 0.9), path: (f) => back * (1 - Math.exp(-f * 2.4)), girth: main.tw(t0) * 0.85, bias: -sg, n: 13, first: 0.2 });
  } else stem({ path: (f) => lean * f });
  let cx = 0, cy = 0, rx = 0, ry = 0, top = 1, left = 0, right = 0;
  for (const l of leaves) { cx += l.x / leaves.length; cy += l.y / leaves.length; }
  for (const l of leaves) { rx = Math.max(rx, Math.abs(l.x - cx)); ry = Math.max(ry, Math.abs(l.y - cy)); }
  for (const tw of twigs) for (const q of tw.pts) { top = Math.max(top, q.y); left = Math.min(left, q.x); right = Math.max(right, q.x); }
  return { kind, seed, stems, limbs, twigs, leaves, tips, marks, top, left, right, crown: { cx, cy, rx, ry } };
}

// every dot along a path, once; s runs 0 to 1
function walk(pts, X, Y, fn) {
  let lx = null, ly = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const x0 = X(pts[i].x), y0 = Y(pts[i].y), x1 = X(pts[i + 1].x), y1 = Y(pts[i + 1].y), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let k = 0; k < n; k++) {
      const f = k / n, px = Math.round(lerp(x0, x1, f)), py = Math.round(lerp(y0, y1, f));
      if (px !== lx || py !== ly) fn(px, py, (i + f) / (pts.length - 1));
      lx = px; ly = py;
    }
  }
}

// Bark inks: hi is the lit face, mid and lo turn away from the light, edge is the far rim, cut is a mark in the bark.
const BARKS = {
  birch: { hi: INK.paper, mid: INK.text, lo: INK.dim, edge: INK.fog, cut: INK.black, limb: BARK, twig: INK.fog },
  birchLit: { hi: GLOW, mid: GLOW, lo: INK.phos, edge: CORD, cut: INK.deep, limb: CORD, twig: CORD },
  birchRose: { hi: INK.paper, mid: INK.pink, lo: INK.pink, edge: ROSE, cut: INK.deep, limb: ROSE, twig: ROSE },
  birchAmber: { hi: INK.paper, mid: INK.paper, lo: INK.gold, edge: INK.bgold, cut: INK.deep, limb: INK.bgold, twig: INK.bgold },
  birchFar: { hi: INK.phos, mid: CORD, lo: CORD, edge: CORD, cut: INK.deep, limb: CORD, twig: CORD },
  alder: { hi: INK.dim, mid: INK.fog, lo: BARK, edge: INK.cedar, cut: INK.black, limb: BARK, twig: BARK, moss: INK.moss },
  alderLit: { hi: INK.phos, mid: CORD, lo: INK.lift, edge: INK.ground, cut: INK.deep, limb: CORD, twig: CORD, moss: GLOW },
  dark: { hi: INK.black, mid: INK.black, lo: INK.black, edge: INK.black, cut: INK.black, limb: INK.black, twig: INK.black, rim: INK.dim, moss: INK.black },
};

// stout widens the trunks, for sizes where a true one would be less than a dot
function draw(p, sk, o) {
  const { x, gy, K, L } = o, X = (u) => x + u * K, Y = (v) => gy - v * K, h = HABIT[sk.kind], birch = h.bark === 'birch', stout = o.stout ?? 1;
  const A = o.a ?? 1, dot = (px, py, c, a = 1) => p.dot(px, py, c, a * A);
  const rows = (st, fn) => { for (let yy = Math.round(Y(st.t0)); yy >= Math.round(Y(st.hh)); yy--) fn(yy, clamp((gy - yy) / K, st.t0, st.hh)); };

  if (o.halo) { // light that thins with distance from the trunk, so it has no edge
    const Rr = K * (o.haloR ?? 0.085);
    for (const st of sk.stems) rows(st, (yy, t) => {
      const cx = X(st.tx(t)), fade = clamp((1 - t / st.hh) * 2.5);
      for (let xx = Math.floor(cx - Rr); xx <= cx + Rr; xx++) dot(xx, yy, o.halo, 0.36 * fade * (1 - Math.abs(xx - cx) / Rr) ** 2);
    });
  }
  const twigsOf = (back) => {
    for (const tw of sk.twigs) if (tw.back === back) walk(tw.pts, X, Y, (px, py) => { dot(px, py, L.twig, (o.twigA ?? 1) * (back ? 0.7 : 1)); if (o.haze) dot(px, py, o.haze, 0.2); });
  };
  const limbsOf = (back) => {
    for (const l of sk.limbs) if (l.back === back) walk(l.pts, X, Y, (px, py, s) => {
      const w = l.w * K * stout * (1 - s) ** 1.15;
      if (w < 1.5) { dot(px, py, L.limb); if (birch && !l.gen) dot(px, py, L.mid, clamp(1 - s * 3)); return; }
      const rr = w / 2, c = Math.ceil(rr);
      for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) if (Math.hypot(i, j) <= rr + 0.2) {
        dot(px + i, py + j, L.limb);
        if (j <= 0) dot(px + i, py + j, birch ? L.hi : L.mid, birch ? clamp(1.1 - s * 2.6) : 0.55);
      }
    });
  };
  const leafDot = (px, py, rr, c) => {
    px = Math.round(px); py = Math.round(py);
    if (rr < 0.8) return dot(px, py, c);
    if (birch) { // a small pointed leaf, hanging
      if (rr < 1.6) { dot(px, py, c); dot(px, py + 1, c); return; }
      const hh = Math.round(rr);
      for (let j = 0; j <= hh; j++) { const half = j === 0 || j === hh ? 0 : Math.max(1, Math.round(rr * 0.4)); for (let i = -half; i <= half; i++) dot(px + i, py + j, c); }
    } else { // a round one
      if (rr < 1.4) { dot(px, py, c); dot(px + 1, py, c); return; }
      const q = rr / 2, c2 = Math.ceil(q);
      for (let j = -c2; j <= c2; j++) for (let i = -c2; i <= c2; i++) if (Math.hypot(i, j) <= q + 0.3) dot(px + i, py + j, c);
    }
  };
  const leavesOf = (back) => {
    if (!o.leaves) return;
    const { share, inks, glint, stray, glintAt = 0.955 } = o.leaves, rr = h.leaf * K, C = sk.crown;
    for (const lf of sk.leaves) if (lf.back === back && lf.k < share) {
      const v = 0.5 - (0.42 * (lf.x - C.cx)) / C.rx + (0.38 * (lf.y - C.cy)) / C.ry + (lf.j - 0.5) * 0.55 - (back ? 0.28 : 0);
      let ink = v > 0.68 ? inks[2] : v > 0.36 ? inks[1] : inks[0];
      if (glint && lf.j > glintAt) ink = glint;
      if (stray && lf.j < 0.07) ink = stray;
      leafDot(X(lf.x), Y(lf.y), rr, ink);
    }
  };
  const trunk = (st) => {
    rows(st, (yy, t) => {
      const cx = X(st.tx(t)), w = Math.max(1, st.tw(t) * K * stout), n = Math.max(1, Math.round(w)), x0 = Math.round(cx - n / 2);
      for (let i = 0; i < n; i++) {
        const xx = x0 + i, u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, v = u * 0.5 + 0.5 + (fbm(xx / 3 + sk.seed, yy / 10) - 0.5) * 0.35;
        if (birch) {
          dot(xx, yy, L.hi); dot(xx, yy, L.mid, clamp((v - 0.2) * 1.5)); dot(xx, yy, L.lo, clamp((v - 0.55) * 2)); dot(xx, yy, L.edge, clamp((v - 0.85) * 3));
          if (n >= 3 && !st.t0 && !o.mass && t < 0.17 && fbm(xx / 2.2 + 9, yy / 6) > lerp(0.5, 0.82, t / 0.17)) dot(xx, yy, L.cut); // the black, broken foot of an old birch
        } else {
          dot(xx, yy, L.mid); dot(xx, yy, L.lo, clamp((v - 0.3) * 1.6)); dot(xx, yy, L.edge, clamp((v - 0.78) * 3));
          if (n >= 3 && fbm(xx / 4 + 3, yy / 7 + sk.seed) > 0.6 && v < 0.7) dot(xx, yy, L.hi, 0.85); // pale lichen
          if (n >= 3 && t < 0.5 && fbm(xx / 1.3, yy / 26 + 5) > 0.63) dot(xx, yy, L.cut, 0.7 * (1 - t * 2)); // furrows
          if (n >= 3 && t < 0.24 && fbm(xx / 3 + 5, yy / 5) > 0.46 + t * 1.2) dot(xx, yy, L.moss, 0.8); // moss at the foot
        }
        if (L.rim && i === n - 1 && n > 1) dot(xx, yy, L.rim); // the side the moon is on
      }
    });
  };
  const scars = () => {
    for (const m of sk.marks) {
      const st = sk.stems[m.stem], yy = Math.round(Y(m.t)), cx = X(st.tx(m.t)), w = st.tw(m.t) * K * stout; if (w < 3) continue;
      const n = Math.round(w), x0 = Math.round(cx - n / 2), a = clamp(Math.round(x0 + (m.u * 0.5 + 0.5) * n), x0, x0 + n - 1), b = Math.min(x0 + n - 1, a + Math.max(1, Math.round(m.l * n)));
      for (let xx = a; xx <= b; xx++) for (let d = 0; d < (w > 7 ? m.d : 1); d++) dot(xx, yy + d, L.cut);
    }
    for (const l of sk.limbs) { // the dark brow under each limb
      if (l.gen) continue;
      const st = sk.stems[l.stem], yy = Math.round(Y(l.t)), cx = X(st.tx(l.t)), w = st.tw(l.t) * K * stout; if (w < 4) continue;
      for (let k = 0; k < Math.max(2, Math.round(w * 0.45)); k++) dot(Math.round(cx + l.side * (w / 2 - 1 - k)), yy + 1 + k, L.cut);
    }
  };
  const hangings = () => {
    const c = o.catkins, n = o.cones;
    for (const tp of sk.tips) {
      const px = Math.round(X(tp.x)), py = Math.round(Y(tp.y));
      if (c && tp.k < c.share) for (let q = 0; q < (birch ? 1 : 2 + (tp.j > 0.5)); q++) {
        const len = Math.max(2, Math.round(c.len * K * (0.7 + 0.6 * ((tp.j * (q + 3)) % 1))));
        const ox = px + q * 2 - (birch ? 0 : 2), oy = py + 1 + (q & 1) * 2; // the middle one of three hangs lower
        for (let d = 0; d < len; d++) dot(ox, oy + d, c.ink, d === 0 ? 0.6 : c.a ?? 1);
        if (c.tip) dot(ox, oy + len - 1, c.tip);
      }
      if (n && tp.k > 1 - n.share) for (let q = 0; q < 2; q++) { // small woody cones, in pairs
        const ox = px + q * 3 - 1, oy = py + q, hh = Math.max(2, Math.round(n.len * K));
        for (let d = 0; d < hh; d++) for (let i = 0; i < Math.max(1, Math.round(hh * 0.6)); i++) dot(ox + i, oy + d, (i + d) % 2 ? n.ink : n.dark);
      }
    }
  };
  if (o.mass) { // too few dots for twigs: the crown is drawn as where its leaves lie thick, lighter toward the light
    const { inks } = o.leaves, C = sk.crown, cells = new Map();
    for (const lf of sk.leaves) {
      const k = Math.round(Y(lf.y)) * 4096 + Math.round(X(lf.x)) + 1024, e = cells.get(k) ?? cells.set(k, [0, 0]).get(k);
      e[0]++; e[1] += 0.5 - (0.42 * (lf.x - C.cx)) / C.rx + (0.38 * (lf.y - C.cy)) / C.ry;
    }
    const need = (sk.leaves.length / cells.size) * o.mass;
    for (const [k, [n, sum]] of cells) if (n >= need) dot((k % 4096) - 1024, Math.floor(k / 4096), sum / n > 0.62 ? inks[2] : sum / n > 0.4 ? inks[1] : inks[0]);
    if (K >= 36) for (const l of sk.limbs) if (!l.gen) walk(l.pts, X, Y, (px, py, s) => { if (s < 0.5) dot(px, py, L.lo); });
    for (const st of sk.stems) trunk(st);
    if (birch) scars();
    return;
  }
  twigsOf(true); leavesOf(true); limbsOf(true);
  for (const st of sk.stems) trunk(st);
  if (birch) scars();
  limbsOf(false); twigsOf(false); leavesOf(false); hangings();
}

// What is behind and under the tree. u is how many dots make one dot of the 280-dot drawing.
const MOOD = {
  winter: { sky: INK.fog, skyA: 0.34, far: INK.ground, mist: INK.text, mistA: 0.2, turf: INK.dim, floor: 'frost' },
  spring: { sky: INK.pink, skyA: 0.24, far: INK.ground, mist: INK.pink, mistA: 0.12, turf: INK.moss, floor: 'shoots' },
  summer: { sky: INK.cedar, skyA: 0.8, far: INK.ground, mist: INK.moss, mistA: 0.12, turf: INK.moss, floor: 'grass' },
  autumn: { sky: INK.bgold, skyA: 0.7, far: INK.ground, mist: INK.gold, mistA: 0.12, turf: INK.gold, floor: 'litter' },
  night: { sky: CORD, skyA: 0.34, far: INK.ground, mist: INK.phos, mistA: 0.1, turf: CORD, floor: 'glow', stars: true },
  moon: { sky: INK.fog, skyA: 0.62, far: INK.black, mist: INK.text, mistA: 0.14, turf: BARK, floor: 'dark', stars: true, moon: [0.63, 0.3, 0.2] },
};
function moon(p, mx, my, R, phase = 0.9) {
  const HR = R * 3.2;
  p.layer((x, y) => { const d = Math.hypot(x - mx, y - my); return d < HR && d > R ? [INK.text, 0.34 * (1 - (d - R) / (HR - R)) ** 2.2] : null; }, Math.floor(mx - HR), Math.floor(my - HR), Math.ceil(mx + HR), Math.ceil(my + HR));
  p.layer((x, y) => {
    const dx = x - mx, dy = y - my; if (Math.hypot(dx, dy) > R) return null;
    if (Math.hypot(dx - R * 2 * phase, dy) < R) return [INK.lift, 0.8]; // its own shadow, coming over from the right
    return [fbm(x / (R * 0.3) + 4, y / (R * 0.3)) > 0.62 ? INK.dim : INK.paper, 1];
  }, Math.floor(mx - R), Math.floor(my - R), Math.ceil(mx + R) + 1, Math.ceil(my + R) + 1);
}
function backdrop(p, W, H, gy, m, seed, u = 1) {
  const r = rng(seed * 31 + 5);
  p.fill(INK.deep);
  p.layer((x, y) => [m.sky, m.skyA * clamp(y / gy) ** 2.4 * (0.7 + 0.6 * fbm(x / (60 * u) + seed, y / (18 * u)))], 0, 0, W, gy);
  if (m.stars) for (let i = 0; i < (W * gy) / (900 * u * u); i++) p.dot(r() * W, r() * (gy - 50 * u), r() < 0.25 ? INK.text : INK.fog);
  if (m.moon) moon(p, m.moon[0] * W, m.moon[1] * H, m.moon[2] * W);
  p.layer((x, y) => (y > gy - (14 + 22 * fbm(x / (26 * u) + seed * 3, 0.5) + 6 * fbm(x / (5 * u), 2)) * u ? [m.far, 0.92] : null), 0, Math.floor(gy - 44 * u), W, gy); // a far wood
  p.layer((x, y) => [m.mist, m.mistA * clamp(1 - Math.abs(y - (gy - 10 * u)) / (26 * u)) * fbm(x / (40 * u) + seed, y / (6 * u)) * 2], 0, Math.floor(gy - 36 * u), W, gy);
  p.layer(() => [INK.soil, 1], 0, gy, W, H);
  p.layer((x, y) => [INK.rule, 0.25 * fbm(x / (7 * u), y / (3 * u))], 0, gy, W, H);
  return r;
}
// what grows on the ground, drawn after the tree so it stands in it
function floor(p, W, H, gy, m, r, u = 1) {
  p.line(0, gy, W, gy, m.turf, 0.8);
  const n = W / u;
  if (m.floor === 'frost') p.layer((x, y) => [INK.text, 0.3 * (1 - (y - gy) / (H - gy)) * fbm(x / (9 * u), y / (2 * u))], 0, gy, W, H);
  if (m.floor === 'grass' || m.floor === 'shoots' || m.floor === 'glow' || m.floor === 'dark') for (let i = 0; i < n * (m.floor === 'grass' ? 1.4 : 0.5); i++) {
    const x = r() * W, hgt = (1 + r() * (m.floor === 'grass' ? 6 : 3)) * u, lean = (r() - 0.5) * 3 * u;
    const ink = m.floor === 'glow' ? (r() < 0.2 ? INK.phos : CORD) : m.floor === 'dark' ? INK.black : r() < 0.35 ? INK.moss : INK.bmoss;
    p.line(x, gy, x + lean, gy - hgt, ink, 0.9);
    if (m.floor === 'shoots' && r() < 0.12) p.dot(x + lean, gy - hgt - 1, INK.pink);
  }
  if (m.floor === 'glow') for (let i = 0; i < n / 14; i++) p.dot(r() * W, gy + 2 + r() * (H - gy - 3), r() < 0.3 ? GLOW : INK.phos, 0.8);
}

// A soft light added over the bright dots: three box blurs, which is close to a Gaussian, with no canvas filter.
function bloom(canvas, inks, radius, gain) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, img = g.getImageData(0, 0, W, H), d = img.data;
  const want = new Set([...inks].map((c) => rgba(c))), px = new Uint32Array(d.buffer);
  const ch = [0, 1, 2].map(() => new Float32Array(W * H)), tmp = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) if (want.has(px[i])) { ch[0][i] = d[i * 4]; ch[1][i] = d[i * 4 + 1]; ch[2][i] = d[i * 4 + 2]; }
  const pass = (src, dst, n, stride, len) => {
    for (let line = 0; line < n; line++) {
      const o = stride === 1 ? line * W : line; let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += src[o + clamp(i, 0, len - 1) * stride];
      for (let i = 0; i < len; i++) { dst[o + i * stride] = sum / (2 * radius + 1); sum += src[o + Math.min(len - 1, i + radius + 1) * stride] - src[o + Math.max(0, i - radius) * stride]; }
    }
  };
  for (const c of ch) for (let k = 0; k < 3; k++) { pass(c, tmp, H, 1, W); pass(tmp, c, W, W, H); }
  for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, d[i * 4 + k] + ch[k][i] * gain);
  g.putImageData(img, 0, 0);
}
const BRIGHT = [GLOW, INK.phos, INK.gold, INK.pink, INK.paper];

// How a tree is dressed for each look, by its bark. lit, rose and amber are the same birch giving off three lights.
const FAR = { ...BARKS.birchFar };
const DRESS = {
  birch: {
    winter: { L: BARKS.birch, haze: INK.pink, catkins: { share: 0.12, len: 0.011, ink: INK.dim } },
    spring: { L: BARKS.birch, leaves: { share: 0.45, inks: [INK.bmoss, INK.moss, INK.moss], glint: GLOW }, catkins: { share: 0.14, len: 0.014, ink: INK.gold } },
    summer: { L: BARKS.birch, leaves: { share: 1, inks: [INK.cedar, INK.bmoss, INK.moss], glint: GLOW } },
    autumn: { L: BARKS.birch, leaves: { share: 0.74, inks: [INK.bgold, INK.gold, INK.gold], glint: INK.paper, stray: INK.moss } },
    unlit: { L: BARKS.dark, leaves: { share: 0.7, inks: [INK.black, INK.black, INK.black] } },
    lit: { L: BARKS.birchLit, halo: INK.phos, leaves: { share: 0.42, inks: [CORD, CORD, INK.phos], glint: GLOW } },
    rose: { L: BARKS.birchRose, halo: INK.pink, leaves: { share: 0.42, inks: [ROSE, ROSE, INK.pink], glint: INK.paper } },
    amber: { L: BARKS.birchAmber, halo: INK.gold, leaves: { share: 0.42, inks: [INK.bgold, INK.bgold, INK.gold], glint: INK.paper } },
    // the softer lights: a green birch with one leaf in five gone pink or gold and its catkins the same, and one burning low
    blush: { L: BARKS.birchLit, halo: INK.phos, leaves: { share: 0.42, inks: [CORD, CORD, INK.phos], glint: INK.pink, glintAt: 0.8, stray: ROSE }, catkins: { share: 0.22, len: 0.012, ink: INK.pink } },
    gilt: { L: BARKS.birchLit, halo: INK.phos, leaves: { share: 0.42, inks: [CORD, CORD, INK.phos], glint: INK.gold, glintAt: 0.8, stray: INK.bgold }, catkins: { share: 0.22, len: 0.012, ink: INK.gold } },
    low: { L: { hi: INK.phos, mid: INK.phos, lo: CORD, edge: CORD, cut: INK.deep, limb: CORD, twig: CORD }, leaves: { share: 0.34, inks: [INK.lift, CORD, CORD] } },
    far: { L: FAR, twigA: 0.5 },
    farRose: { L: { ...FAR, hi: INK.pink, twig: ROSE }, twigA: 0.5 },
    farAmber: { L: { ...FAR, hi: INK.gold, twig: INK.bgold }, twigA: 0.5 },
  },
  alder: {
    winter: { L: BARKS.alder, catkins: { share: 0.1, len: 0.016, ink: INK.pink, tip: INK.gold, a: 0.7 }, cones: { share: 0.1, len: 0.009, ink: BARK, dark: INK.black } },
    spring: { L: BARKS.alder, leaves: { share: 0.4, inks: [INK.bmoss, INK.moss, INK.moss], glint: GLOW }, catkins: { share: 0.18, len: 0.02, ink: INK.gold } },
    summer: { L: BARKS.alder, leaves: { share: 1, inks: [INK.cedar, INK.cedar, INK.bmoss], glint: INK.moss }, cones: { share: 0.04, len: 0.009, ink: INK.moss, dark: INK.bmoss } },
    unlit: { L: BARKS.dark, leaves: { share: 0.8, inks: [INK.black, INK.black, INK.black] } },
    lit: { L: BARKS.alderLit, leaves: { share: 0.3, inks: [INK.lift, CORD, CORD] }, catkins: { share: 0.2, len: 0.018, ink: INK.gold, tip: GLOW }, cones: { share: 0.08, len: 0.009, ink: CORD, dark: INK.deep } },
  },
};
const MOOD_OF = { winter: 'winter', spring: 'spring', summer: 'summer', autumn: 'autumn', unlit: 'moon', lit: 'night', rose: 'night', amber: 'night', far: 'night', blush: 'night', gilt: 'night', low: 'night' };
const dressOf = (kind, look) => DRESS[HABIT[kind].bark][look];
// the largest a tree can be drawn with its whole crown inside a box, and where its foot then stands
const fit = (sk, wide, tall, mid) => { const K = Math.round(Math.min(tall / sk.top, wide / (sk.right - sk.left))); return { K, x: Math.round(mid - ((sk.left + sk.right) / 2) * K) }; };

// One tree on its own ground. W and H are in dots; s is how many canvas pixels make a dot.
function study(canvas, { kind = 'birch', look = 'summer', seed = 7, W = 280, H = 380, s = 1, glow = false } = {}) {
  const u = W / 280, gy = Math.round(H - 22 * u);
  const p = new Plate(W, H), sk = skeleton(kind, seed);
  const { K, x } = sk.stems.length > 1 ? fit(sk, W - 16 * u, Math.min(H * 0.86 * sk.top, gy - 8 * u), W / 2) : { K: Math.round(Math.min(H * 0.86, (gy - 8 * u) / sk.top)), x: Math.round(W / 2) };
  const mood = MOOD[MOOD_OF[look]], r = backdrop(p, W, H, gy, mood, seed, u);
  draw(p, sk, { x, gy, K, ...dressOf(kind, look) });
  floor(p, W, H, gy, mood, r, u);
  if (look === 'autumn') { // what has already come down
    for (let i = 0; i < 260 * u * u; i++) { const a = (r() - 0.5) * 2, lx = x + a * Math.abs(a) * K * 0.46, ly = gy + r() * r() * 14 * u, ink = r() < 0.6 ? INK.gold : INK.bgold; p.dot(lx, ly, ink); p.dot(lx + 1, ly, ink); }
    for (let i = 0; i < 9; i++) p.dot(x + (r() - 0.5) * K * 0.5, gy - r() * K * 0.5, INK.gold);
  }
  p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, Math.max(1, Math.round(3 * u * s)), 0.85);
  return canvas;
}

// A grove at night: far trees as cool lines, a middle row that glows in three lights, three near ones that leave the frame.
// A planting says what stands in the middle row (kind, look, and how tall beside its neighbours), which near ones, and
// what grows under them: [across, height in dots, kind, look, how far forward from the middle row (0) to the near one (1)].
const MID = [['birch', 'lit'], ['clump', 'lit'], ['alder'], ['birch', 'rose'], ['birch', 'lit'], ['clump', 'amber'], ['alder'], ['bent', 'lit']];
const NEAR = [[0.09, 600, 'birch', 'lit'], [0.43, 520, 'clump', 'lit'], [0.9, 660, 'birch', 'lit']];
const PLANTING = {
  first: { mid: MID, near: NEAR, under: [] },
  // every age of tree, and the softer lights: pink and gold as touches in green trees, and whole only in two small ones
  second: {
    mid: [['birch', 'blush'], ['young', 'lit', 0.56], ['alder'], ['clump', 'blush', 0.8], ['young', 'gilt', 0.48], ['clump', 'gilt'], ['young', 'low', 0.66], ['bent', 'lit', 0.9]],
    near: [[0.05, 620, 'birch', 'lit'], [0.27, 290, 'young', 'blush'], [0.95, 540, 'birch', 'gilt']],
    under: [[0.14, 112, 'sapling', 'lit', 0.5], [0.33, 64, 'sapling', 'rose', 0.85], [0.52, 96, 'sapling', 'blush', 0.7], [0.61, 50, 'sapling', 'lit', 0.95], [0.75, 168, 'young', 'blush', 0.4],
      [0.81, 80, 'sapling', 'amber', 0.8], [0.47, 40, 'sapling', 'gilt', 1.15], [0.87, 44, 'sapling', 'lit', 1.2]],
  },
};
function grove(canvas, { W = 1176, H = 420, s = 1, seed = 4, glow = true, over = null, planting = 'first' } = {}) {
  const p = new Plate(W, H), r = rng(seed * 53 + 1), R = (a, b) => a + (b - a) * r(), plan = PLANTING[planting];
  const g1 = H - 104, g2 = H - 64, g3 = H - 24, B = DRESS.birch;
  const under = (from, to) => plan.under.forEach(([fx, K, kind, look, d], i) => { if (d >= from && d < to) draw(p, skeleton(kind, seed * 400 + i), { x: Math.round(fx * W), gy: Math.round(lerp(g2 + 6, g3 + 4, d)), K, ...B[look], haloR: 0.1 }); });
  backdrop(p, W, H, g1, MOOD.night, seed);
  moon(p, W * 0.7, H * 0.2, 30);
  const row = (n, lo, hi, gy, jit, fn) => { const xs = []; for (let i = 0; i < n; i++) xs.push(((i + R(0.15, 0.85)) / n) * W); xs.forEach((x, i) => fn(x, Math.round(R(lo, hi)), gy + Math.round(R(0, jit)), i)); };
  row(17, 120, 175, g1, 5, (x, K, gy, i) => draw(p, skeleton(i % 5 === 3 ? 'clump' : 'birch', seed * 100 + i), { x, gy, K, ...(i % 6 === 2 ? B.farRose : i % 6 === 5 ? B.farAmber : B.far) }));
  p.layer((x, y) => [INK.phos, 0.16 * clamp(1 - Math.abs(y - (g1 - 24)) / 46) * fbm(x / 70 + 2, y / 9) * 2], 0, g1 - 70, W, g1 + 10); // mist between the rows
  p.layer((x, y) => [INK.soil, 1], 0, g1 + 6, W, H);
  p.layer((x, y) => [INK.ground, clamp((y - g1) / (H - g1)) * 0.7 * fbm(x / 30, y / 4) * 2], 0, g1 + 6, W, H);
  row(plan.mid.length, 235, 300, g2, 10, (x, K0, gy, i) => {
    const [kind, look, tall = 1] = plan.mid[i], sk = skeleton(kind, seed * 200 + i), K = Math.round(K0 * tall);
    if (kind === 'alder') return draw(p, sk, { x, gy, K, ...DRESS.alder.unlit, catkins: { share: 0.14, len: 0.016, ink: INK.gold } });
    draw(p, sk, { x, gy, K, ...B[look] });
  });
  p.layer((x, y) => [INK.phos, 0.1 * clamp(1 - Math.abs(y - (g2 - 12)) / 30) * fbm(x / 50 + 9, y / 6) * 2], 0, g2 - 44, W, g2 + 20);
  under(0, 1);
  for (const [fx, K, kind, look] of plan.near) draw(p, skeleton(kind, seed * 300 + Math.round(fx * 100)), { x: Math.round(fx * W), gy: g3 + Math.round(R(0, 10)), K, ...B[look], haloR: 0.06 });
  under(1, 9);
  for (let i = 0; i < W * 1.2; i++) { const x = r() * W, hgt = 1 + r() * 5; p.line(x, g3 + 12 * r(), x + (r() - 0.5) * 3, g3 + 12 * r() - hgt, r() < 0.2 ? INK.phos : CORD, 0.9); }
  for (let i = 0; i < 70; i++) p.dot(r() * W, g1 - 30 + r() * (H - g1 + 20), r() < 0.5 ? GLOW : r() < 0.6 ? INK.gold : INK.pink, 0.9); // sparks in the air
  if (over) over(p, { W, H, g1, g2, g3 }); // what stands in the grove that is not a tree
  p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, 3 * s, 0.8);
  return canvas;
}

// The birch at seven ages on one ground, from a whip to a grown tree, with the softer lights among them.
const AGES = [['sapling', 3, 56, 'lit'], ['sapling', 5, 92, 'blush'], ['young', 2, 138, 'lit'], ['young', 6, 190, 'gilt'], ['birch', 12, 250, 'blush'], ['clump', 3, 300, 'gilt'], ['birch', 7, 344, 'lit']];
function ages(canvas, { W = 1174, H = 380, s = 2, glow = true } = {}) {
  const gy = H - 22, p = new Plate(W, H), r = backdrop(p, W, H, gy, MOOD.night, 6);
  const sks = AGES.map(([kind, seed]) => skeleton(kind, seed)), wide = sks.map((sk, i) => (sk.right - sk.left) * AGES[i][2]);
  const gap = (W - wide.reduce((a, b) => a + b, 0)) / (AGES.length + 1);
  let at = 0;
  sks.forEach((sk, i) => { const K = AGES[i][2]; at += gap; draw(p, sk, { x: Math.round(at - sk.left * K), gy, K, ...DRESS.birch[AGES[i][3]] }); at += wide[i]; });
  floor(p, W, H, gy, MOOD.night, r);
  p.paint(canvas, s);
  if (glow) bloom(canvas, BRIGHT, 3 * s, 0.8);
  return canvas;
}

// The app icon: one lit tree on a rounded tile, the rest of the square left clear. N is the square's side in dots.
// The tile takes the share of the square that the system's icons do. Each size is drawn for itself, with a stouter
// trunk as the dots run out; at 64 dots and under the twigs go and the crown is drawn as a mass. A small one is a
// small drawing, never a large one shrunk.
function icon(canvas, { N = 256, s = 2, kind = 'birch', seed = 7, look = 'lit', glow = true, moonlit = false } = {}) {
  const p = new Plate(N, N), u = N / 256, c = (N - 1) / 2, half = N * 0.402, r = rng(seed * 17 + N), small = N <= 64, tiny = N <= 32;
  const inside = (x, y) => (Math.abs(x - c) / half) ** 5 + (Math.abs(y - c) / half) ** 5 <= 1;
  const top = c - half, gy = Math.round(c + half * 0.78), sk = skeleton(kind, seed), dress = dressOf(kind, look);
  const { K, x } = fit(sk, half * 1.84, gy - top - Math.max(1, 8 * u), c);
  const hx = x + sk.crown.cx * K, hy = gy - sk.crown.cy * K, hr = half * 1.2;
  p.fill(INK.deep);
  if (!tiny) p.layer((px, py) => { const d = Math.hypot(px - hx, py - hy) / hr; return d < 1 ? [CORD, (small ? 0.45 : 0.66) * (1 - d) ** 1.3] : null; }, 0, 0, N, gy); // the air the tree lights
  if (!small) for (let i = 0; i < 46 * Math.min(1, u * 2); i++) p.dot(r() * N, top + r() * half * 1.1, r() < 0.3 ? INK.text : INK.fog);
  if (moonlit) moon(p, c + half * 0.4, c - half * 0.44, Math.max(3, N * 0.13));
  p.layer(() => [INK.soil, 1], 0, gy, N, N);
  if (!tiny) p.layer((px, py) => [INK.phos, 0.5 * (1 - (py - gy) / (c + half - gy)) ** 2 * clamp(1 - Math.abs(px - x) / half)], 0, gy + 1, N, N); // its light on the ground
  draw(p, sk, { x, gy, K, ...dress, stout: clamp(1.4 * Math.sqrt(256 / N), 1.4, 4), haloR: 0.1, mass: small ? 0.7 : 0, ...(small && { halo: null }) });
  p.line(0, gy, N, gy, small ? INK.phos : CORD, small ? 1 : 0.8);
  if (!small) for (let i = 0; i < N * 0.5; i++) { const gx = r() * N, hgt = (1 + r() * 3) * Math.max(0.5, u); p.line(gx, gy, gx + (r() - 0.5) * 3 * u, gy - hgt, r() < 0.2 ? INK.phos : CORD, 0.9); }
  for (let y = 0; y < N; y++) for (let x2 = 0; x2 < N; x2++) {
    const i = y * N + x2;
    if (!inside(x2, y)) p.c[i] = null;
    else if (N >= 64 && !(inside(x2 - 1, y) && inside(x2 + 1, y) && inside(x2, y - 1) && inside(x2, y + 1))) p.c[i] = INK.rule; // a thin edge, so the tile holds on a dark desktop
  }
  p.paint(canvas, s);
  if (glow && !tiny) bloom(canvas, BRIGHT, Math.max(1, Math.round(3 * u * s)), small ? 0.3 : 0.85);
  return canvas;
}

window.GROVE_MADE4 = { study, grove, ages, icon, skeleton, draw, backdrop, floor, moon, fit, bloom, HABIT, DRESS, BARKS, MOOD, BRIGHT, ROSE, PLANTING };
})();
