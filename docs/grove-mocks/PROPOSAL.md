# Spriggan as a grove: a mock, and a proposal for a smaller site

Rutile, 2 December 2026; second pass the same day. Branch `grove/mocks`, everything under `docs/grove-mocks/`. Nothing here is deployed and nothing outside this folder is changed.

## Look at it

Open `docs/grove-mocks/site/index.html` in a browser. It runs from the file; no server and no install.

| | |
|---|---|
| ![nothing chosen](shots/1-nothing-chosen.png) | ![a place chosen](shots/2-a-place-chosen.png) |
| Arriving. Nothing is chosen: the pane lists the places, the map at the foot shows the whole row, and the wood is quiet. | `↓` chooses a place. Its tree lights, its row is marked, and the pane says what it holds. |
| ![inside](shots/3-inside.png) | ![reading](shots/4-reading.png) |
| `Enter` goes in. The pane is now that tree's listing, in its light. | `Enter` again opens a frame over the grove. The tree stays beside it. |
| ![alder](shots/5-another-kind-of-tree.png) | ![typing](shots/6-typing.png) |
| Projects are held by an alder, not a birch. | `/` and you type instead. The line says where it would take you. |
| ![list](shots/7-plain-list.png) | ![phone](shots/8-phone.png) |
| `i`, or scripts off: the same places and things as a plain page. | 390 wide. Tap a place, tap a thing; swipe walks. |

Keys: `↑` `↓` (or `k` `j`) choose: a place, or a thing in a place. `Enter` goes in, then reads. `Esc` is one step back out. `←` `→` (or `h` `l`) walk to the next place. `1` to `5` go straight to a place. `[` `]` step to the neighbouring thing while reading. `/` types. `i` is the plain list. `?` lists these. A pointer works too: a row in the pane, a tree, a name on the map, or either side of the window.

## What changed in the second pass

- **The wood is quieter and deeper.** No tree is white-hot at rest. There is a third row between the far one and yours, and whips in front; most trees are cool, and some carry a little pink or gold. Only the place you have chosen is lit, in its own light.
- **Arriving says what you can do.** With nothing chosen the pane is `spriggan:~ $ ls`: the five places, the site's own line under them, and which keys choose. Before, the page opened already standing inside one place, and nothing said there were others.
- **Two levels, as a file system has.** `~` holds places; a place holds things. `Enter` always goes one step in and `Esc` always one step out, and the line at the foot says the path.
- **A map.** Along the foot, the same thirteen trees in small, the places named and numbered under theirs, a mark where you stand and a line for how much of the row the window shows. A name on it is a way to go there.

## What the mock decides

**The grove is planted on its own.** `STAND` in `site/grove.js` is thirteen trees along the row you walk, with alders and a far row behind them. It is not counted from the posts. Writing more does not add a tree; planting a tree is a separate act, and the table can grow or change kinds when the grove should.

**A place is a tree, and things are assigned to places.** `PLACES` in `build.mjs` says which tree each place is and what goes to it. Today that is five places: three hold the eight posts by what they are about, one holds the two projects, one holds the about card. A place with a single thing is allowed, so "one post, one tree" is the same table with more rows.

**A kind of place can be a kind of tree.** The projects are on an alder with gold catkins; writing is on birches. The planting table carries the kind, so a later sort of node (a talk, a tool, a photograph, a guestbook) can have its own tree without touching the walking.

**The terminal is a listing, at both levels.** At `~` it shows `spriggan:~ $ ls` and the places. In a place it shows `spriggan:~/place $ ls`, the files, and the chosen one's title and opening. It is drawn in dots on the canvas, and inside a place it takes that place's light.

**Reading happens in a frame over the grove.** The frame is ordinary HTML, so text selects, links work and a screen reader reads it. It unrolls from the top edge, takes the tree's light, and a sheet of light joins it to the tree. On a narrow window it takes the whole window and has a close control.

**Typing is a third way in, not a second site.** `cd building`, `open tailscale`, or part of any name. The wood answers by walking there or opening the thing. There is no scrollback and no separate terminal screen.

**The list underneath is the truth.** The page is a real list of places and links. The wood is a view over it: walking moves keyboard focus along the real links, so Tab, Enter and a screen reader work without extra wiring. With scripts off you get the list, and every thing has a page of its own (`site/posts/*.html`).

**The address says where you stand.** `#/` is the grove, `#/building` is inside a place, `#/building/github-pages-revamp-plan` is a thing open. Back is one step out, the same as `Esc`. A link to a thing opens the grove at its tree with the frame open.

## The stack today, measured

From `main` at `c6b07f9`:

| | today | the mock |
|---|---|---|
| dependencies | 60, and 11 for development | 2, at build time only (`marked`, `gray-matter`) |
| source | 9,623 lines in 95 files under `src/` | 732 lines in 3 files, and the dot kit (4 files, 103 KB) |
| script sent to a reader | one bundle of 2,569,808 bytes | 135 KB in five plain files |
| the page as served | 1,462 bytes with no content in it | the list of places and things, as HTML |
| build | `build-posts.js`, `tsc`, Vite, Tailwind | one Node script of 161 lines |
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

- Only headless Chromium, at 1440 by 900, 1100 by 640 and 390 by 844. No Safari, no Firefox, no real phone, no screen reader.
- Drawing the wood took about 1.0 s in that browser at 1440 by 900 (0.8 s before the extra rows). I have not measured a slow machine.
- Swipe and wheel are written and not exercised; my walk used keys, clicks and taps.
- In a window too small for the pane to stand clear of the tree (1100 by 640 is one), the pane covers the twig it springs from and the sheet of light is left out.
- No feed, no 404 and no cover images exist in the mock.
- The dot kit is copied from Grove's `docs/moodboard/` as it stood today. If this becomes the site, where the kit lives is a decision for both projects.

## Rebuild

    cd docs/grove-mocks && npm ci && node build.mjs

`build.mjs` reads `content/posts/`, writes `site/index.html` and the pages, and copies the kit from a Grove checkout when one is at `GROVE_KIT` (it is committed here, so the build runs without one).
