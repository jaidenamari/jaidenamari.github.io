// A small forest spirit: a round body with sticky stalks, each ending in a drop.
//
// It is drawn from the side, sitting on a floor seen from a little above. The stalks that reach the floor
// stick to it. When the spirit sets off, the stuck stalks hold it back; it strains, they stretch thin, bead
// and let go one at a time, and it lurches on. Nothing here is drawn from a film or a photograph: what was
// looked at, and what was taken from each, is in the study's page.
//
// One spirit is plain data. `step` moves it on by a moment; `draw` puts it on a plate.

import { rng, hash, noise, clamp, lerp } from '../../src/noise.js'; // this file alone, so a page that wants only spirits brings three files
import { INK, GLOW, CORD } from '../../examples/grove-inks.js';

// body: the ink it is made of. lit and through: the light that comes through it, and how much. rim: its lit
// side. fuzz: a bristly outline that turns as it rolls. core: a heart of another ink, seen through it.
export const LOOKS = {
  coal: { body: INK.black, edge: INK.lift, lit: CORD, through: 0, rim: INK.phos, shine: GLOW, eye: INK.text, pupil: INK.black, thread: CORD, bead: INK.phos, drop: GLOW, air: INK.phos, fuzz: true },
  clear: { body: INK.bphos, edge: CORD, lit: INK.phos, through: 0.85, rim: GLOW, shine: INK.paper, eye: INK.black, pupil: INK.text, thread: CORD, bead: INK.phos, drop: GLOW, air: INK.phos },
  milky: { body: INK.fog, edge: INK.fog, lit: INK.text, through: 0.9, rim: INK.paper, shine: INK.paper, eye: INK.black, pupil: INK.text, thread: INK.fog, bead: INK.dim, drop: INK.paper, air: INK.text },
  amber: { body: INK.bgold, edge: INK.bgold, lit: INK.gold, through: 0.85, rim: INK.gold, shine: INK.paper, eye: INK.black, pupil: INK.text, thread: INK.bgold, bead: INK.gold, drop: INK.gold, air: INK.gold },
  dew: { body: INK.bphos, edge: CORD, lit: INK.phos, through: 0.55, rim: GLOW, shine: INK.paper, eye: INK.black, pupil: INK.text, thread: CORD, bead: INK.pink, drop: INK.pink, air: INK.pink, core: INK.pink },
};

const dirx = Math.cos, diry = Math.sin, TAU = Math.PI * 2;
const SQUAT = 0.45; // the floor is seen from a little above: going away from us counts for less than going across

// A spirit standing at (x, y) on the floor of a world. A world is { x0, x1, y0, y1, size(y), blocks, drops, spirits }.
// A world may also be shy, 0 to 1: how often its spirits choose a tree to hide behind over anything else. And it
// may have somebody to watch, { x, x0, x1 }: where they stand and how far they see. A shy one then keeps to the
// trees in their sight, never the one they stand at, and looks out from the side that faces them.
// About two in three have eyes, by their seed, unless it is said.
export function spirit(world, { seed = 1, x, y, look = 'coal', eyes = hash(seed, 91) < 0.65 } = {}) {
  const r = rng(seed * 977 + 13), size = world.size(y), n = size < 2.5 ? 4 : size < 4.5 ? 5 : size < 9 ? 7 : 10;
  const sp = {
    seed, look, eyes, x, y, vx: 0, vy: 0, turn: r() * TAU, r: size, rnd: r,
    mood: 'sit', until: 0.5 + r() * 3, aim: null, speed: 0, effort: 0, lean: 0, gaze: 0, open: 1, blink: 2 + r() * 4, sat: 0,
    friend: null, met: 0, wide: 0, then: 0, peek: 0, cover: null, px: 0, py: 0, pinned: 0,
    stalks: [],
  };
  for (let i = 0; i < n; i++) {
    sp.stalks.push({ at: ((i + 0.15 + 0.7 * r()) / n) * TAU, len: 0.6 + 1.1 * r(), snap: 1.6 + 0.9 * r(), fat: r() < 0.4, stuck: false, to: null, ox: 0, oy: 0, ax: 0, ay: 0, tx: x, ty: y - size, wet: 0, pull: 0 });
  }
  return sp;
}

