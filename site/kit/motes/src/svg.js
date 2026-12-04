// A plate as an SVG: one path to an ink, made of runs along each row. Sharp at any size, and small.

const escape = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// The runs of each ink: a Map from ink to [x, y, length], row by row.
export function runs(plate) {
  const out = new Map();
  for (let y = 0; y < plate.h; y++) {
    for (let x = 0; x < plate.w;) {
      const col = plate.c[y * plate.w + x];
      let end = x + 1;
      while (end < plate.w && plate.c[y * plate.w + end] === col) end++;
      if (col) { if (!out.has(col)) out.set(col, []); out.get(col).push([x, y, end - x]); }
      x = end;
    }
  }
  return out;
}

// `s` is how many pixels a dot is shown at; the drawing itself is in dots. A title makes it an image with a name.
// With none it is decoration: an image nobody named is worse than no image to someone listening to the page.
export function svg(plate, { s = 1, title = '' } = {}) {
  const paths = [...runs(plate)].map(([col, list]) =>
    `<path fill="${escape(col)}" d="${list.map(([x, y, n]) => `M${x} ${y}h${n}v1h${-n}z`).join('')}"/>`).join('');
  const name = title ? `role="img"><title>${escape(title)}</title>` : 'aria-hidden="true">';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${plate.w * s}" height="${plate.h * s}" viewBox="0 0 ${plate.w} ${plate.h}" ` +
    `shape-rendering="crispEdges" ${name}${paths}</svg>`;
}
