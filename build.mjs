// spriggansecurity.com as a grove. Reads content/ and writes dist/: one page for every address.
// Each page is whole on its own with scripts off: the list of places and what each holds, and, at a thing's
// address, that thing's words. With scripts on, site/grove.js draws the wood over the list.
//   npm ci && node build.mjs        then, to look:  python3 -m http.server -d dist 4173
import { readFileSync, writeFileSync, readdirSync, copyFileSync, mkdirSync, existsSync, rmSync, cpSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import matter from 'gray-matter';
import { marked } from 'marked';
import hljs from 'highlight.js';
import { Plate } from './site/kit/motes/src/plate.js';
import { svg } from './site/kit/motes/src/svg.js';
import { lit } from './site/kit/motes/src/thresholds.js';
import { MARKS } from './site/icons/marks.js';

const here = dirname(fileURLToPath(import.meta.url));
const src = (...p) => join(here, ...p), out = (...p) => join(here, 'dist', ...p);
// A file's address with a few letters of its contents after it, so a page that changed never meets the copy
// of its stylesheet or script that a browser kept from before (Pages lets one be kept ten minutes).
const fresh = (f) => `/${f}?v=${createHash('sha1').update(readFileSync(src('site', f))).digest('hex').slice(0, 8)}`;

const SITE = { name: 'Spriggan', title: 'Spriggan | Cybersecurity & Digital Wilderness', url: 'https://spriggansecurity.com',
  about: 'Where technology meets nature - cybersecurity insights, code, and forest adventures',
  counter: 'https://spriggan.goatcounter.com/count' };

// ---------------------------------------------------------------- the places
// The grove is planted once, in site/grove.js, and has more trees than this. A place is one of its trees:
// `tree` is which one, counted from the left along the row you walk. A post goes to the first place in ORDER
// that has one of its tags, and to operations when none does. The three post places' names are placeholders.
const PLACES = [
  { id: 'operations', tree: 1, light: 'phos', tags: ['docker', 'deployment', 'ci', 'cd', 'tailscale', 'networking', 'devops'] },
  { id: 'building', tree: 4, light: 'amber', tags: ['database', 'db', 'postgres', 'mikro-orm', 'typescript', 'webdev', 'nextjs', 'blogging'] },
  { id: 'the-woods', tree: 6, light: 'rose', tags: ['forest', 'introspection', 'journey'] },
  { id: 'projects', tree: 9, light: 'amber', touch: 'gilt' },
  { id: 'about', tree: 11, light: 'rose', touch: 'blush' },
];
const ORDER = ['the-woods', 'building', 'operations'];
// Addresses with nothing of their own in the list: the ring of mushrooms and its shell, and the keys.
const BARE = [['/terminal/', 'terminal'], ['/terminal/sh/', 'A terminal'], ['/help/', 'Keys']];
// Addresses the site had before, kept: each is another one's page, and says which.
const ALSO = [['/blog/', '/'], ['/portfolio/', '/projects/']];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const spoken = (iso) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const low = (list) => list.map((s) => String(s).toLowerCase());
const mds = (dir) => readdirSync(src(dir)).filter((f) => f.endsWith('.md')).map((f) => ({ id: basename(f, '.md'), ...matter(readFileSync(src(dir, f), 'utf8')) }));

// Code is coloured here, once, so nothing has to do it in the reader's browser.
marked.use({ renderer: { code({ text, lang }) {
  const l = (lang || '').trim().split(/\s+/)[0];
  return `<pre><code${l ? ` class="language-${esc(l)}"` : ''}>${l && hljs.getLanguage(l) ? hljs.highlight(text, { language: l }).value : esc(text)}</code></pre>\n`;
} } });

// the first paragraph of prose, cut at a word
function opening(md) {
  const plain = md.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/).map((b) => b.trim())
    .find((b) => b && !/^(#|[-*+] |\d+\. |>|\||<|!\[)/.test(b)) || '';
  const t = plain.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ');
  if (t.length <= 170) return t;
  return t.slice(0, t.lastIndexOf(' ', 170)).replace(/[,;:.]$/, '') + '…';
}

// ---------------------------------------------------------------- the things
// A thing: where it is (path), what the list says of it (title, opening, note, when, tags), and its words (html).
// `text` is its source, for the terminal's grep.
const things = new Map(PLACES.map((p) => [p.id, []]));
const posts = [], used = new Set();
for (const { id, data, content } of mds('content/posts')) {
  if (data.draft === true) continue;
  const stamp = new Date(data.date).toISOString(), date = stamp.slice(0, 10);
  const tags = [...new Set((data.tags || []).map((t) => String(t).replace(/^#/, '').toLowerCase()))];
  const place = ORDER.find((pid) => PLACES.find((p) => p.id === pid).tags.some((t) => tags.includes(t))) || 'operations';
  const when = `${spoken(date)} · ${Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 220))} min`;
  // The post's picture: a small copy beside it (…/small/<name>.jpg) is sent when there is one, since the frame shows a strip.
  let cover = data.coverImage ? String(data.coverImage) : '';
  const small = cover.replace(/([^/]+)\.\w+$/, 'small/$1.jpg');
  if (cover && existsSync(src('public', small))) cover = small;
  else if (cover && !existsSync(src('public', cover))) { console.warn(`${id}: no such picture, ${cover}`); cover = ''; }
  if (cover) used.add(cover);
  const post = { id, file: `${id}.md`, path: `/blog/${id}/`, title: String(data.title), date, stamp, note: spoken(date), when, tags, cover,
    about: [when, ...tags].join(' · '), opening: opening(content), html: marked.parse(content), text: content };
  things.get(place).push(post); posts.push(post);
}
posts.sort((a, b) => (a.stamp < b.stamp ? 1 : a.stamp > b.stamp ? -1 : a.id < b.id ? -1 : 1));
for (const list of things.values()) list.sort((a, b) => posts.indexOf(a) - posts.indexOf(b));

for (const { id, data, content } of mds('content/projects').sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99) || (a.id < b.id ? -1 : 1))) {
  const made = data.made || [], host = data.url ? new URL(data.url).hostname.replace(/^www\./, '').split('.')[0] : '';
  things.get('projects').push({ id, file: id, path: `/projects/${id}/`, title: String(data.title), note: host, when: host, tags: low(made),
    about: made.join(' · '), opening: opening(content), text: content,
    html: marked.parse(content) + (data.url ? `<p><a href="${esc(data.url)}">${esc(data.url.replace(/^https?:\/\//, ''))}</a></p>\n` : '') });
}

let atprotoDid = '';
{ // whoami: content/about.md, and a few lines counted from what is here
  const { data, content } = matter(readFileSync(src('content/about.md'), 'utf8'));
  if (data.id) atprotoDid = String(data.id);
  const skills = data.skills || [], first = posts[posts.length - 1], last = posts[0], n = new Map();
  for (const p of posts) for (const t of p.tags) n.set(t, (n.get(t) || 0) + 1);
  const most = [...n].filter(([, k]) => k > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5).map(([t]) => t); // a tag on one post says little
  const count = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`, made = things.get('projects').length;
  const hereNow = posts.length ? `<h2>Here</h2>
<p>${count(posts.length, 'post')} since ${spoken(first.date)}; the latest is <a href="${last.path}">${esc(last.title)}</a>, ${spoken(last.date)}.
${most.length ? `Mostly about ${most.map(esc).join(', ')}.` : ''}${made ? ` ${count(made, 'project')} in <a href="/projects/">~/projects</a>.` : ''}
New posts come by feed as well: give a reader <code>${SITE.url}/feed.xml</code>.</p>\n` : '';
  // A link's mark, when site/icons/marks.js has one for its name: the service's own icon, as dots on a plate,
  // lit from the upper left and dithered between two inks, written out two pixels to a dot. The lit ink is
  // currentColor, the link's colour; the other is --shade, which grove.css makes from it. No title: the word is the name.
  const mark = (name) => { const rows = MARKS[name]; if (!rows) return ''; const n = rows.length, p = new Plate(n, n);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && p.dot(x, y, lit(1.05 - 0.75 * (x * 0.35 + y) / (n * 1.35), x, y) ? 'currentColor' : 'var(--shade)')));
    return svg(p, { s: 2 }); };
  things.get('about').push({ id: 'whoami', file: 'whoami', path: '/about/whoami/', title: String(data.name), note: '', when: `@${data.handle}`, tags: low(skills),
    about: [`@${data.handle}`, data.id].filter(Boolean).join(' · '), opening: skills.join(' · '), text: content,
    html: `${marked.parse(content)}<ul class="plain">${skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>\n${hereNow}<h2>Elsewhere</h2>
<ul class="elsewhere">${Object.entries(data.links || {}).map(([k, v]) => `<li><a href="${esc(v)}" rel="me">${mark(k)}${esc(k)}</a></li>`).join('')}</ul>\n` });
}
const all = PLACES.flatMap((p) => things.get(p.id).map((t) => Object.assign(t, { place: p })));

// ---------------------------------------------------------------- the pages
// what the frame shows, and what the thing's own page shows: the same words
const leaf = (t) => `<article id="words" data-light="${t.place.light}">
<header>${t.cover ? `\n  <img class="cover" src="${esc(t.cover)}" alt="" loading="lazy" decoding="async">` : ''}
  <h1>${esc(t.title)}</h1>
  <p class="about">${esc(t.about)}</p>
</header>
${t.html}</article>
`;
const list = `<main id="places">
${PLACES.map((p) => `<section id="${p.id}" data-tree="${p.tree}" data-light="${p.light}"${p.touch ? ` data-touch="${p.touch}"` : ''}>
  <h2><a href="/${p.id}/">${p.id.replace(/-/g, ' ')}</a></h2>
  <ol>
${things.get(p.id).map((t) => `    <li data-file="${esc(t.file)}" data-note="${esc(t.note)}" data-when="${esc(t.when)}" data-tags="${esc(t.tags.join(' '))}">
      <a href="${t.path}">${esc(t.title)}</a>
      <p>${esc(t.opening)}</p>
    </li>`).join('\n')}
  </ol>
</section>`).join('\n')}
</main>`;
const shell = `<div id="wood" aria-hidden="true"></div>
<div id="reader" role="dialog" aria-modal="true" aria-label="Reading" hidden>
  <div id="stack"></div>
  <div id="surface">
    <div class="bar"><span id="where"></span><span id="sofar"></span><button id="shut" type="button">close</button></div>
    <div id="page" tabindex="-1"></div>
    <div id="rail" aria-hidden="true"></div>
  </div>
</div>
<template id="tty"><div class="tty"><div id="out" role="log"></div>
<form id="sh" autocomplete="off"><label for="cmd">spriggan:~ $</label><input id="cmd" spellcheck="false" autocapitalize="off"></form></div></template>
<form id="prompt" hidden autocomplete="off"><label for="line">spriggan $</label><input id="line" spellcheck="false" autocapitalize="off"><output id="guess"></output></form>
<template id="help"><article>
<header><h1>Keys</h1><p class="about">a pointer or a finger works as well: what is drawn as a way somewhere is one</p></header>
<table>
<tr><td><kbd>←</kbd> <kbd>→</kbd> or <kbd>h</kbd> <kbd>l</kbd></td><td>from far off, point at the next node; up close, walk to the next one</td></tr>
<tr><td><kbd>↑</kbd> <kbd>↓</kbd> or <kbd>k</kbd> <kbd>j</kbd></td><td>up close, choose a thing on the tree</td></tr>
<tr><td><kbd>enter</kbd></td><td>go in, then read</td></tr>
<tr><td><kbd>esc</kbd></td><td>one step back out</td></tr>
<tr><td><kbd>1</kbd> to <kbd>6</kbd></td><td>straight to a node, counted from the left</td></tr>
<tr><td><kbd>[</kbd> <kbd>]</kbd></td><td>while reading, the sheet before and the sheet behind</td></tr>
<tr><td><kbd>t</kbd></td><td>up close, follow a thread to a related thing</td></tr>
<tr><td><kbd>/</kbd></td><td>type instead: <code>cd building</code>, <code>open tailscale</code>, <code>grep docker</code>, or any part of a name</td></tr>
<tr><td><kbd>i</kbd></td><td>the plain list, and back</td></tr>
<tr><td><kbd>?</kbd></td><td>this</td></tr>
</table>
</article></template>
<script src="/kit/made.js"></script>
<script src="/kit/made2.js"></script>
<script src="/kit/made4.js"></script>
<script src="/kit/made5.js"></script>
<script src="${fresh('grove.js')}"></script>`;

// One page. `path` is its address; `as` the address it stands for, when it is an old one; `thing` what it holds.
const page = ({ path, title, says, thing, as }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(says || SITE.about)}">${path ? `
<link rel="canonical" href="${SITE.url}${as || path}">
<meta property="og:url" content="${SITE.url}${as || path}">` : ''}
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(thing ? thing.title : SITE.title)}">
<meta property="og:description" content="${esc(says || SITE.about)}">
<meta property="og:type" content="${thing && thing.stamp ? 'article' : 'website'}">${thing && thing.cover ? `
<meta property="og:image" content="${SITE.url}${esc(thing.cover)}">` : `
<meta property="og:image" content="${SITE.url}/card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The front of the site: a grove of birches at night under a crescent moon, drawn in dots, with six named places among the trees.">`}
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/atom+xml" title="${esc(SITE.name)}" href="/feed.xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="stylesheet" href="/kit/fonts.css">
<link rel="stylesheet" href="${fresh('grove.css')}">
<script>/* the wood's ground is on the glass from the first paint, so the list is never seen on the way in; if a script of ours fails before planting, the list comes back */
(r=>{r.className='walking';addEventListener('error',e=>{const t=e.target;if(!r.dataset.planted&&(t===window||(t.tagName==='SCRIPT'&&t.src.startsWith(location.origin))))r.className=''},true)})(document.documentElement)</script>
<script data-goatcounter="${SITE.counter}" async src="//gc.zgo.at/count.js"></script>
</head>
<body data-title="${esc(SITE.title)}"${as ? ` data-as="${as}"` : ''}>
<header class="mast">
  <h1><a href="/">${esc(SITE.name)}</a></h1>
  <p>${esc(SITE.about)}</p>
</header>
${thing ? leaf(thing) : ''}${list}
${shell}
</body>
</html>
`;
const put = (path, text) => { const f = out(path.endsWith('/') ? path + 'index.html' : path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); };

rmSync(out(), { recursive: true, force: true });
const pages = new Map([['/', { title: SITE.title }]]);
for (const p of PLACES) pages.set(`/${p.id}/`, { title: `${p.id.replace(/-/g, ' ')} | ${SITE.name}` });
for (const [path, name] of BARE) pages.set(path, { title: `${name} | ${SITE.name}` });
for (const t of all) pages.set(t.path, { title: `${t.title === SITE.name ? t.file : t.title} | ${SITE.name}`, says: t.opening, thing: t });
for (const [path, as] of ALSO) pages.set(path, { ...pages.get(as), as });
for (const [path, p] of pages) put(path, page({ path, ...p }));
put('/404.html', page({ title: SITE.title })); // an address nothing lives at: the grove from far off

// The feed: every post, whole, newest first.
put('/feed.xml', `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${esc(SITE.name)}</title>
<subtitle>${esc(SITE.about)}</subtitle>
<link href="${SITE.url}/"/>
<link rel="self" href="${SITE.url}/feed.xml"/>
<id>${SITE.url}/</id>
<updated>${posts.length ? posts[0].stamp : new Date(0).toISOString()}</updated>
<author><name>${esc(SITE.name)}</name></author>
${posts.map((t) => `<entry>
<title>${esc(t.title)}</title>
<link href="${SITE.url}${t.path}"/>
<id>${SITE.url}${t.path}</id>
<published>${t.stamp}</published>
<updated>${t.stamp}</updated>
${t.tags.map((tag) => `<category term="${esc(tag)}"/>`).join('')}
<summary>${esc(t.opening)}</summary>
<content type="html">${esc(t.html)}</content>
</entry>`).join('\n')}
</feed>
`);
// What the terminal's grep reads: every thing's source, by address. Brought only when something is searched.
put('/grep.json', JSON.stringify(Object.fromEntries(all.map((t) => [t.path, t.text.trim()]))));
if (!atprotoDid.startsWith('did:')) throw new Error(`content/about.md: id must be a did:, got ${JSON.stringify(atprotoDid)}`);
put('/.well-known/atproto-did', `${atprotoDid}\n`); // Bluesky handle proof, from whoami's id

for (const f of ['grove.js', 'grove.css']) copyFileSync(src('site', f), out(f));
cpSync(src('site/kit'), out('kit'), { recursive: true });
cpSync(src('site/dither'), out('dither'), { recursive: true }); // a page of its own, not a place in the grove: a picture into dots
for (const f of used) { mkdirSync(dirname(out(f)), { recursive: true }); copyFileSync(src('public', f), out(f)); } // only the pictures a post names
// The site's icon is Grove's birch under the moon (site/icons, drawn by the kit at each size for itself):
// one .ico holding the 32, 64 and 256 pixel drawings, and the largest on its own.
const pngs = [32, 64, 256].map((n) => readFileSync(src(`site/icons/moon-${n}.png`)));
const dir = Buffer.alloc(6 + 16 * pngs.length); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(pngs.length, 4);
let at = dir.length;
pngs.forEach((png, i) => {
  const o = 6 + 16 * i, side = png.readUInt32BE(16);
  dir[o] = dir[o + 1] = side & 255; dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6); dir.writeUInt32LE(png.length, o + 8); dir.writeUInt32LE(at, o + 12); at += png.length;
});
writeFileSync(out('favicon.ico'), Buffer.concat([dir, ...pngs]));
copyFileSync(src('site/icons/moon-512.png'), out('icon.png'));
copyFileSync(src('site/icons/card.png'), out('card.png')); // what a pasted link shows where a page has no cover of its own

console.log(PLACES.map((p) => `~/${p.id}  (tree ${p.tree}, ${p.touch || p.light})\n${things.get(p.id).map((t) => `    ${t.path}`).join('\n')}`).join('\n'));
console.log(`${pages.size + 1} pages, ${posts.length} posts in the feed, ${used.size} pictures`);