// How far a trunk keeps a body of radius R off its middle, and how far back a body must be to be behind it.
const off = (b, R) => b.w / 2 + R + 1;
const behind = (b, R) => off(b, R) * SQUAT + 1.5;

// The trees a shy one would hide behind: wide enough to cover most of half of it at the size it is there, with
// room behind, not next to the tree another hides behind, and, when somebody is watched, in their sight and not
// the tree they stand at.
function covers(sp, world) {
  const w = world.watch;
  return world.blocks.filter((b) => {
    const R = world.size(b.y);
    return b.w >= 0.7 * R && b.y - behind(b, R) >= world.y0
      && (!w || (Math.abs(b.x - w.x) > b.w + 6 * R && b.x > w.x0 && b.x < w.x1))
      && !(world.spirits || []).some((o) => o !== sp && o.cover && Math.abs(o.cover.x - b.x) < 5 * R);
  });
}
// Whether the tree it chose still hides it from the one it watches, and from the side it looks out of.
const suits = (sp, world) => {
  const w = world.watch, b = sp.cover;
  return !w || (Math.abs(b.x - w.x) > b.w + 6 * sp.r && b.x > w.x0 && b.x < w.x1 && (w.x < b.x ? -1 : 1) === (sp.peek || sp.then));
};
// Off to behind a tree, to look out from one side of it: the side that faces whoever is watched, else either.
function hide(sp, world, b, R = sp.r) {
  const r = sp.rnd, w = world.watch;
  sp.mood = 'roll'; sp.until = 30; sp.cover = b;
  sp.speed = 1.8 + 1.4 * r(); sp.then = w ? (w.x < b.x ? -1 : 1) : r() < 0.5 ? -1 : 1;
  sp.aim = [clamp(b.x + sp.then * (b.w / 2), world.x0, world.x1), b.y - behind(b, R)];
}

// Put one behind a tree at once, looking out, as though it had been there a while: for a world first seen with
// its shy ones already hidden. False when no tree will do.
export function tuck(sp, world) {
  const fit = covers(sp, world); if (!fit.length) return false;
  const b = fit[Math.floor(sp.rnd() * fit.length)]; hide(sp, world, b, world.size(b.y));
  sp.x = sp.aim[0]; sp.y = sp.aim[1]; sp.vx = sp.vy = 0; sp.r = world.size(sp.y);
  for (const s of sp.stalks) { s.stuck = false; s.to = null; s.wet = 0; s.tx = sp.x; s.ty = sp.y - sp.r; }
  return true;
}

// What it does next, chosen by its own seed. Mostly it sits. It never keeps to a plan for long.
function choose(sp, world) {
  const r = sp.rnd, roll = r(), R = sp.r;
  const within = (ax, ay) => { // a place on the floor, and not inside a tree
    for (const b of world.blocks) if (Math.abs(ay - b.y) / SQUAT < off(b, R) + 1 && Math.abs(ax - b.x) < off(b, R) + 1) ax = b.x + (ax < b.x ? -1 : 1) * (off(b, R) + 1);
    return [clamp(ax, world.x0, world.x1), clamp(ay, world.y0, world.y1)];
  };
  sp.then = 0; sp.peek = 0; sp.friend = null; sp.cover = null;
  if (world.shy && r() < world.shy) { // a shy one keeps to the trees: mostly the nearest that will do, now and then the next
    const fit = covers(sp, world).sort((a, b) => Math.abs(a.x - sp.x) - Math.abs(b.x - sp.x)), b = fit[Math.floor(r() ** 3 * Math.min(3, fit.length))];
    if (b) return hide(sp, world, b, world.size(b.y));
  }
  if (sp.mood !== 'sit' && roll < 0.6) { sp.mood = 'sit'; sp.until = 0.6 + r() * r() * 9; sp.aim = null; return; }
  if (roll < 0.3) { // shift: a body's width or so, and stay
    sp.mood = 'shift'; sp.speed = 0.5 + 0.5 * r();
    sp.aim = within(sp.x + (r() - 0.5) * 5 * R, sp.y + (r() - 0.5) * 1.6 * R); sp.until = 4;
    return;
  }
  const fancy = r(), others = (world.spirits || []).filter((o) => o !== sp), trunks = world.blocks.filter((b) => b.y - behind(b, R) >= world.y0);
  sp.mood = 'roll'; sp.until = 30;
  if (fancy < 0.22 && others.length) { // goes to see somebody, where they were when it thought of it
    const o = others[Math.floor(r() * others.length)];
    sp.speed = 1.5 + 1.2 * r(); sp.met = 0;
    sp.aim = within(o.x + (sp.x < o.x ? -1 : 1) * (o.r + R + 1), o.y);
    return;
  }
  if (fancy < 0.45 && trunks.length) return hide(sp, world, trunks[Math.floor(r() * trunks.length)]); // goes behind a tree, and looks out from one side of it
  const far = (3 + r() * r() * 34) * R, way = r() * TAU, dart = r() < 0.12;
  sp.speed = dart ? 4.6 : 1.5 + 1.6 * r();
  sp.aim = within(sp.x + dirx(way) * far, sp.y + diry(way) * far * SQUAT);
}

