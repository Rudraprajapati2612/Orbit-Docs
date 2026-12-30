import { load } from "cheerio";
import { readFileSync as read, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { pages } from "../lib/pages";
import content from "../data/content.json";
import bench from "../data/results.json";
const norm = (x: string) => x.replace(/\s+/g, " ").trim();
assert.equal(pages.length, 34);
assert.deepEqual(
  bench,
  JSON.parse(read("assets/data/results.js", "utf8").trim().slice(20, -1)),
);
for (const p of pages) {
  const old = load(read(p.file, "utf8"));
  old(".plate").remove();
  old("br").replaceWith(" ");
  const main = old(p.group ? "article" : "main");
  const blocks = content[p.route as keyof typeof content];
  const originalBlocks = blocks.map((b) => {
    const fragment = load(b.html, null, false);
    fragment(".lesson,.related").remove();
    return { ...b, html: fragment.root().html()! };
  });
  const migrated = load(
    originalBlocks
      .map((b) => "<" + b.tag + ">" + b.html + "</" + b.tag + ">")
      .join(""),
  );
  assert.deepEqual(
    originalBlocks.map((b) => norm(load(b.html, null, false).root().text())),
    main
      .children()
      .toArray()
      .map((el) => norm(old(el).text())),
    p.file,
  );
  for (const tag of [
    "p",
    "table",
    "pre",
    "figure",
    "figcaption",
    "img",
    "a",
    "details",
    "h2",
  ])
    assert.deepEqual(
      migrated(tag)
        .toArray()
        .map((el) => norm(migrated(el).text())),
      main
        .find(tag)
        .toArray()
        .map((el) => norm(old(el).text())),
      p.route + tag,
    );
  for (const path of p.assets)
    assert.deepEqual(read("public" + path), read("." + path));
  console.log(
    p.route,
    main.find("p").length,
    "paragraphs",
    main.find("table").length,
    "tables",
    main.find("figure").length,
    "figures",
  );
}

// Keep an auditable per-route inventory beside the visual captures.
const report = pages.map((p) => {
  const doc = load(read(p.file, "utf8"));
  const root = doc(p.group ? "article" : "main");
  const components = [
    p.group
      ? "Reader, Chapters, Toc"
      : p.order === 0
        ? "Orbit, timeline"
        : p.route === "/benchmarks"
          ? "Explorer"
          : "Evidence",
    ...new Set(p.figures.filter((f) => f !== "plate")),
  ];
  const numbers = ["p", "table", "figure", "pre code", "img", "a"].map(
    (s) => root.find(s).length,
  );
  return {
    numbers,
    row: [
      "/" + p.file,
      p.route,
      p.title,
      p.group || "Journal",
      components.join(", "),
      p.assets.join(", ") || "—",
      ...numbers,
      "Pass",
    ].join(" | "),
  };
});
const totals = report[0].numbers.map((_, i) =>
  report.reduce((n, x) => n + x.numbers[i], 0),
);
const table = [
  "# Orbit migration inventory",
  "",
  "Each HTML path identifies the private source used for the new route. The table counts original article elements before additions. Paragraphs include the initially empty live region in the retrieval cycle. Figures include the cover plate. The code column counts static blocks. Links include citations and chapter navigation inside the article.",
  "",
  "All routes share the site header, search, drawer, theme, footer, mark.svg and original CSS tokens. The cover uses the original plate and extracted planet.svg. The explorer imports the complete reviewed projection in assets/data/results.js. Each route also has a numbered social image matching the registry order.",
  "",
  "Legacy URL | Next route | Title | Part | Components and figures | Original images | Paragraphs | Tables | Figures | Code | Images | Links | Extraction parity",
  "--- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---",
  ...report.map((x) => x.row),
  "Total | " +
    pages.length +
    " routes | | | | | " +
    totals.join(" | ") +
    " | Pass",
  "",
  "The separate book/preview.html artwork template maps to /social/0.png. It was excluded from article counts. The normalized extraction check covers all blocks in order, omitting added timeline links and the separately preserved SVG. The Playwright suite independently compares the rendered pages with the source HTML and verifies local destinations and fragments.",
  "",
];
writeFileSync("docs/migration.md", table.join("\n"));
