// Ordered thresholds: which dots are lit for a tone.
//
// The grid of thresholds keeps still and what is drawn moves under it, so a picture that changes
// does not crawl. The way of doing it was learned by reading the shader at doll.systems; the code is ours.

// The n by n grid, n a power of two from 2 to 16, as thresholds strictly between 0 and 1.
export function bayer(n = 8) {
  const bits = Math.log2(n);
  if (!Number.isInteger(bits) || bits < 1 || bits > 4) throw new RangeError(`a grid of 2, 4, 8 or 16, not ${n}`);
  const grid = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    for (let b = 0; b < bits; b++) {
      const xb = (x >> b) & 1, yb = (y >> b) & 1;
      v = (v << 2) | ((xb ^ yb) << 1) | yb;
    }
    grid[y * n + x] = (v + 0.5) / (n * n);
  }
  return grid;
}

// A question to ask of every dot: is it lit, for a tone from 0 to 1?
// `floor` keeps what is nearly dark, dark, and what is nearly light, light: a tone at or under it lights
// nothing, and a tone at or over 1 - floor lights everything.
export function thresholds({ size = 8, floor = 0 } = {}) {
  if (!(floor >= 0 && floor < 0.5)) throw new RangeError(`a floor from 0 to under 0.5, not ${floor}`);
  const grid = bayer(size), mask = size - 1, span = 1 - 2 * floor;
  return (tone, x, y) => tone > floor + span * grid[(y & mask) * size + (x & mask)];
}

// The one most pictures use: 8 by 8, no floor.
export const lit = thresholds();
