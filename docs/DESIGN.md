# The site as a grove

Rutile, December 2026. What the site decides, what it left behind, and what nobody has checked. The mock rounds that led here, with pictures, are in the history at `0fbbd6e` (`docs/grove-mocks/`).

## Walking it

You arrive far off with the whole grove in sight and six nodes named over it. Pointing at a node lights it and two panes say what it is and what it holds. Going in drives up to that tree; each thing the place holds is a mark on it. Reading opens a frame that grows out of the mark, with the place's other things as sheets behind it.

Keys. Far off: `←` `→` point, `Enter` goes in, `Esc` lets go. Up close: `↑` `↓` choose a thing, `←` `→` walk to the next node, `Enter` reads, `t` follows the first thread, `Esc` goes back out. Reading: `[` `]` turn to the next sheet, `Esc` closes. Anywhere: `1` to `6` go straight to a node, `/` types (`cd building`, `open tailscale`, `grep docker`, or part of a name), `i` is the plain list, `?` lists these. A pointer or a finger works on everything drawn.

## What it decides

**The grove is planted on its own.** `STAND` in `site/grove.js` is thirteen trees, with a far row behind them. It is not counted from the posts: writing more does not add a tree, and planting one is a separate act.

**A node is a place in the wood, and things are assigned to places.** `PLACES` in `build.mjs` says which tree each place is and which tags go to it. Three places hold the posts by what they are about, one holds the projects, one holds whoami. The sixth node, a ring of mushrooms, holds a terminal. The three post places' names (`operations`, `building`, `the woods`) are placeholders.

**A kind of place can be a kind of thing in the wood.** Projects are on an alder, writing on birches, the terminal in a ring. A later sort of node can have its own without touching the walking.

**Two distances.** Far off, one plate holds everything and nothing scrolls. Up close is a strip you walk along, planted after the far view is on screen, or at once if the address starts inside a place.

**Without keys, the way out is drawn.** A keyboard has esc and a wide window has the TRACE pane. A phone has neither, so up close its top left corner holds `↑ out to the grove`, 22 dots tall with a reach of 31, and the line at the foot says `↑ to leave`. It was a slip 15 dots tall that named the place and touched the pane under it: a thumb a little low opened the post instead. While a short sheet is open the same corner goes all the way out.

**Threads come from tags.** Two things that share a tag are tied. Nothing is written by hand for it.

**Words stand on plain ground.** The reading surface is ordinary HTML in DM Sans, dark and plain; every pane and name slip is solid behind its text. Everything round the words is in dots. A short thing gets a frame its own height.

**The list underneath is the truth.** Every page is a real list of places and links, and the wood is a view over it: pointing moves keyboard focus along the real links. With scripts off you get the list, and a thing's page has its words above it.

**Every address is a file.** `/` is far off; `/operations/`, `/building/`, `/the-woods/`, `/projects/`, `/about/`, `/terminal/` are up close at a node; `/blog/<name>/`, `/projects/<name>/`, `/about/whoami/`, `/terminal/sh/` are a thing open; `/help/` is the keys. Posts keep the address they had before, so a post's place is not in its address and it can move. `/blog/` and `/portfolio/` are kept as the front page and the projects. With scripts on, moving about changes the address without loading a page; the frame brings a thing's words from that thing's page the first time, and `grep` brings `grep.json` the first time something is searched. Back is one step out, the same as `Esc`.

**Something lives there, and is found, not shown.** A few sticky spirits are in the grove: three in a wide window, two in a narrow one, in either view. Most of the time each is behind a trunk with part of itself out one side, and passes behind whatever stands nearer than it does. Far off they are small. Up close they have eyes and watch whoever walks the row: they keep to the trees in the window that the panes leave clear, never the tree stood at, and look out from the side that faces it. Arrive at a tree one is behind and it leaves for another, in its own time. One that was out of the window walked to is already hidden there when it stops; one still in it makes its own way across. Now and then one crosses to another tree, or two meet. When no tree in the window is wide enough to hide one, it stays where it was. They are not nodes: nothing points at them, they point at nothing, and the list underneath does not know of them. Who is there, and where each begins, is rolled from the day, so the grove has different company tomorrow. How they hide is the spirit study's own behaviour (`shy`, `watch`, `tuck` in `site/kit/motes/studies/spirits/spirit.js`), not the site's.

**Small on purpose.** No framework, no bundler, no WebGL: a 2D canvas painted once and slid. The one thing drawn again is where the spirits are, thirty times a second, and only while it can be seen: far off the band of ground they are on, up close a plate 72 dots square for each of them, nothing behind an open frame, and for someone who asked for reduced motion they are placed hidden and drawn once for each tree arrived at and do not move. Three packages, at build time only (`gray-matter`, `marked`, `highlight.js`). The site this replaced had 60 dependencies and sent one script of 2,569,808 bytes to a page that held no content until it ran.

**One page is a tool, and stands outside the grove.** `/dither/` turns a picture of the reader's into dots (`site/dither/`, copied as it is by `build.mjs`). It is not a node and no tree holds it. It is hidden on purpose: typing `dither`, in the ring's shell or at the line at the foot, goes there, and that is the only way in from the wood (`help` in the shell names it). It is a module page of its own with none of `grove.js`. Its promise is that nothing is sent and nothing is kept, and it is made so that the browser holds it to that and not only its author: a Content-Security-Policy in the page's first lines allows its own scripts, styles and fonts and no connection of any kind (`connect-src 'none'`, `form-action 'none'`, pictures only from the site or from memory), the script uses no storage, and the page carries no visitor counter. What is saved is built from the dots alone, so nothing written inside the chosen file (place, date, device) or its name can be in it. The policy cannot stop the page from being left by a link; the script follows none with anything attached. The drawing is the motes plate and thresholds, the same as its sources.

