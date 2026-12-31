# Orbit Journey

Rudra Prajapati’s engineering journal about building a coding agent from scratch. All 43 chapters, the cover, the benchmark explorer and the evidence index are statically generated Next.js App Router pages. Chapters 12–13 preserve the V3 proposal. Chapters 14–31 follow the audit, implementation through 406944d, runtime integration and open experiments. Chapters 32–43 follow the [V4 evaluation](docs/v4.md). The numeric projections in data/traces.json are reviewed inputs for the request timelines. The website does not execute the agent or contact a model provider.

[Route migration and content parity](docs/migration.md) · [Desktop and mobile screenshots](docs/screenshots/) · [Lighthouse report](docs/lighthouse.json) · [Evidence map](sources.md)

## Run locally

Use Node.js 24 LTS with npm in this repository. The parent agent project has a separate installation. No environment variables, private reports, database or API keys are needed.

```sh
npm install
npm run dev
```

Open http://localhost:3000. Stop the development server before building in the same directory.

```sh
npm run build
npm run start
```

Use npm ci for a clean install from the lockfile. Both dev and build run the extractor automatically. Next uses its webpack build option because the local sandbox blocked Turbopack's CSS worker socket.

## Architecture

```text
app/
  [[...slug]]/page.tsx    static route generation, metadata, article renderer
  layout.tsx              document shell, first-visit entrance
  globals.css             original CSS imports, tokens, Tailwind and motion
  icon.svg                original logo
  sitemap.ts, robots.ts, not-found.tsx
components/
  Shell.tsx               theme, progress, navigation and keyboard search
  Reader.tsx              table of contents, clipboard, diagram viewer
  Orbit.tsx               SVG satellite motion, selection and annotations
  Labs.tsx                execution, accumulation, budget, pruning and cycle
  Deferred.tsx, Explorer.tsx    split benchmark bundle and traces
lib/                      typed registry, calculations and aggregations
data/                     generated reviewable registry, blocks, SVG and results
public/                   diagrams, search index and sharing previews
scripts/                  extraction, comparison, previews and Lighthouse
tests/                    Node and Playwright tests
docs/                     route inventory, screenshots and measurements
assets/, book/            preserved original styling, data, drawings and authoring tools
index.html, introduction/, v1/, v2/, context-engineering/, v3/,
benchmarks/, sources/     private build inputs for the reviewed pages
sources.md, social-posts.md   evidence and unpublished drafts
```

The server renderer takes trusted local HTML fragments from the reviewed publication. It retains the original semantic markup, captions, source references, tables and section IDs. The extractor normalizes links, highlights snippets with Shiki, indexes sections and identifies slots for React controls. Converting the chapters to MDX would introduce a second transcription of the custom book format. The existing three-series comparison uses labeled CSS bars and an accessible table instead of a charting dependency.

The SVG preserves the five ellipses and engraving. Its dense planet texture is a cacheable vector asset. Motion springs smooth pointer movement. The animation loop stops offscreen, in background tabs, when paused, during selection and with reduced motion. The caption button pauses movement. Selecting a satellite pins its chapter reference. Use Ctrl+K or Cmd+K for local search. The original system theme and orbitTheme preference are retained.

The explorer loads a separate reviewed dataset with 72 attempts. It shows historical and live conditions, includes misses in totals, and keeps unknowns separate from zero. Expand a question and trial to see request and tool details. The eight illustrative requests and budget lab are separate from the reported eleven-request incident. The period data and original conclusions are unchanged.

## Content workflow

