// A plate: one ink per dot, or none, painted in layers.
//
// An alpha is not a blend. It is how many of a layer's dots are lit, asked of the still grid of
// thresholds, so mist, glow and distance are all the same trick and every dot stays one whole ink.

import { lit as plain } from './thresholds.js';
import { rgba } from './inks.js';

// The dots of a straight line between two dots, both ends included.
export function line(x0, y0, x1, y1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    out.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
  return out;
}

export class Plate {
  // w by h dots. `lit` is the question asked of each dot (see thresholds.js); leave it out for the plain 8 by 8.
  constructor(w, h, lit = plain) { this.w = w; this.h = h; this.lit = lit; this.c = new Array(w * h).fill(null); }
  fill(col) { this.c.fill(col); return this; }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : null; }
  // One dot of an ink. Off the plate is nothing; an alpha under 1 leaves the dot alone where the grid says dark.
  dot(x, y, col, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (a >= 1 || this.lit(a, x, y)) this.c[y * this.w + x] = col;
  }
  // fn(x, y) gives [ink, alpha] or nothing, for every dot of a box.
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

  // The plate as pixels, each dot `s` pixels square: { width, height, data } with four bytes to a pixel,
  // as a canvas's ImageData holds them. A dot with no ink is clear.
  pixels(s = 1) {
    const { w, h } = this, width = w * s, height = h * s, px = new Uint32Array(width * height);
    for (let y = 0; y < h; y++) {
      const row = y * s * width;
      for (let x = 0; x < w; x++) { const col = this.c[y * w + x]; if (col) px.fill(rgba(col), row + x * s, row + x * s + s); }
      for (let v = 1; v < s; v++) px.copyWithin(row + v * width, row, row + width);
    }
    return { width, height, data: new Uint8ClampedArray(px.buffer) };
  }

  // Onto a canvas, each dot `s` pixels square. One putImageData at a dot per pixel, then one scaled copy:
  // a few draw calls, not one per dot. The small canvas is kept per size, so a moving piece makes no new one each frame.
  paint(canvas, s = 1) {
    const { w, h } = this, key = `${w}x${h}`;
    let sc = SCRATCH.get(key);
    if (!sc) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const img = new ImageData(w, h);
      sc = { g: cv.getContext('2d'), cv, img, px: new Uint32Array(img.data.buffer) };
      SCRATCH.set(key, sc);
    }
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
