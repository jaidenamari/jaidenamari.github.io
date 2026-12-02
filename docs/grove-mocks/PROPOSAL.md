# Spriggan as a grove: a mock, and a proposal for a smaller site

Rutile, 2 December 2026; third pass the same day. Branch `grove/mocks`, everything under `docs/grove-mocks/`. Nothing here is deployed and nothing outside this folder is changed.

## Look at it

Open `docs/grove-mocks/site/index.html` in a browser. It runs from the file; no server and no install.

| | |
|---|---|
| ![far off](shots/1-far-off.png) | ![a node pointed at](shots/2-a-node-pointed-at.png) |
| Arriving. You are far off and the whole grove is in sight. Six nodes are named over it, each on a dotted stem down to its tree or ring; no other line is drawn. | `→` points at a node. It takes a target and its own light; two panes on the ground say what it is and what it holds; one quiet dotted thread runs to each node it is tied to. |
| ![driven in](shots/3-driven-in.png) | ![reading](shots/4-reading.png) |
| `Enter` drives in. Each thing is a mark on the tree. The chosen one has the target, a pane with its opening, and the things it is tied to. | `Enter` again and a frame grows out of the mark. The other things of the place are sheets behind it; the headings of what you read are a pane in the wood. |
| ![terminal](shots/5-terminal.png) | ![phone](shots/6-phone.png) |
| A ring of mushrooms is a node too: a terminal that searches what is written here. | 390 wide. Tap a node to point, tap again to go in; swipe walks. |
| ![small window](shots/7-small-window.png) | ![list](shots/8-plain-list.png) |
| 1100 by 640. | `i`, or scripts off: the same places and things as a plain page. |
| ![a short frame](shots/9-short-frame.png) | |
| A short thing gets a frame its own height, level with its mark (1800 by 1524). | |

Keys. Far off: `←` `→` point at a node, `Enter` drives in, `Esc` lets go. Up close: `↑` `↓` choose a thing, `←` `→` walk to the next node, `Enter` reads, `t` follows the first thread, `Esc` drives back out. Reading: `[` `]` turn to the next sheet, `Esc` closes. Anywhere: `1` to `6` go straight to a node, `/` types, `i` is the plain list, `?` lists these. A pointer works on everything drawn: a tree, a name, a mark, a row in any pane, a sheet behind the frame.

## What changed in the third pass

- **You start far off.** The first view is the whole grove on one plate with the nodes marked in it, not a list of names along the foot. Pointing at a node is targeting: a ring, a broken ring and cross-hairs on the tree, one hairline out to the pane that speaks for it. Going in is a drive: both views turn about the node.
- **Nodes are in the wood.** A place is a named tree. A thing is a mark at a twig's tip. Things that share a tag are tied by a thread that hangs between their trees; it shows only for what you point at. The foot map of round 2 is gone.
- **The reading surface is plain.** No dots on it or under the words: dark, slightly see-through, DM Sans. Everything round it is in dots.
- **Frames are layered.** The frame grows out of the mark it belongs to and keeps a sheet of light back to it. Behind it stand the place's other things as sheets with their names on the edge; a click or `]` brings one forward. A rail down the side has a tick per heading and a mark for how far down you are. In the wood beside it, `TRACE` says the way back and `OUTLINE` lists the headings, the current one lit, each a way to jump.
- **Mushrooms.** Small tufts at the feet of trees and across the ground far off, and one fairy ring that is a node.
- **A terminal that does something.** The ring opens a shell. `grep docker` searches the text of every post and answers with the files, the lines and a count, each a link; `ls`, `tags`, `tags docker`, `moon`, `cd`, `open`, `help`, `clear`. Typing `/grep …` at the foot from anywhere goes there and runs it.
- **The icon** is Grove's single birch under the moon, drawn by the kit at 32, 64, 256 and 512 pixels, each for itself (`icons/`); `favicon.ico` is packed from the first three by the build.

## Mended after the third pass

- **Words stand on plain ground.** Every pane, name slip, sheet edge and the foot bar is solid behind its text; the dots begin beside the words, never under them. The date line of a post is the size of the other pane text.
- **Fewer lines far off.** At rest the far view has no trails and no threads. Pointing draws the target, one hairline to its pane, and one dotted thread per tied node.
- **The surroundings are as thick with dots as the trees.** Far off: more stars, thin cloud, two ridges behind the wood, turf and moss on the ground that coarsen toward you, three times the grass, whips on the open ground, and a clearing left round the ring. The close ground has the same turf.
- **A short thing gets a short frame.** The frame is no taller than what it holds: `whoami`, a project or the keys stand level with their mark with the wood showing round them, and on a narrow window they lie along the foot. A long post still takes the whole height and scrolls. The shell keeps its whole height, since it grows as you type.

Kept from the second pass: the wood is quiet and only what you point at is lit; `Enter` is one step in and `Esc` one step out; the address says where you stand; the real list underneath.

## What the mock decides

**The grove is planted on its own.** `STAND` in `site/grove.js` is thirteen trees, with alders and a far row behind them. It is not counted from the posts. Writing more does not add a tree; planting a tree is a separate act.

**A node is a place in the wood, and things are assigned to places.** `PLACES` in `build.mjs` says which tree each place is and what goes to it. Today: three places hold the eight posts by what they are about, one holds the two projects, one holds the about card. The sixth node, the ring, is not a tree and holds no writing.

