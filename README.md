# spriggan-blog

The source of [spriggansecurity.com](https://spriggansecurity.com): a blog drawn as a grove. Plain HTML, CSS and JavaScript; one Node script builds it; nothing but files is sent to a reader. How it is meant to work, and why, is in [`docs/DESIGN.md`](docs/DESIGN.md).

## Write

| to | do |
|---|---|
| add a post | a Markdown file in `content/posts/`. Front matter: `title`, `date`, `tags`, optionally `coverImage` and `draft: true`. Its address is `/blog/<file name>/`. |
| add a project | a Markdown file in `content/projects/`: `title`, `made` (a list), `url`, `order`. |
| change whoami | `content/about.md`: the front matter is the card, the body is the words. |
| move a post to another place | a post goes to the first place that has one of its tags: `PLACES` and `ORDER` at the top of `build.mjs`. |

A cover is shown as a low strip, so a small copy is sent when one exists beside the original at `public/images/blog-covers/small/<name>.jpg`. Without one the original is sent, whatever it weighs. To make one on a Mac:

    sips -Z 720 -s format jpeg -s formatOptions 70 public/images/blog-covers/<name>.png --out public/images/blog-covers/small/<name>.jpg

## Build and look

    npm ci
    node build.mjs
    python3 -m http.server -d dist 4173      # then http://localhost:4173

`dist/` is the whole site: one page for every address, `feed.xml`, `404.html`, `grep.json` (what the terminal searches), the script, the stylesheet and the dot kit. Addresses are absolute, so it needs a server; it does not open from the file.

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`, which builds and publishes `dist/` to GitHub Pages.
The repository's Pages source is "GitHub Actions", so that workflow is the only thing that publishes. The domain
(`spriggansecurity.com`) is set in the Pages settings; no `CNAME` file is needed or read.

## Where things are

    build.mjs        content/ -> dist/. Places, addresses, the feed.
    content/         posts, projects, about.md. The site's words.
    site/grove.js    the wood: planting, drawing, walking, the frame, the terminal
    site/grove.css   both the wood and the plain pages
    site/dither/     a page that is a tool: a picture into dots, in the browser, nothing sent
    site/kit/        Grove's dot kit and fonts, and motes' files, as vendored (docs/DESIGN.md says from where)
    site/icons/      the birch under the moon, drawn at each size; marks.js, the signs beside whoami's links; card.png, what a pasted link shows
    public/          pictures; only pictures a post names are copied to dist/
