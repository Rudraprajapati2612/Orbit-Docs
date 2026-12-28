# Orbit migration inventory

Each HTML path identifies the private source used for the new route. The table counts original article elements before additions. Paragraphs include the initially empty live region in the retrieval cycle. Figures include the cover plate. The code column counts static blocks. Links include citations and chapter navigation inside the article.

All routes share the site header, search, drawer, theme, footer, mark.svg and original CSS tokens. The cover uses the original plate and extracted planet.svg. The explorer imports the complete reviewed projection in assets/data/results.js. Each route also has a numbered social image matching the registry order.

Legacy URL | Next route | Title | Part | Components and figures | Original images | Paragraphs | Tables | Figures | Code | Images | Links | Extraction parity
--- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---
/index.html | / | Building a Coding Agent From Scratch | Journal | Orbit, timeline | — | 8 | 0 | 1 | 0 | 0 | 21 | Pass
/introduction/why-orbit.html | /introduction/why-orbit | Why I built my own coding agent | Foundations | Reader, Chapters, Toc, diagram | — | 11 | 0 | 1 | 0 | 0 | 3 | Pass
/v1/architecture.html | /v1/architecture | Designing my first agent | V1 · The first harness | Reader, Chapters, Toc, diagram, snippet | — | 12 | 1 | 5 | 3 | 0 | 3 | Pass
/v1/benchmarks.html | /v1/benchmarks | Putting V1 to the test | V1 · The first harness | Reader, Chapters, Toc, bars | — | 11 | 1 | 1 | 0 | 0 | 3 | Pass
/v1/failures.html | /v1/failures | Where my first approach failed | V1 · The first harness | Reader, Chapters, Toc, diagram, snippet | — | 13 | 0 | 3 | 1 | 0 | 3 | Pass
/v2/improvements.html | /v2/improvements | Rethinking the architecture | V2 · Retrieval and evaluation | Reader, Chapters, Toc, diagram original, diagram | /assets/diagrams/image.png, /assets/diagrams/image2.png | 11 | 1 | 3 | 0 | 2 | 3 | Pass
/v2/architecture.html | /v2/architecture | How the new harness works | V2 · Retrieval and evaluation | Reader, Chapters, Toc, diagram, snippet | — | 13 | 0 | 3 | 1 | 0 | 3 | Pass
/v2/evaluation.html | /v2/evaluation | Did V2 actually improve performance? | V2 · Retrieval and evaluation | Reader, Chapters, Toc, bars | — | 15 | 3 | 1 | 0 | 0 | 4 | Pass
/context-engineering/expensive-session.html | /context-engineering/expensive-session | One prompt, almost 200,000 tokens | Context engineering | Reader, Chapters, Toc | — | 10 | 1 | 0 | 0 | 0 | 3 | Pass
/context-engineering/token-consumption.html | /context-engineering/token-consumption | A window is different from a running total | Context engineering | Reader, Chapters, Toc, snippet, sim | — | 12 | 0 | 2 | 1 | 0 | 3 | Pass
/context-engineering/context-manager.html | /context-engineering/context-manager | Inside my ContextManager | Context engineering | Reader, Chapters, Toc, snippet, diagram, budget, pruning, diagram original | /assets/diagrams/image3.png | 11 | 0 | 7 | 2 | 1 | 3 | Pass
/context-engineering/failure-analysis.html | /context-engineering/failure-analysis | When saving context creates more work | Context engineering | Reader, Chapters, Toc, cycle | — | 12 | 1 | 1 | 0 | 0 | 3 | Pass
/v3/proposed-architecture.html | /v3/proposed-architecture | Orbit V3 — Designing for context efficiency | V3 · Proposed work | Reader, Chapters, Toc, diagram | — | 11 | 1 | 1 | 0 | 0 | 3 | Pass
/v3/evaluation-plan.html | /v3/evaluation-plan | How I will evaluate V3 | V3 · Proposed work | Reader, Chapters, Toc | — | 10 | 2 | 0 | 0 | 0 | 4 | Pass
/benchmarks/index.html | /benchmarks | Benchmark explorer | Journal | Explorer | — | 3 | 0 | 0 | 0 | 0 | 3 | Pass
/sources/index.html | /sources | Sources & methods | Journal | Evidence | — | 14 | 0 | 0 | 0 | 0 | 1 | Pass
Total | 16 routes | | | | | 177 | 11 | 29 | 8 | 3 | 66 | Pass

The separate book/preview.html artwork template maps to /social/0.png. It was excluded from article counts. The normalized extraction check covers all blocks in order, omitting added timeline links and the separately preserved SVG. The Playwright suite independently compares the rendered pages with the source HTML and verifies local destinations and fragments.