// One moment of dt seconds, at time t.
export function step(sp, world, dt, t) {
  const r = sp.rnd;
  sp.r = world.size(sp.y);
  const R = sp.r, cx = sp.x, cy = sp.y - R;

  // the others: which is nearest, and how wide the gap between the two bodies
  let near = null, gap = Infinity;
  for (const o of world.spirits || []) {
    if (o === sp) continue;
    const d = Math.hypot(o.x - sp.x, (o.y - sp.y) / SQUAT) - o.r - R;
    if (d < gap) { gap = d; near = o; }
  }
  sp.met -= dt; sp.wide -= dt;
  if (near && gap < 1 + 0.5 * R && sp.met <= 0 && sp.mood !== 'meet') { // somebody is here: it stops and looks, and is not so curious again for a while
    sp.mood = 'meet'; sp.aim = null; sp.then = 0; sp.peek = 0; sp.cover = null; sp.friend = near; sp.sat = 0; sp.wide = 0.5;
    sp.until = 1.2 + 2.5 * r(); sp.met = sp.until + 5 + 9 * r();
  }
  if (near && sp.sat > 3.5 && gap < R + 2 && Math.hypot(near.vx, near.vy) > 0.3 * near.r) { sp.sat = 0; sp.wide = 0.5; } // woken by one going by

  // what it wants. A shy one whose tree no longer hides it from the one it watches does not stay long.
  sp.until -= dt;
  if (sp.cover && sp.until > 3 && !suits(sp, world)) sp.until = 0.8 + 2.2 * r();
  if (sp.mood === 'sit') { sp.sat += dt; if (sp.until <= 0) choose(sp, world); } else sp.sat = 0;
  if (sp.mood === 'meet' && sp.until <= 0) choose(sp, world);
  let wx = 0, wy = 0;
  if (sp.aim) {
    const dx = sp.aim[0] - sp.x, dy = (sp.aim[1] - sp.y) / SQUAT, d = Math.hypot(dx, dy);
    if (d < 0.6 * R && sp.then) { sp.mood = 'sit'; sp.aim = null; sp.until = (6 + 10 * r()) * (world.shy ? 3 : 1); sp.peek = sp.then; sp.then = 0; } // behind its tree: it stays, and watches
    else if (d < 0.6 * R || sp.until <= 0) choose(sp, world);
    else {
      const go = sp.speed * R * (1 + sp.effort);
      wx = (dx / d) * go; wy = (dy / d) * go * SQUAT;
      if (sp.mood === 'roll' && !sp.then && r() < dt * 0.1) choose(sp, world);     // stops dead, or veers, for no reason; not on its way to hide
    }
  }

  // the stalks: stuck ones hold it back, and let go when pulled too far; free ones trail after and reach for the
  // floor, for a tree beside it, or for somebody it has met. One stuck to another spirit pulls on them both.
  let hx = sp.px, hy = sp.py, held = 0;
  sp.px = sp.py = 0;
  const droop = sp.mood === 'sit' ? clamp(sp.sat / 1.5) : 0, friend = sp.mood === 'meet' ? sp.friend : null;
  sp.stalks.forEach((s, i) => {
    const a = s.at + sp.turn, L = Math.max(1.6, s.len * R), bx = cx + R * dirx(a), by = cy + R * diry(a);
    s.wet -= dt;
    if (s.stuck) {
      if (s.to) { s.ax = s.to.x + s.ox; s.ay = s.to.y + s.oy; }
      const dx = s.ax - bx, dy = s.ay - by, d = Math.hypot(dx, dy) || 1e-6, stretch = d / L;
      s.pull = stretch;
      if (stretch > s.snap) { // lets go, and what was pulled out of it lies where it fell: a drop, and a bead or two toward the body
        const fx = s.to ? (bx + s.ax) / 2 : s.ax, fy = s.to ? Math.max(sp.y, s.to.y) : s.ay, ink = LOOKS[sp.look].drop;
        s.stuck = false; s.to = null; s.wet = 0.35 + 0.8 * r(); s.tx = s.ax; s.ty = s.ay;
        world.drops.push({ x: fx, y: fy, age: 0, life: 2.5 + 6 * r(), ink });
        if (R >= 3) for (const u of [0.3, 0.55]) world.drops.push({ x: lerp(fx, sp.x, u), y: lerp(fy, sp.y, u), age: 0, life: 1 + 2.5 * r(), ink: LOOKS[sp.look].bead });
        while (world.drops.length > 600) world.drops.shift();
      } else if (stretch > 1) {
        const e = (stretch - 1) * 2.6 * R, ex = (dx / d) * e, ey = (dy / d) * e * SQUAT;
        hx += ex; hy += ey; held++;
        if (s.to) { s.to.px -= ex * 0.5; s.to.py -= ey * 0.5; }
      }
      return;
    }
    s.pull = 0;
    const sway = (noise(t * 0.7 + i * 7.3, sp.seed * 3.1) - 0.5) * 0.9;
    const low = diry(a) > -0.5 ? droop * 0.9 * R : 0;
    let gx = cx + (R + 0.8 * L) * dirx(a + sway * 0.5), gy = cy + (R + 0.8 * L) * diry(a + sway * 0.5) + 0.4 * L + low; // its drop weighs it down
    if (friend) { // a stalk on that side reaches over, if it is long enough
      const ox = friend.x - cx, oy = friend.y - friend.r - cy, od = Math.hypot(ox, oy) || 1, px = friend.x - (ox / od) * friend.r, py = friend.y - friend.r - (oy / od) * friend.r;
      if ((dirx(a) * ox + diry(a) * oy) / od > 0.5 && Math.hypot(px - bx, py - by) < 1.2 * L) { gx = px + (ox / od) * 1.5; gy = py + (oy / od) * 1.5 + sway * 2; }
    }
    const k = 1 - Math.exp(-dt * 7);
    s.tx += (gx - s.tx) * k; s.ty += (gy - s.ty) * k;
    if (s.wet > 0) return;
    if (near && Math.abs(near.y - sp.y) < (R + near.r) * SQUAT) { // it touches somebody: stuck to them, and goes where they go
      const ex = s.tx - near.x, ey = s.ty - (near.y - near.r), ed = Math.hypot(ex, ey) || 1;
      if (ed <= near.r + 0.5) { s.stuck = true; s.to = near; s.ox = (ex / ed) * near.r; s.oy = (ey / ed) * near.r - near.r; s.ax = near.x + s.ox; s.ay = near.y + s.oy; return; }
    }
    for (const b of world.blocks) { // it touches the tree it is beside: stuck to the bark
      if (Math.abs(sp.y - b.y) < off(b, R) * SQUAT && Math.abs(s.tx - b.x) <= b.w / 2 + 0.5 && s.ty < sp.y - 1.5) { s.stuck = true; s.ax = b.x + Math.sign(sp.x - b.x) * (b.w / 2); s.ay = s.ty; return; }
    }
    if (gy >= sp.y - 0.5 && s.ty >= sp.y - 1.5) { // it reaches the floor: stuck
      s.stuck = true; s.ax = clamp(s.tx, sp.x - 2.6 * R, sp.x + 2.6 * R); s.ay = sp.y + (r() - 0.5) * 0.5 * R;
    }
  });

  // held back, it strains, and the strain is what tears it free. Only the pull against its way counts; with
  // nowhere to go, the stalks it left stretched draw it back a little.
  const want = Math.hypot(wx, wy), k = 1 - Math.exp(-dt * 6);
  let tx = 0, ty = 0;
  if (want > 0) {
    const ux = wx / want, uy = wy / want, net = Math.max(0, want - Math.max(0, -(hx * ux + hy * uy)));
    tx = ux * net; ty = uy * net;
  } else {
    const back = Math.hypot(hx, hy), f = back > 0.4 * R ? (0.4 * R) / back : 1;
    tx = hx * f; ty = hy * f;
  }
  sp.vx += (tx - sp.vx) * k; sp.vy += (ty - sp.vy) * k;
  const going = Math.hypot(sp.vx, sp.vy);
  if (want > 0 && going < 0.35 * sp.speed * R) sp.effort = Math.min(3, sp.effort + dt * 1.6);
  else sp.effort = Math.max(0, sp.effort - dt * 2.5);
  sp.lean += ((want > 0 ? clamp(sp.effort, 0, 1) * Math.sign(wx) : 0) - sp.lean) * k;

  sp.x = clamp(sp.x + sp.vx * dt, world.x0, world.x1);
  sp.y = clamp(sp.y + sp.vy * dt, world.y0, world.y1);
  if (near && gap < 0) { // two cannot be in one place: each gives way, the smaller more
    const dx = sp.x - near.x || (sp.seed > near.seed ? 0.01 : -0.01), dy = (sp.y - near.y) / SQUAT, d = Math.hypot(dx, dy), give = -gap * (near.r / (near.r + R));
    sp.x = clamp(sp.x + (dx / d) * give, world.x0, world.x1); sp.y = clamp(sp.y + (dy / d) * give * SQUAT, world.y0, world.y1);
  }
  for (const b of world.blocks) { // a tree in the way: it is put off it by the nearer edge, and if it wants past it goes round
    const dx = sp.x - b.x, dy = (sp.y - b.y) / SQUAT, reach = off(b, R);
    if (Math.abs(dy) >= reach || Math.abs(dx) >= reach) continue;
    const out = b.y + (dy < 0 ? -reach : reach) * SQUAT, pace = dt * Math.max(2, sp.speed * R);
    const ax = sp.aim ? sp.aim[0] - b.x : 0, ay = sp.aim ? sp.aim[1] - b.y : 0; // where it is going, from the tree
    if (Math.abs(dx) >= Math.abs(dy) || out < world.y0 || out > world.y1) { // at its side: round by the front or the back, the one its aim is past, else the nearer, if there is room
      sp.x = b.x + (dx < 0 ? -reach : reach);
      if (want > 0 && wx * dx < 0) {
        const front = b.y + reach * SQUAT < world.y1, back = b.y - reach * SQUAT > world.y0, to = Math.abs(ay) >= reach * SQUAT ? Math.sign(ay) : 0;
        const way = to > 0 && front ? 1 : to < 0 && back ? -1 : dy >= 0 ? (front ? 1 : -1) : (back ? -1 : 1);
        sp.y = clamp(sp.y + way * pace * SQUAT, world.y0, world.y1);
      }
    } else { // before or behind it: round by the side its aim is past, else the nearer
      sp.y = out;
      if (want > 0 && wy * dy < 0) sp.x = clamp(sp.x + (Math.abs(ax) >= reach ? Math.sign(ax) : dx < 0 ? -1 : 1) * pace, world.x0, world.x1);
    }
  }
  sp.turn += (sp.vx * dt) / Math.max(1.2, R); // it rolls: across the floor a turn is a turn
  if (!sp.aim || !(Math.hypot(sp.x - sp.mx, (sp.y - sp.my) / SQUAT) <= 0.5 * R)) { sp.mx = sp.x; sp.my = sp.y; sp.pinned = 0; } // getting somewhere, or not trying to
  else if ((sp.pinned += dt) > 4) { sp.then = 0; sp.mx = NaN; choose(sp, world); } // it cannot get there: it gives up, and thinks of something else

  // eyes: where it is going, or out from behind its tree, or at whoever is near; shut when it has sat a while
  // in the open; a blink now and then; wide for a moment when somebody turns up
  const at = going > 0.3 * R ? Math.sign(sp.vx) : sp.peek || (near && gap < 5 * R + 4 && Math.abs(near.x - sp.x) > 1 ? Math.sign(near.x - sp.x) : 0);
  sp.gaze += (at - sp.gaze) * k;
  sp.blink -= dt;
  if (sp.blink < -0.12) sp.blink = 1.5 + 5 * r();
  sp.open = (sp.sat > 3.5 && !sp.peek) || sp.blink < 0 ? 0 : 1;
  return held;
}

