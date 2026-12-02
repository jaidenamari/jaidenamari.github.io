// Spriggan as a grove: a mock. Rutile, 2 December 2026.
// Reads the blog's posts and makes site/: an index whose list of places and things is real HTML,
// and one page of words for every thing. site/grove.js then draws the wood over the list.
//   node build.mjs          (from docs/grove-mocks, after npm ci)
import { readFileSync, writeFileSync, readdirSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const here = dirname(fileURLToPath(import.meta.url));
const POSTS = join(here, '../../content/posts');
const KIT = process.env.GROVE_KIT || '/Users/jaiden/Development/grove/docs'; // the dot kit is copied from Grove when it is there
const out = join(here, 'site');

// The site's own words, as they stand on spriggansecurity.com today.
const SITE = { name: 'Spriggan', title: 'Spriggan | Cybersecurity & Digital Wilderness',
  about: 'Where technology meets nature - cybersecurity insights, code, and forest adventures' };

// ---------------------------------------------------------------- the places
// The grove is planted once, in grove.js, and has more trees than this. A place is one of its trees:
// `tree` is which one, counted from the left along the row you walk. Things are assigned to places here.
// The names are placeholders. A post goes to the first place that has one of its tags.
const PLACES = [
  { id: 'operations', tree: 1, light: 'phos', tags: ['docker', 'deployment', 'ci', 'cd', 'tailscale', 'networking', 'devops'] },
  { id: 'building', tree: 4, light: 'amber', tags: ['database', 'db', 'postgres', 'mikro-orm', 'typescript', 'webdev', 'nextjs', 'blogging'] },
  { id: 'the-woods', tree: 6, light: 'rose', tags: ['forest', 'introspection', 'journey'] },
  { id: 'projects', tree: 9, light: 'amber', touch: 'gilt' },
  { id: 'about', tree: 11, light: 'rose', touch: 'blush' },
];
const ORDER = ['the-woods', 'building', 'operations']; // which place wins when a post's tags fit several

// As in src/lib/projects.ts and src/pages/about.tsx today.
const PROJECTS = [
  { id: 'mikro-multi-tenant', title: 'Mikro ORM Multi-Tenant', words: 'A multi-tenant application framework for building scalable and secure applications.',
    made: ['MikroORM', 'PostgreSQL', 'Express', 'Typescript', 'Docker'], url: 'https://github.com/jaidenamari/mikro-multi-tenant' },
  { id: 'artifact-container-deployment', title: 'Artifact Container Deployment Pipeline', words: 'A immutable artifact container deployment pipeline using GitHub Actions.',
    made: ['Docker', 'GitHub', 'Workflows', 'Typescript', 'Angular', 'Caddy'], url: 'https://github.com/jaidenamari/artifact-container-deployment' },
];
const ABOUT = { name: 'Spriggan', handle: 'spriggan', did: 'did:spore:n3tw0rk.g3n3s1s.n0d3.34rth.5pr1gg4n',
  skills: ['Security', 'Full-Stack', 'API', 'DevOps', 'Cyber', 'Garden', 'Cook', 'Hike', 'Forage', 'Explore'],
  links: { github: 'https://github.com/jaidenamari', bluesky: 'https://bsky.app/profile/imspriggan.bsky.social', linkedin: 'https://www.linkedin.com/in/jaidenamari/', youtube: 'https://youtube.com/@oxspriggan' } };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const day = (d) => new Date(d).toISOString().slice(0, 10);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const spoken = (iso) => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;

// the first paragraph of prose, cut at a word
function opening(md) {
  const plain = md.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/).map((b) => b.trim())
    .find((b) => b && !/^(#|[-*+] |\d+\. |>|\||<|!\[)/.test(b)) || '';
  const t = plain.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ');
  if (t.length <= 170) return t;
  return t.slice(0, t.lastIndexOf(' ', 170)).replace(/[,;:.]$/, '') + '…';
}

// ---------------------------------------------------------------- the things
const things = new Map(PLACES.map((p) => [p.id, []]));
for (const f of readdirSync(POSTS).filter((f) => f.endsWith('.md'))) {
  const { data, content } = matter(readFileSync(join(POSTS, f), 'utf8'));
  if (data.draft === true) continue;
  const slug = basename(f, '.md'), date = day(data.date);
  const tags = [...new Set((data.tags || []).map((t) => String(t).replace(/^#/, '').toLowerCase()))];
  const place = ORDER.find((id) => PLACES.find((p) => p.id === id).tags.some((t) => tags.includes(t))) || 'operations';
  const words = content.split(/\s+/).filter(Boolean).length;
  const when = `${spoken(date)} · ${Math.max(1, Math.round(words / 220))} min`;
  things.get(place).push({ id: slug, file: `${slug}.md`, href: `posts/${slug}.html`, title: data.title, date, note: spoken(date), when, tags,
    about: `${when} · ${tags.join(' · ')}`, opening: opening(content), html: marked.parse(content) });
}
for (const list of things.values()) list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? -1 : 1));
const low = (list) => list.map((s) => s.toLowerCase());
for (const p of PROJECTS) things.get('projects').push({ id: p.id, file: p.id, href: `projects/${p.id}.html`, title: p.title, note: 'github', when: 'github', tags: low(p.made),
  about: p.made.join(' · '), opening: p.words, html: `<p>${esc(p.words)}</p>\n<p><a href="${p.url}">${esc(p.url.replace('https://', ''))}</a></p>` });
things.get('about').push({ id: 'whoami', file: 'whoami', href: 'about.html', title: ABOUT.name, note: '', when: ABOUT.handle, tags: low(ABOUT.skills),
  about: ABOUT.did, opening: ABOUT.skills.join(' · '),
  html: `<ul class="plain">${ABOUT.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>\n<p>${Object.entries(ABOUT.links).map(([k, v]) => `<a href="${v}">${k}</a>`).join(' · ')}</p>` });

// ---------------------------------------------------------------- the pages
const head = (title, up) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(SITE.about)}">
<link rel="icon" href="${up}favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="${up}icon.png">
<link rel="stylesheet" href="${up}kit/fonts.css">
<link rel="stylesheet" href="${up}grove.css">
</head>`;
// what the frame shows, and what a page of its own shows: the same words
const leaf = (t) => `<article>
<header>
  <h1>${esc(t.title)}</h1>
  <p class="about">${esc(t.about)}</p>
</header>
${t.html}
</article>`;

const index = `${head(SITE.title, '')}
<body>
<header class="mast">
  <h1>${esc(SITE.name)}</h1>
  <p>${esc(SITE.about)}</p>
</header>
<main id="places">
${PLACES.map((p) => `<section id="${p.id}" data-tree="${p.tree}" data-light="${p.light}"${p.touch ? ` data-touch="${p.touch}"` : ''}>
  <h2><a href="#${p.id}">${p.id.replace(/-/g, ' ')}</a></h2>
  <ol>
${things.get(p.id).map((t) => `    <li data-file="${esc(t.file)}" data-note="${esc(t.note)}" data-when="${esc(t.when)}" data-tags="${esc(t.tags.join(' '))}">
      <a href="${t.href}">${esc(t.title)}</a>
      <p>${esc(t.opening)}</p>
      <template>${leaf(t)}</template>
    </li>`).join('\n')}
  </ol>
</section>`).join('\n')}
</main>
<div id="wood" aria-hidden="true"></div>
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
<header><h1>Keys</h1><p class="about">this page is a mock</p></header>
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
<script src="kit/made.js"></script>
<script src="kit/made2.js"></script>
<script src="kit/made4.js"></script>
<script src="kit/made5.js"></script>
<script src="grove.js"></script>
</body>
</html>
`;

const page = (t, place) => `${head(`${t.title} | ${SITE.name}`, t.href.includes('/') ? '../' : '')}
<body class="page" data-light="${place.light}">
<nav class="way"><a href="${t.href.includes('/') ? '../' : ''}index.html#/${place.id}">← the grove</a></nav>
${leaf(t)}
</body>
</html>
`;

for (const d of ['kit', 'posts', 'projects']) mkdirSync(join(out, d), { recursive: true });
if (existsSync(KIT)) {
  for (const f of ['made.js', 'made2.js', 'made4.js', 'made5.js']) copyFileSync(join(KIT, 'moodboard', f), join(out, 'kit', f));
  copyFileSync(join(KIT, 'moodboard/fonts/CozetteVector.woff2'), join(out, 'kit/CozetteVector.woff2'));
  copyFileSync(join(KIT, 'moodboard/fonts/LICENSE-Cozette'), join(out, 'kit/LICENSE-Cozette'));
  copyFileSync(join(KIT, 'mock-round-2/fonts.css'), join(out, 'kit/fonts.css'));
}
// The site's icon is Grove's birch under the moon (icons/, drawn by the kit at each size for itself):
// one .ico holding the 32, 64 and 256 pixel drawings, and the largest on its own.
const pngs = [32, 64, 256].map((n) => readFileSync(join(here, `icons/moon-${n}.png`)));
const dir = Buffer.alloc(6 + 16 * pngs.length); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(pngs.length, 4);
let at = dir.length;
pngs.forEach((png, i) => {
  const o = 6 + 16 * i, side = png.readUInt32BE(16);
  dir[o] = dir[o + 1] = side & 255; dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6); dir.writeUInt32LE(png.length, o + 8); dir.writeUInt32LE(at, o + 12); at += png.length;
});
writeFileSync(join(out, 'favicon.ico'), Buffer.concat([dir, ...pngs]));
copyFileSync(join(here, 'icons/moon-512.png'), join(out, 'icon.png'));
writeFileSync(join(out, 'index.html'), index);
for (const p of PLACES) for (const t of things.get(p.id)) writeFileSync(join(out, t.href), page(t, p));
console.log(PLACES.map((p) => `${p.id} (tree ${p.tree}, ${p.touch || p.light})\n${things.get(p.id).map((t) => `    ${t.file}`).join('\n')}`).join('\n'));
