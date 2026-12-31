// Optional source parity check in the nested authoring checkout.
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import assert from "node:assert/strict";
const pages = JSON.parse(readFileSync("data/pages.json", "utf8"));
const chapters = pages.filter((p) => p.route.startsWith("/v4/"));
assert.equal(chapters.length, 12);
for (const chapter of chapters) {
  const $ = load(readFileSync(chapter.file, "utf8"));
  const caption = $(".snippet figcaption").text();
  const location = caption.match(
    /apps\/anthropic\/src\/([\w./-]+) · [\w.]+ · lines (\d+)–(\d+)$/,
  );
  assert.ok(location, chapter.route);
  const [, name, first, last] = location;
  const source = readFileSync("../src/" + name, "utf8");
  assert.equal(
    $(".snippet code").text(),
    source
      .split(/\r?\n/)
      .slice(Number(first) - 1, Number(last))
      .join("\n"),
    chapter.route,
  );
  console.log(chapter.route, name, first, last);
}