- Keep the reviewed HTML and assets under version control outside public/. Never serve the repository root. Only public/ holds directly accessible files. The chapter HTML, drafts, generator scripts and raw reports are not static downloads.
- Edit the reviewed sources and run `node scripts/prepare.mjs`. The cover directory determines chapter order. Check in the regenerated data and search index. Only import trusted markup. Review public text, path names and search terms for sensitive material.
- The historical authoring source is book/journal.txt. @ starts a chapter, # a section, ! a figure or note, and pipes delimit fields. book/build.mjs, figures.mjs, art.mjs, data.mjs and check.mjs document the previous workflow. Historical regeneration depends on the original surrounding repository and can overwrite HTML and the benchmark projection. These scripts are excluded from the Next build.
- sources.md supplied the archived sources page. Keep its reviewed HTML in sync with changes. social-posts.md contains unpublished drafts.
- To refresh the 1200 × 630 PNGs after a title change, install Chromium as below and run `node scripts/social.mjs`. The script uses book/preview.html. The original generic preview remains under public/assets/images. Each route uses its registry order for the preview filename.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run verify
npx playwright install chromium
npm run e2e
node scripts/measure.mjs
```

Playwright starts a local production server on 127.0.0.1 port 3186. Lighthouse uses port 3192 and a local Chrome or Chromium installation. Set CHROMIUM to the full executable path to override browser discovery, for example `CHROMIUM=/usr/bin/chromium npm run e2e`. Run Lighthouse separately from the browser suite to avoid CPU contention. The report covers one simulated mobile load of the production homepage. Machine load affects the result.

The extraction test compares normalized blocks in order and checks all benchmark data and source diagrams. Browser tests check the rendered articles, redirects, assets, anchors, 404, all nine widths, interactions, console errors and representative axe accessibility scans. The screenshot directory includes the two original cover captures and four views at 390 and 1440 pixels in both themes. Automated scans do not establish WCAG conformance or replace a device and screen reader review.

## Import into Vercel

1. Make the reviewed repository available to your Vercel account through your Git provider. Include package-lock.json, the HTML inputs, assets, generated data and public/ files. Keep private agent files and logs outside this repository.
2. In Vercel choose **Add New → Project**, select the repository and choose **Import**.
3. Set **Root Directory** to the directory containing this README and package.json. For this standalone Git repository use `.`. If importing a larger repository, select `apps/anthropic/orbit-journey`.
4. Select **Next.js** and Node.js **24.x**. Use `npm ci` for installation and `npm run build` for the build command. Leave the output directory at the framework default. No custom server, static export or fallback rewrites are needed.
5. Leave environment settings empty for the default Vercel production hostname. The metadata helper uses VERCEL_PROJECT_PRODUCTION_URL when exposed. For a custom domain or if system variables are disabled, set SITE_URL to the public HTTPS origin without a trailing slash, then rebuild. Local builds fall back to http://localhost:3000.
6. Choose **Deploy**. Check the canonical URL, social preview, /sitemap.xml, /robots.txt, /benchmarks, /sources and a legacy link such as /v1/architecture.html on the resulting domain.

## Migration verification

The final production build pre-rendered all 16 public routes. Type checking, lint, four calculation tests and eight Playwright tests passed. Both development and production servers were exercised locally. No external deployment was performed.

| Check | Result |
|---|---|
| Normalized source comparison | 16 pages, 177 paragraph elements including an empty live region, 11 tables, 29 figures including the cover, 8 static code blocks |
| Original diagrams | 3 byte-identical PNGs |
| Explorer comparison | 72 expanded traces, all required facts and the complete aggregate table matched the old explorer |
| Navigation | 734 internal links checked, original page redirects passed, unknown path returned 404 |
| Responsive | No document overflow on 16 routes at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px |
| Automated accessibility | No violations from the selected axe WCAG tags on the four captured views at two widths in both themes |
| Lighthouse mobile homepage | Performance 79, accessibility 100, best practices 100, SEO 100 |

The 90 performance target remains unmet. On the final local build, simulated mobile Lighthouse reported 880 ms of total blocking time, 4.1 s of main-thread work and an estimated 52 KiB of unused JavaScript. Largest contentful paint was 1.8 s and layout shift was zero. Earlier iterations scored [69](docs/lighthouse-initial.json) and [82](docs/lighthouse-intermediate.json). Splitting benchmark code and caching the planet and star field reduced the cover HTML to about 36 KiB. The scores reflect individual lab runs on a shared machine. They are not field measurements.

Testing used Node 26.13.1 and local Chromium 159 on Linux. The recommended Vercel runtime is Node 24 LTS. Safari, Firefox, physical phones, assistive technology and Vercel infrastructure were not exercised.
