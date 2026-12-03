// Inks: colours as the plate keeps them, and whether two of them can be read against each other.

// '#rrggbb' or 'rgb(r, g, b)' as [r, g, b], each 0 to 255.
export function rgb(col) {
  if (col[0] === '#') {
    if (!/^#[0-9a-f]{6}$/i.test(col)) throw new RangeError(`an ink as #rrggbb, not ${col}`);
    return [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
  }
  const parts = col.match(/\d+/g);
  if (!parts || parts.length < 3) throw new RangeError(`an ink as #rrggbb or rgb(r, g, b), not ${col}`);
  return parts.slice(0, 3).map(Number);
}

// The same as one little-endian RGBA word, fully opaque, remembered: what a canvas's pixels are made of.
const WORDS = new Map();
export function rgba(col) {
  let word = WORDS.get(col);
  if (word === undefined) {
    const [r, g, b] = rgb(col);
    word = (255 << 24 | b << 16 | g << 8 | r) >>> 0;
    WORDS.set(col, word);
  }
  return word;
}

// How much light an ink gives, 0 to 1 (WCAG 2 relative luminance).
export function luminance(col) {
  const [r, g, b] = rgb(col).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The WCAG 2 contrast of two inks, 1 to 21. Text wants 4.5 or more.
export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Which of the four seasons a date falls in, north or south of the line: 0 spring, 1 summer, 2 autumn, 3 winter.
// March to May is the northern spring, and so on round.
export function season(date = new Date(), { south = false } = {}) {
  const north = Math.floor(((date.getMonth() + 10) % 12) / 3);
  return south ? (north + 2) % 4 : north;
}