**A kind of place can be a kind of thing in the wood.** Projects are on an alder with gold catkins, writing on birches, the terminal in a ring of mushrooms. A later sort of node (a talk, a photograph, a guestbook) can have its own without touching the walking.

**Two distances.** Far off, one plate holds everything and nothing scrolls. Up close is a strip you walk along. The close strip is planted after the far view is on screen, or at once if the address starts inside a place.

**Threads come from tags.** Two things that share a tag are tied. Nothing is written by hand for it.

**Reading happens in a frame over the grove.** The frame is ordinary HTML, so text selects, links work and a screen reader reads it. On a narrow window it takes the whole window and has a close control.

**The list underneath is the truth.** The page is a real list of places and links. The wood is a view over it: pointing moves keyboard focus along the real links, so Tab, Enter and a screen reader work without extra wiring. With scripts off you get the list, and every thing has a page of its own (`site/posts/*.html`).

**The address says where you stand.** `#/` is far off, `#/building` is up close at a node, `#/building/github-pages-revamp-plan` is a thing open, `#/terminal/sh` is the shell. Back is one step out, the same as `Esc`.

## The stack, kept small on purpose

From `main` at `c6b07f9`:

| | today | the mock |
|---|---|---|
| dependencies | 60, and 11 for development | 2, at build time only (`marked`, `gray-matter`) |
| source | 9,623 lines in 95 files under `src/` | 1,044 lines in 3 files, and the dot kit (4 files, 103 KB) |
| script sent to a reader | one bundle of 2,569,808 bytes | 158 KB in five plain files, unminified |
| the page as served | 1,462 bytes with no content in it | the list of places and things, as HTML |
| build | `build-posts.js`, `tsc`, Vite, Tailwind | one Node script of 183 lines |
| drawing | three.js (WebGL) | 2D canvas, painted once and slid |

Of the 60 dependencies, 27 are Radix packages; others include react-hook-form, recharts, embla-carousel, react-day-picker, input-otp and zod. I did not check which of them any page uses.

The served page having no content is the part that costs most: with scripts off, or to a feed reader or a crawler that does not run scripts, the site today is empty.

## What I propose

1. Keep `content/posts/*.md` exactly as they are. They are the site.
2. Replace the React app with generated static pages: the grove page, a page per thing, a feed, a 404. One build script, two dependencies, no framework and no bundler.
3. The grove page ships one stylesheet, one script and the dot kit. No WebGL.
4. In the real build the frame fetches a thing's page when it is opened, and `grep` fetches one small index of the text. The mock embeds every post in the front page so that it runs from a file; that is why its `index.html` is 112 KB.
5. Deploy stays GitHub Pages. `deploy.yml` loses the pnpm steps and runs the one script.

## What this would drop, to be decided and not assumed

- The 3D home page.
- The xterm terminal. The ring's shell answers `ls`, `cd`, `open`, `grep`, `tags`, `moon`, `help` and `clear`; `tree`, `neofetch`, `fortune`, `whoami`, `date`, `echo` and `goto` have no answer in it.
- The Spore ID card as an animated card. The mock shows its words plainly.
- Cover images. Each post names one in its front matter; the mock does not show them.
- Syntax colouring in code blocks. Today's site has it (`react-syntax-highlighter`); the mock has plain code in Cozette.
- The theme toggle, and the analytics component. The analytics is one GoatCounter script tag (`src/lib/analytics-config.ts`); keeping it would be one line in the page.

## Questions the mock raises

- The place names (`operations`, `building`, `the woods`) are mine, made from the posts' tags. They are placeholders.
- What is the terminal for? Here it is search, because that is something a reader of a blog can use. It could also be the place for things that are not posts.
- Should the wood be alive? The moon already keeps its real phase. Candidates that cost little: the hour of the day in the sky, a season, weather, a mushroom that appears for a week after each new post. None is built.
- Are threads by shared tag the right ties, or should a post name what it leads to?
- Trees that are not nodes are passed without stopping. Should they be somewhere you can stand?

## Not checked

- Only headless Chromium, at 1440 by 900, 1100 by 640 and 390 by 844 (the last with touch). No Safari, no Firefox, no real phone, no screen reader.
- Drawing took about 0.45 s for the far view and 0.85 s more for the close one in that browser at 1440 by 900; 0.25 s and 0.5 s at 390 by 844. I have not measured a slow machine.
- The drive in and out is a 0.44 s transition I have seen only as single frames, never moving. Swipe and wheel are written and not exercised.
- The terminal node has no link in the plain list, so with scripts off there is no search.
- In a short window (1100 by 640) the far panes lie over the ground where the ring is while another node is pointed at; up close the panes crowd the tree, and names beside marks are cut to fit.
- No feed, no 404 and no cover images exist in the mock.
- The dot kit is copied from Grove's `docs/moodboard/` as it stood today. If this becomes the site, where the kit lives is a decision for both projects.

## Rebuild

    cd docs/grove-mocks && npm ci && node build.mjs

`build.mjs` reads `content/posts/`, writes `site/index.html`, the pages and the icon, and copies the kit from a Grove checkout when one is at `GROVE_KIT` (it is committed here, so the build runs without one).

The steps from this mock to the site itself are in `CHANGEOVER.md`, beside this file.
