// The dither page. A picture, or the moon, is read as a tone at every dot, and each dot is given one whole ink.
// All of it happens here in the page. Nothing is sent and nothing is stored; index.html tells the browser so.
// The drawing is motes' (site/kit/motes/src): a plate of dots and a still grid of thresholds.
import { Plate } from '/kit/motes/src/plate.js';
import { thresholds } from '/kit/motes/src/thresholds.js';
import { hash, fbm, clamp } from '/kit/motes/src/noise.js';
import { svg } from '/kit/motes/src/svg.js';

const $ = (id) => document.getElementById(id);
const dots = $('dots'), stage = $('stage'), said = $('said'), across = $('across'), scale = $('scale');
const MOST = 16e6; // pixels in a saved picture: more than this and some phones give back a blank canvas

// Inks, darkest first. The grove's own, and two plainer sets.
const SETS = {
  dusk: ['#0b0f0a', '#2c4128', '#7fd6c0', '#b8f0c8'],
  moss: ['#0b0f0a', '#2c4128', '#a9c58a', '#dcd4c1'],
  ember: ['#0b0f0a', '#4a3a1c', '#e3b15c', '#f1ebdd'],
  bone: ['#0b0f0a', '#5f6e5a', '#afa994', '#dcd4c1'],
  paper: ['#302b23', '#3a5730', '#afa994', '#f1ebdd'],
};
const WHICH = { 2: [0, 3], 3: [0, 2, 3], 4: [0, 1, 2, 3] }; // with fewer than four, the ends are kept
const NTH = ['the darkest', 'the second', 'the third', 'the lightest'];

// ---------------------------------------------------------------- what is drawn: a tone from 0 to 1 at every dot
// A source is asked for the picture at a width in dots, and makes it at that size for itself.

function moon(w) {
  const h = w, tone = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w - 0.5, v = (y + 0.5) / h - 0.5, d = Math.hypot(u, v) / 0.36;
    if (d < 1) { // a ball lit from the upper left, with seas
      const nx = u / 0.36, ny = v / 0.36, nz = Math.sqrt(1 - d * d);
      const sun = clamp(-0.34 * nx - 0.3 * ny + 0.89 * nz), seas = fbm(u * 9 + 3, v * 9 + 9);
      tone[y * w + x] = clamp(0.06 + sun * (0.38 + 0.75 * seas));
    } else tone[y * w + x] = hash(x, y) > 0.996 ? 0.9 : 0.03 + 0.26 * Math.exp(-(d - 1) * 9); // a few stars, and a glow near the rim
  }
  return { w, h, tone, clear: null };
}

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
// Half the size, as often as asked: a big photograph is averaged down into its dots, not sampled here and there.
function halved(from, w, h, until) {
  while (w > until) {
    w = Math.ceil(w / 2); h = Math.ceil(h / 2);
    const cv = sheet(w, h), g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); from = cv;
  }
  return { from, w, h };
}
function picture(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) throw new RangeError('a picture with no size');
  // Kept as a canvas of our own, no wider than is ever needed; what was decoded from the file is let go after.
  let base = halved(img, iw, ih, 2 * +across.max);
  if (base.from === img) { base = { from: sheet(iw, ih), w: iw, h: ih }; base.from.getContext('2d').drawImage(img, 0, 0); }
  return (w) => {
    const h = Math.max(1, Math.round(w * ih / iw)), near = halved(base.from, base.w, base.h, 2 * w);
    const g = sheet(w, h).getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(near.from, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data, tone = new Float32Array(w * h), clear = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      clear[i] = px[4 * i + 3] < 128; // what was see-through stays so
      tone[i] = (0.2126 * px[4 * i] + 0.7152 * px[4 * i + 1] + 0.0722 * px[4 * i + 2]) / 255;
    }
    return { w, h, tone, clear };
  };
}

async function opened(file) {
  if (self.createImageBitmap) try { return await createImageBitmap(file); } catch { /* the older way may still read it */ }
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); return img; } finally { URL.revokeObjectURL(url); }
}
async function take(file) {
  if (!file) return;
  try {
    const img = await opened(file);
    source = picture(img); if (img.close) img.close();
    said.textContent = ''; draw();
  } catch { said.textContent = 'This browser could not read that as a picture.'; }
}