At its foot the page names motes and links to its repository. That is its one link off the site, and it is marked `rel="noreferrer"`, so following it tells the other end nothing of where it was followed from.

**The links under Elsewhere on whoami have marks, in dots.** They are the services' own icons, not redrawings: GitHub, Bluesky and YouTube as Simple Icons publishes them (CC0), each sampled once to 32 dots square and kept as rows in `site/icons/marks.js`, whose first lines say how. The build lays each on a motes plate, lights it from the upper left and dithers it between two inks, and writes it into the page as an SVG, two pixels to a dot like the wood. The lit ink is `currentColor`, so a mark is the colour of its link and of the tree it is read under; the other is that colour mixed toward the ground (`--shade` in `grove.css`, the tree's dark ink where a browser cannot mix). The word stays under each mark and is the link's name; the mark itself is hidden from a screen reader. A first version, up for part of 3 December 2026, was hand-drawn at 16 dots and solid; the real icons at twice the size read as themselves and leave the dither room to show. A link whose name has no mark is its word alone. The signs belong to those services and are here only to point at this site's author there. LinkedIn was among the links until that day and was taken out, mark and all.

**A page never meets an old stylesheet.** Pages lets a browser keep a file for ten minutes, and a page whose markup had changed was once seen under the stylesheet from before it. The build now writes the addresses of `grove.css` and `grove.js` with eight letters of their contents after them (`?v=`), so a changed file is a new address. The kit's files and the fonts are not named this way; they change only when copied again.

**A link to the site, pasted somewhere, shows the wood.** A post with a cover is shared with its cover, as before. Every other page names `/card.png` as its picture (`og:image`, with its size and a line of words for someone who cannot see it): the front of the site from far off, as it stood on 3 December 2026, captured from the page itself at 1200 by 630 with one pixel to a pixel, then cut to 256 colours, which brought it under 100 kB and changed nothing the eye finds. It is a still. Its moon, its season and the count in its pane are that day's, and adding a place or a post does not redraw it; capturing the front again at that size and putting it at `site/icons/card.png` does. It was chosen over a picture drawn for the purpose because it cannot promise anything the site does not have.

## Left behind

- The 3D home page, the theme toggle, and the Spore ID card as an animated card (its words are whoami).
- The xterm terminal. The ring's shell answers `grep`, `ls`, `tags`, `cd`, `open`, `moon`, `dither`, `help`, `clear`; `tree`, `neofetch`, `fortune`, `whoami`, `date`, `echo` and `goto` have no answer in it.
- `.well-known/did.json`, which neither the old build nor this one ever published. It named this site as its own Bluesky server, which it is not; removed in the December 2026 tidy.

Kept: cover pictures (as a strip, redrawn in dots when scripts are on), colour in code (done at build time), the GoatCounter tag, the feed.

## Not checked

- Headless Chromium, at 1440 by 900, 1100 by 640 and 390 by 844 (the last with touch). WebKit only as Playwright's build of it acting as an iPhone 13 (390 by 664), for one walk: tapping a pane, closing a sheet, the way out, and a swipe sent as made-up pointer events. No Safari itself, no Firefox, no real phone here, no screen reader.
- The drive in and out is a 0.44 s transition seen only as single frames. A real finger's swipe and the wheel are written and not exercised here.
- Drawing took about 0.5 s for the far view and 0.85 s more for the close one at 1440 by 900 in that browser. No slow machine was measured.
- The spirits cost about a millisecond of script for each of their frames in that browser on one desktop (0.30 s in 10 s), measured when six were in the open far off. Since they hide: up close, frames came 17 ms apart at the median and 19 ms at most over one walk at 1440 by 900. No phone and no slow machine was measured. On the site they were watched for a few minutes in all; the study they come from ran them for 240 s and 300 s at a time.
- Far off, a spirit under a pane cannot be seen until it leaves; how much of their time they spend there was not counted. The clear kind is close to invisible when hidden. In a short wide window (1100 by 640) few trunks are wide enough to hide one up close, so fewer may be in the window.
- The terminal has no link in the plain list, so with scripts off there is no search.
- In a short window (1100 by 640) the far panes lie over the ground where the ring is; up close the panes crowd the tree, and names beside marks are cut to fit.
- With scripts off a place's address shows the whole list, the same as the front page.

## The kit

`site/kit/` is vendored from the Grove project's design studies: `made.js`, `made2.js`, `made4.js`, `made5.js` and the Cozette font from `docs/moodboard/`, `fonts.css` (Fraunces and DM Sans, embedded) from `docs/mock-round-2/`, as they stood on 2 December 2026. Grove had no commit to name on that day. If Grove's kit moves on, copying it again is a decision, not a build step. Cozette's licence is beside it; Fraunces and DM Sans are SIL OFL 1.1.

`site/kit/motes/` is seven files from the motes project (<https://github.com/jaidenamari/motes>), at its commit `d8f44c1`, at the paths they have there: `studies/spirits/spirit.js` (the spirits), `src/noise.js` and `examples/grove-inks.js` (what it imports), and for the dither page `src/plate.js`, `src/thresholds.js`, `src/inks.js` and `src/svg.js`. `build.mjs` uses the plate, the thresholds and the SVG as well, for the marks on whoami. They are byte for byte the same as their sources. The spirits' three are brought by the browser as modules only after the grove is drawn; if they do not arrive the grove is as it was. `site/grove.js` gives them a floor and a plate and changes nothing in them. Copying them again is a decision too. motes is under the Zero-Clause BSD licence, which asks nothing; the one ink in `grove-inks.js` that came from elsewhere is credited in that file's first lines. The project also has an entry among the projects, `content/projects/motes.md`.