// A thread from b to t that leaves the body toward q and bends on from there: as many of its dots lit as it is thick.
function thread(p, bx, by, qx, qy, tx, ty, ink, a, wide) {
  const n = Math.max(2, Math.ceil((Math.hypot(qx - bx, qy - by) + Math.hypot(tx - qx, ty - qy)) * 1.5));
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u, x = v * v * bx + 2 * u * v * qx + u * u * tx, y = v * v * by + 2 * u * v * qy + u * u * ty;
    p.dot(x, y, ink, a);
    if (wide && (u < 0.3 || u > 0.88)) { p.dot(x + 1, y, ink, a); p.dot(x, y + 1, ink, a); } // a thick thread necks in the middle
  }
}

// The spirit on a plate. The body keeps to whole dots, so a small one is the same shape wherever it stands.
export function draw(p, sp, t = 0) {
  const k = LOOKS[sp.look], R = sp.r, cx = Math.round(sp.x), cy = Math.round(sp.y - R), big = R >= 6, small = R < 4.5;
  const squash = small ? 1 : 1 + 0.1 * clamp(sp.effort, 0, 1), lean = small ? 0 : sp.lean * 0.5, edge = R + (small ? 0.4 : 0.15);
  const x0 = Math.floor(cx - R * squash - 4), y0 = Math.floor(cy - R - 4), x1 = Math.ceil(cx + R * squash + 5), y1 = Math.ceil(cy + R + 5);
  const from = (x, y) => { const dx = (x - cx - lean) / squash, dy = (y - cy) * squash; return [dx, dy, Math.hypot(dx, dy)]; };

  // the air it lights, and a little dark kept clear about it so it stands off whatever is behind
  if (R >= 3) {
    const HR = R * 2.4 + 2;
    p.layer((x, y) => { const d = Math.hypot(x - cx, y - cy); return d > R && d < HR ? [k.air, 0.16 * (1 - (d - R) / (HR - R)) ** 2] : null; }, Math.floor(cx - HR), Math.floor(cy - HR), Math.ceil(cx + HR) + 1, Math.ceil(cy + HR) + 1);
  }
  p.layer((x, y) => (from(x, y)[2] <= edge + 1.2 ? [INK.deep, 1] : null), x0, y0, x1, y1);

  // stalks, under the body: a free one stands out and bows over under its drop; a stuck one is pulled straight
  const tips = [];
  for (const s of sp.stalks) {
    const a = s.at + sp.turn, L = Math.max(1.6, s.len * R), bx = cx + (R - 0.5) * dirx(a), by = cy + (R - 0.5) * diry(a);
    if (s.stuck) {
      const thin = clamp((s.pull - 1) / (s.snap - 1)), tight = Math.sqrt(thin), slack = clamp(1 - s.pull);
      const qx = lerp(bx + 0.45 * L * dirx(a), (bx + s.ax) / 2, tight), qy = lerp(by + 0.45 * L * diry(a), (by + s.ay) / 2, tight) + slack * 0.4 * L;
      thread(p, bx, by, qx, qy, s.ax, s.ay, k.thread, lerp(0.95, 0.4, thin), big);
      if (s.pull > 1.3 && s.pull * L >= 4) for (const u of [0.4, 0.72]) p.dot(lerp(bx, s.ax, u), lerp(by, s.ay, u), k.bead); // pulled thin, it beads
      tips.push([s.ax, s.ay, k.bead, false, s.fat]);
    } else {
      thread(p, bx, by, bx + 0.7 * L * dirx(a), by + 0.7 * L * diry(a), s.tx, s.ty, k.thread, 0.92, big);
      tips.push([s.tx, s.ty, k.drop, true, s.fat]);
    }
  }

  // the body. n is how far a dot faces the light, which is up and to the left.
  const band = Math.max(1.1, 0.2 * R), spikes = Math.max(6, Math.round((TAU * R) / 1.7));
  const heartY = Math.round(0.32 * R), heartR = Math.max(0.8, 0.34 * R); // the heart sits low, under the eyes
  p.layer((x, y) => {
    const [dx, dy, d] = from(x, y), n = d ? (-dx - dy) / (d * Math.SQRT2) : 0;
    if (d > edge) { // bristles, which go round with it
      if (!k.fuzz || d > edge + 1.2) return null;
      const spike = Math.floor((((Math.atan2(dy, dx) - sp.turn) / TAU) % 1 + 1) % 1 * spikes);
      return hash(spike, sp.seed) > 0.5 ? (n > 0.1 ? [k.rim, 0.55] : [k.edge, 1]) : null;
    }
    if (k.core) {
      const h = Math.hypot(dx, dy - heartY);
      if (h <= heartR) return R >= 6 && h > heartR - 1.2 && !p.lit(0.5, x, y) ? [k.body, 1] : [k.core, 1];
    }
    if (small) { // too few dots for shading: two whole inks, the lit one where the light is
      const side = d > R * 0.5 ? n : 0;
      if (k.through) return [side < -0.35 ? k.body : k.lit, 1];
      return [side > 0.35 ? k.rim : k.body, 1];
    }
    if (d > R - band) return n > 0.15 ? [k.rim, 0.5 + 0.5 * n] : [k.edge, 1];
    if (!k.through) return [k.body, 1];
    return p.lit(k.through * clamp(0.12 + 0.88 * (0.5 - 0.5 * n) * (d / R) ** 1.3), x, y) ? [k.lit, 1] : [k.body, 1]; // light goes through a drop and gathers on its far side
  }, x0, y0, x1, y1);
  if (R >= 2.5) { // where the light sits on it
    const sx = cx - Math.round(0.38 * R), sy = cy - Math.round(0.42 * R);
    if (R >= 12) p.disc(sx, sy, Math.round(R * 0.09), k.shine); else p.dot(sx, sy, k.shine);
    if (big) p.dot(sx + Math.round(R * 0.2), sy - Math.round(R * 0.09), k.shine, 0.7);
  }

  // eyes, for those that have them: a dot wider for a moment when somebody turns up
  if (sp.eyes && R >= 1.8) {
    const ex = Math.max(1, Math.round(R * 0.36)), ey = Math.round(-0.1 * R), er = R < 5 ? 0 : Math.round(R * 0.17) + (sp.wide > 0 ? 1 : 0);
    const lx = R < 3 ? 0 : Math.round(sp.gaze * Math.max(1, 0.2 * R));
    for (const side of [-1, 1]) {
      const x = cx + lx + side * ex, y = cy + ey;
      if (sp.open) {
        p.disc(x, y, er, k.eye);
        if (er >= 3) p.disc(x + Math.round(sp.gaze * 2), y, er - 2, k.pupil);
      } else if (er) p.line(x - er, y, x + er, y, k.eye, 0.9);
    }
  }

  // the drop at the end of each stalk
  for (const [x, y, ink, free, fat] of tips) {
    const px = Math.round(x), py = Math.round(y);
    if (R >= 12) { p.disc(px, py, free && fat ? 2 : 1, ink); if (free && fat) p.dot(px - 1, py - 1, k.shine); } else if (R >= 4 && free && fat) p.disc(px, py, 1, ink);
    else p.dot(px, py, ink);
  }
}

// The drops a world's spirits have left behind them, drying.
export function drops(p, world, dt) {
  for (let i = world.drops.length - 1; i >= 0; i--) {
    const d = world.drops[i];
    d.age += dt;
    if (d.age >= d.life) world.drops.splice(i, 1); else p.dot(d.x, d.y, d.ink, 0.95 * (1 - d.age / d.life));
  }
}