// ---------------------------------------------------------------- the inks
const inks = $('inks'), set = $('set'), count = $('count');
const wells = NTH.map((name) => { const i = document.createElement('input'); i.type = 'color'; i.setAttribute('aria-label', `Ink, ${name}`); inks.append(i); return i; });
for (const name of [...Object.keys(SETS), 'your own']) set.add(new Option(name, name));
const pour = () => { const s = SETS[set.value]; if (s) wells.forEach((well, i) => { well.value = s[i]; }); };
const chosen = () => { const use = WHICH[count.value]; wells.forEach((well, i) => { well.hidden = !use.includes(i); }); return use.map((i) => wells[i].value); };

// ---------------------------------------------------------------- drawing
let source = moon, seen = null, plate = null, due = 0;

function draw() {
  due = 0;
  const w = +across.value;
  if (!seen || seen.w !== w || seen.of !== source) seen = Object.assign(source(w), { of: source });
  const { h, tone, clear } = seen, ink = chosen(), k = ink.length - 1;
  const light = +$('light').value, contrast = +$('contrast').value, turned = $('turned').checked;
  plate = new Plate(w, h, thresholds({ size: +$('size').value, floor: +$('floor').value }));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (clear && clear[i]) continue;
    let t = clamp((tone[i] - 0.5) * contrast + 0.5 + light); if (turned) t = 1 - t;
    // between two inks next to each other on the ramp: the darker everywhere, the lighter where the grid says so
    const u = t * k, b = Math.min(k - 1, Math.floor(u));
    plate.dot(x, y, ink[b]); plate.dot(x, y, ink[b + 1], u - b);
  }
  onto(dots, 1);
  dots.setAttribute('aria-label', `The picture in dots, ${w} across and ${h} down`);
  scale.max = Math.max(1, Math.min(12, Math.floor(Math.sqrt(MOST / (w * h)))));
  for (const out of document.querySelectorAll('output')) out.value = $(out.htmlFor[0]).value;
  $('sizes').textContent = `${w} by ${h} dots, saved as ${w * scale.value} by ${h * scale.value} pixels.`;
  fit();
}
// The plate onto a canvas, each dot `s` pixels square. (Plate.paint keeps a small canvas for every size it has
// drawn, which suits a piece of one size; here the size is on a slider.)
function onto(cv, s) {
  const px = plate.pixels(s);
  cv.width = px.width; cv.height = px.height;
  cv.getContext('2d').putImageData(new ImageData(px.data, px.width, px.height), 0, 0);
  return cv;
}
// On the page each dot is a whole number of pixels when there is room, and the whole picture is always in view:
// under the hands on a narrow page, where it stays at the top, so it is kept shorter there.
const narrow = matchMedia('(max-width: 52rem)');
function fit() {
  if (!plate) return;
  const z = Math.min(stage.clientWidth / plate.w, innerHeight * (narrow.matches ? 0.42 : 0.72) / plate.h), zoom = z >= 1 ? Math.floor(z) : z;
  dots.style.width = `${plate.w * zoom}px`; dots.style.height = `${plate.h * zoom}px`;
  dots.classList.toggle('small', zoom < 1);
}
const soon = () => { due = due || requestAnimationFrame(draw); };

// ---------------------------------------------------------------- saving: made of the dots, and of nothing else
function hand(blob, kind) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `dither-${plate.w}x${plate.h}.${kind}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('png').addEventListener('click', () => onto(sheet(1, 1), +scale.value).toBlob((blob) => hand(blob, 'png'), 'image/png'));
$('svg').addEventListener('click', () => hand(new Blob([svg(plate, { s: +scale.value, title: 'A picture in dots' })], { type: 'image/svg+xml' }), 'svg'));

// ---------------------------------------------------------------- hands
$('controls').addEventListener('submit', (e) => e.preventDefault());
$('controls').addEventListener('input', (e) => {
  if (e.target === set) pour(); else if (wells.includes(e.target)) set.value = 'your own';
  if (e.target !== $('file')) soon();
});
$('file').addEventListener('change', (e) => { take(e.target.files[0]); e.target.value = ''; });
$('moon').addEventListener('click', () => { source = moon; said.textContent = ''; draw(); });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files[0]); });
addEventListener('paste', (e) => take(e.clipboardData.files[0]));
addEventListener('resize', fit);

said.textContent = '';
pour(); draw();
