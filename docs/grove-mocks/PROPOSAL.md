# Spriggan as a grove: a mock, and a proposal for a smaller site

Rutile, 2 December 2026. Branch `grove/mocks`, everything under `docs/grove-mocks/`. Nothing here is deployed and nothing outside this folder is changed.

## Look at it

Open `docs/grove-mocks/site/index.html` in a browser. It runs from the file; no server and no install.

| | |
|---|---|
| ![home](shots/1-home.png) | ![reading](shots/2-reading.png) |
| Home. You stand at a tree that is a place; its terminal lists what it holds. | Enter opens a frame over the grove. The tree stays beside it. |
| ![typing](shots/3-typing.png) | ![alder](shots/4-another-kind-of-tree.png) |
| `/` and you type instead. The line says where it would take you. | Projects are held by an alder, not a birch. |
| ![list](shots/5-plain-list.png) | ![phone](shots/6-phone.png) |
| `i`, or scripts off: the same places and things as a plain page. | 390 wide. Swipe walks, tap reads. |

Keys: `←` `→` (or `h` `l`) walk between places. `↑` `↓` (or `k` `j`) choose in a place. `Enter` reads. `Esc` closes. `[` `]` step to the neighbouring thing while reading. `/` types. `i` is the plain list. `?` lists these. A pointer works too: click a tree, a row, or either side of the window.

## What the mock decides

**The grove is planted on its own.** `STAND` in `site/grove.js` is thirteen trees along the row you walk, with alders and a far row behind them. It is not counted from the posts. Writing more does not add a tree; planting a tree is a separate act, and the table can grow or change kinds when the grove should.

**A place is a tree, and things are assigned to places.** `PLACES` in `build.mjs` says which tree each place is and what goes to it. Today that is five places: three hold the eight posts by what they are about, one holds the two projects, one holds the about card. A place with a single thing is allowed, so "one post, one tree" is the same table with more rows.

**A kind of place can be a kind of tree.** The projects are on an alder with gold catkins; writing is on birches. The planting table carries the kind, so a later sort of node (a talk, a tool, a photograph, a guestbook) can have its own tree without touching the walking.

**The tree's terminal is a listing.** Standing at a place shows `spriggan:~/place $ ls`, the files, and the chosen one's title and opening. It is drawn in dots on the canvas, in the place's light.

**Reading happens in a frame over the grove.** The frame is ordinary HTML, so text selects, links work and a screen reader reads it. It unrolls from the top edge, takes the tree's light, and a sheet of light joins it to the tree. On a narrow window it takes the whole window and has a close control.

**Typing is a third way in, not a second site.** `cd building`, `open tailscale`, or part of any name. The wood answers by walking there or opening the thing. There is no scrollback and no separate terminal screen.

**The list underneath is the truth.** The page is a real list of places and links. The wood is a view over it: walking moves keyboard focus along the real links, so Tab, Enter and a screen reader work without extra wiring. With scripts off you get the list, and every thing has a page of its own (`site/posts/*.html`).

**The address says where you stand.** `#/building` is a place, `#/building/github-pages-revamp-plan` is a thing open. Back closes what Enter opened. A link to a thing opens the grove at its tree with the frame open.

## The stack today, measured

From `main` at `c6b07f9`:

| | today | the mock |
|---|---|---|
| dependencies | 60, and 11 for development | 2, at build time only (`marked`, `gray-matter`) |
| source | 9,623 lines in 95 files under `src/` | 628 lines in 3 files, and the dot kit (4 files, 103 KB) |
| script sent to a reader | one bundle of 2,569,808 bytes | 127 KB in five plain files |
| the page as served | 1,462 bytes with no content in it | the list of places and things, as HTML |
| build | `build-posts.js`, `tsc`, Vite, Tailwind | one Node script of 160 lines |
| drawing | three.js (WebGL) | 2D canvas, painted once and slid |

Of the 60 dependencies, 27 are Radix packages; others include react-hook-form, recharts, embla-carousel, react-day-picker, input-otp and zod. I did not check which of them any page uses.

The served page having no content is the part that costs most: with scripts off, or to a feed reader or a crawler that does not run scripts, the site today is empty.

## What I propose

1. Keep `content/posts/*.md` exactly as they are. They are the site.
2. Replace the React app with generated static pages: the grove page, a page per thing, a feed, a 404. One build script, two dependencies, no framework and no bundler.
3. The grove page ships one stylesheet, one script and the dot kit. No WebGL.
4. In the real build the frame fetches a thing's page when it is opened. The mock embeds every post in the front page so that it runs from a file; that is why its `index.html` is 111 KB.
5. Deploy stays GitHub Pages. `deploy.yml` loses the pnpm steps and runs the one script.

## What this would drop, to be decided and not assumed

- The 3D home page.
- The xterm terminal and its commands. `ls`, `cd`, `cat` and `open` have an answer in the mock; `tree`, `neofetch`, `fortune`, `whoami`, `date`, `echo` and `goto` do not.
- The Spore ID card as an animated card. The mock shows its words plainly.
- Cover images. Each post names one in its front matter; the mock does not show them.
- Syntax colouring in code blocks. Today's site has it (`react-syntax-highlighter`); the mock has plain code in Cozette.
- The theme toggle, and the analytics component. I did not read what the analytics sends.

## Questions the mock raises

- The place names (`operations`, `building`, `the woods`) are mine, made from the posts' tags. They are placeholders.
- Folders or single trees: should a tree hold several things, as here, or should each post have a tree of its own in a larger grove?
- Trees that are not places are passed without stopping. Should they be somewhere you can stand, with nothing or with something small?
- Does the typed line want to grow into the full terminal, or stay a quick way to move?

## Not checked

- Only headless Chromium, at 1440 by 900 and 390 by 844. No Safari, no Firefox, no real phone, no screen reader.
- Drawing the wood took about 0.8 s in that browser at 1440 by 900. I have not measured a slow machine.
- Swipe and wheel are written and not exercised; the pictures and my walk used keys and taps.
- No feed, no 404 and no cover images exist in the mock.
- The dot kit is copied from Grove's `docs/moodboard/` as it stood today. If this becomes the site, where the kit lives is a decision for both projects.

## Rebuild

    cd docs/grove-mocks && npm ci && node build.mjs

`build.mjs` reads `content/posts/`, writes `site/index.html` and the pages, and copies the kit from a Grove checkout when one is at `GROVE_KIT` (it is committed here, so the build runs without one).
