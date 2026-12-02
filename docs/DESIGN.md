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

**Threads come from tags.** Two things that share a tag are tied. Nothing is written by hand for it.

**Words stand on plain ground.** The reading surface is ordinary HTML in DM Sans, dark and plain; every pane and name slip is solid behind its text. Everything round the words is in dots. A short thing gets a frame its own height.

**The list underneath is the truth.** Every page is a real list of places and links, and the wood is a view over it: pointing moves keyboard focus along the real links. With scripts off you get the list, and a thing's page has its words above it.

**Every address is a file.** `/` is far off; `/operations/`, `/building/`, `/the-woods/`, `/projects/`, `/about/`, `/terminal/` are up close at a node; `/blog/<name>/`, `/projects/<name>/`, `/about/whoami/`, `/terminal/sh/` are a thing open; `/help/` is the keys. Posts keep the address they had before, so a post's place is not in its address and it can move. `/blog/` and `/portfolio/` are kept as the front page and the projects. With scripts on, moving about changes the address without loading a page; the frame brings a thing's words from that thing's page the first time, and `grep` brings `grep.json` the first time something is searched. Back is one step out, the same as `Esc`.

**Small on purpose.** No framework, no bundler, no WebGL: a 2D canvas painted once and slid. Three packages, at build time only (`gray-matter`, `marked`, `highlight.js`). The site this replaced had 60 dependencies and sent one script of 2,569,808 bytes to a page that held no content until it ran.

## Left behind

- The 3D home page, the theme toggle, and the Spore ID card as an animated card (its words are whoami).
- The xterm terminal. The ring's shell answers `grep`, `ls`, `tags`, `cd`, `open`, `moon`, `help`, `clear`; `tree`, `neofetch`, `fortune`, `whoami`, `date`, `echo` and `goto` have no answer in it.
- `.well-known/did.json`, which neither the old build nor this one ever published. It named this site as its own Bluesky server, which it is not; removed in the December 2026 tidy.

Kept: cover pictures (as a strip, redrawn in dots when scripts are on), colour in code (done at build time), the GoatCounter tag, the feed.

## Not checked

- Only headless Chromium, at 1440 by 900, 1100 by 640 and 390 by 844 (the last with touch). No Safari, no Firefox, no real phone, no screen reader.
- The drive in and out is a 0.44 s transition seen only as single frames. Swipe and wheel are written and not exercised.
- Drawing took about 0.45 s for the far view and 0.85 s more for the close one at 1440 by 900 in that browser. No slow machine was measured.
- The terminal has no link in the plain list, so with scripts off there is no search.
- In a short window (1100 by 640) the far panes lie over the ground where the ring is; up close the panes crowd the tree, and names beside marks are cut to fit.
- With scripts off a place's address shows the whole list, the same as the front page.

## The kit

`site/kit/` is vendored from the Grove project's design studies: `made.js`, `made2.js`, `made4.js`, `made5.js` and the Cozette font from `docs/moodboard/`, `fonts.css` (Fraunces and DM Sans, embedded) from `docs/mock-round-2/`, as they stood on 2 December 2026. Grove had no commit to name on that day. If Grove's kit moves on, copying it again is a decision, not a build step. Cozette's licence is beside it; Fraunces and DM Sans are SIL OFL 1.1.
