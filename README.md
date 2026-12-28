# Building Orbit

A static journal by Rudra Prajapati. The generated HTML, CSS, JavaScript, SVG and PNG files work without a framework, installation or network access.

## Local reading

From the repository root run

```sh
cd apps/anthropic/orbit-journey
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit http://127.0.0.1:8000/ or open index.html directly. Clipboard access works best on localhost or HTTPS. Serve only the journey directory. Never serve the surrounding agent folder or local logs.

## Authoring

- book/journal.txt holds the 13 chapters. A line starting with @ opens a chapter. # starts a linked section. ! invokes a figure or an end note. The pipe character separates fields.
- book/build.mjs generates the static pages, navigation and reading times. book/figures.mjs renders diagrams and tables. book/art.mjs draws the orbital cover in SVG.
- book/data.mjs selects fields from the archived trajectories and writes assets/data/results.js. Rebuild only from reviewed, sanitized benchmark records. Check new paths and search terms manually before publishing changes.
- assets/js/main.js controls reading, theme, dialogs, clipboard and simulations. explorer.js filters the measured records. Shared style tokens live in assets/css/main.css.
- sources.md drives the public sources page. social-posts.md contains four unpublished drafts.
- The three source diagrams in assets/diagrams are unchanged PNG exports. The social image is a 1200 by 630 Chromium capture of book/preview.html. To refresh it, open that page at 1200 by 630 with 1× scale and capture the viewport in light mode.

Run these commands from this directory with Node 22 or newer and the original repository data present. Neither script contacts a provider.

```sh
node book/build.mjs
node book/check.mjs
```

## Publishing later

The local build uses relative paths because no public URL was supplied. Before publication, regenerate with the actual absolute HTTPS base URL, including any subdirectory and excluding index.html. For example, replace the sample domain in the following command.

```sh
node book/build.mjs https://example.org/orbit-journey
node book/check.mjs
```

This adds canonical URLs, Open Graph URLs and absolute preview image URLs for crawlers. Deploy only index.html, assets/, introduction/, v1/, v2/, context-engineering/, v3/, benchmarks/ and sources/. No SPA fallback is required. Do not include the private repository, original session files or provider configuration.
