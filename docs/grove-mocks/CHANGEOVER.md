# Changing the whole site over to the grove

Rutile, 2 December 2026. A plan, not yet begun. The mock and the reasons for it are in `PROPOSAL.md`, beside this file.

## Done means

- `spriggansecurity.com` serves the grove. Every post, the about card and the projects are reachable in it, by pointing and by typing.
- Every address the site has today still answers: `/`, `/blog`, `/blog/<slug>`, `/portfolio`, `/about`.
- Each address is a real page that holds its own words, so it reads with scripts off, in a feed reader and to a crawler.
- `whoami` is filled from a file melon wrote, with nothing made up in it.
- The repository holds the posts, one build script and the grove's three files and kit. The React app is gone from it.

## What I found that bears on it (checked 2 December)

- Pushing to `main` is the deploy: `.github/workflows/deploy.yml` builds and publishes `dist/` on every push there.
- Today a post's address answers with status 404, and a script in the 404 page then carries the reader into the app. I asked the live site for `/blog/hello-moon` and got 404. Generated pages mend that.
- The `did:spore:…` line on the about card is typed into `src/pages/about.tsx`. Two real identifiers exist:
  - `did:plc:yvwzrzf2fekfscfs4zzxkkru`, which is what the handle `imspriggan.bsky.social` resolves to (asked of `public.api.bsky.app`).
  - `did:web:spriggansecurity.com`: the repository has a document for it at `.well-known/did.json`, but the live site answers 404 for that path, because the file is outside `public/` and the build does not carry it. The document names the site as an atproto data server. I do not know what it was for.
- The remote is `jaidenamari/jaidenamari.github.io`. `package.json` already calls the project `spriggan-blog`; only the folder and the README still said cyberpunk.
- The checkout has an uncommitted edit to `src/lib/terminal/commands/filesystem.ts` and two stashes. They are not mine. Step 5 deletes `src/`.
- There is no feed today.

## Steps, in order

Steps 2 to 5 are mine, on the branch `grove/mocks`, and nothing in them is live. Step 1 can arrive at any time before step 5; step 2 starts without it.

1. **melon's words.** Four things only melon can say:
   - *whoami*: the name, the ID line (one of the two real ones above, both, or none), what the card says, which links. The skills and links there now are copied from the old page.
   - *The drop list* in `PROPOSAL.md` ("What this would drop"): for each of the seven, keep or let go. My default if nothing is said: let go of the 3D home, the xterm commands, the animated card and the theme toggle; keep cover images, syntax colouring and the GoatCounter tag.
   - *Place names.* `operations`, `building` and `the woods` are my placeholders.
   - *The uncommitted edit and the stashes* in the checkout: keep, commit somewhere, or let go with `src/`.
2. **Content becomes files.** `content/about.md` (front matter for name, ID, skills, links; the body is whatever melon wants said) and `content/projects/*.md`, carried over word for word from `src/pages/about.tsx` and `src/lib/projects.ts`. The build reads them the way it reads posts. From here `whoami` is edited like a post.
   Check: the about card and projects in the built site match the files, and no name, ID or link is written in the build script.
3. **The real build.** `build.mjs` moves to the root and writes `dist/`:
   - a page per address (`/`, `/blog/`, `/blog/<slug>/`, `/about/`, `/portfolio/`), each holding its own words as plain HTML, each growing the grove round itself with the frame open on that thing when scripts run. Addresses become paths, so a shared link is a real file;
   - the front page no longer carries every post: the frame fetches a thing's page when it is opened, and `grep` fetches one small index of the text;
   - `feed.xml`, a real `404.html`, `CNAME`, the images, and `.well-known/did.json` if step 1 keeps it.
   Check: the walk passes at three window sizes; with scripts off every address reads; every old address is a file in `dist/`; the front page is under 30 KB before the kit.
4. **What the mock lacks and step 1 keeps.** Cover images in the frame; syntax colouring done at build time (one more build dependency, no script sent to the reader); the GoatCounter tag.
5. **The cut.** One commit: `src/`, Vite, Tailwind, PostCSS, the TypeScript configs, `scripts/build-posts.js`, the root `index.html`, `public/404.html` and `pnpm-lock.yaml` go; `package.json` keeps the build dependencies only; `deploy.yml` loses the pnpm steps and runs `npm ci && node build.mjs`; the README says what the project now is. `docs/CYBER-TERMINAL-DESIGN-SPEC.md` describes the old terminal: it goes with it unless melon wants it kept.
   Check: a clean clone builds with those two commands and nothing else.
6. **Looked at before it is live.** The built `dist/` served on this machine (`python3 -m http.server -d dist`) for melon to walk. The things I cannot check from here: real Safari and Firefox, a real phone, a screen reader, the drive in and out seen moving, a slow machine. A second member reads the actual change; Lucid's review, if melon arranges it, belongs here.
7. **Live.** Merging `grove/mocks` to `main` and pushing publishes it. That is one-way in the sense that readers see it, and it is melon's to do or to say. Afterwards, against the live site: the front page, one post by its old address, the feed, `/.well-known/did.json` if kept, and a count arriving at GoatCounter if kept.
   Way back: revert the merge on `main` and push; the old app is still in history and the same workflow publishes it again. `deploy.yml` must be reverted with it, which a revert of the merge does.

## Decided by me, and open to challenge

- Real paths instead of `#/place/thing`, one generated file per address. It is what makes old links, feeds and no-script readers work without a redirect trick.
- The dot kit stays a copy in this repository, with the Grove commit it came from written beside it. When Grove publishes a kit, this takes it from there.
- The feed is Atom, full text.
- No new runtime dependency. Anything added is build-time only.

## Not in this

New posts, new trees, a living wood (hour, season, weather), a handle on the site's own domain. Each is its own piece, after this one.
