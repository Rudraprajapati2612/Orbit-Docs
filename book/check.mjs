import fs from "node:fs";
import { resolve, dirname } from "node:path";
import assert from "node:assert/strict";
const files = fs
  .readdirSync(".", { recursive: true })
  .filter((x) => !/^\.git(?:[\\/]|$)/.test(x) && fs.statSync(x).isFile());
const pages = files.filter(
  (x) => x.endsWith(".html") && !x.startsWith("book/"),
);
assert.equal(pages.length, 16);
let links = 0;
for (const f of files) {
  if (f.endsWith(".png")) continue;
  const s = fs.readFileSync(f, "utf8");
  if (f !== "book/check.mjs") {
    assert(
      !/\/home\/|\/Users\/|sk-(?:ant-|proj-|or-)|Bearer [a-z0-9_-]{12,}|\b[A-Z_]+_(?:TOKEN|KEY)\b|[\w.-]+@[\w.-]+\.[a-z]{2,}/.test(
        s,
      ),
      f,
    );
  }
  if (!pages.includes(f)) continue;
  for (const key of [
    "<title>",
    "<h1",
    'name="description"',
    'property="og:image"',
    'name="twitter:card"',
    'name="viewport"',
  ])
    assert(s.includes(key), f + key);
  for (const link of s.matchAll(
    /(?:href|src)="([^"]+)"|(?:property="og:image"|name="twitter:image") content="([^"]+)"/g,
  )) {
    const url = link[1] || link[2];
    if (/^https:\/\//.test(url)) continue;
    const [path, frag] = url.split("#"),
      dest = path ? resolve(dirname(f), path) : resolve(f);
    assert(fs.existsSync(dest), f + " " + url);
    if (frag)
      assert(fs.readFileSync(dest, "utf8").includes('id="' + frag + '"'), url);
    links++;
  }
}
for (const f of ["image.png", "image2.png", "image3.png"])
  assert(
    fs
      .readFileSync("assets/diagrams/" + f)
      .equals(fs.readFileSync("../FuturePlan/" + f)),
  );
const resultRoot = "../bench/results/v2-20261227-144039-i1mzu6tg/";
const read = (f) => JSON.parse(fs.readFileSync(resultRoot + f, "utf8"));
const metrics = read("metrics.json").overall;
const { rows } = JSON.parse(
  fs
    .readFileSync("assets/data/results.js", "utf8")
    .split("window.orbitResults=")[1]
    .trim()
    .slice(0, -1),
);
assert.equal(rows.length, 72);
for (const [mode, m] of Object.entries(metrics)) {
  const list = rows.filter((r) => r.mode === mode);
  assert.equal(list.length, 24);
  for (const k of [
    "input",
    "output",
    "calls",
    "requests",
    "seconds",
    "inr",
    "cacheRead",
    "cacheWrite",
  ])
    assert(Math.abs(m[k] - list.reduce((n, r) => n + r[k], 0)) < 1e-6, k);
  for (const k of ["correct", "partial", "wrong"])
    assert.equal(m[k], list.filter((r) => r.grade === k).length);
  for (const r of list) {
    assert.equal(r.trace.length, r.calls);
    assert.equal(r.turns.length, r.requests);
    for (const [i, k] of ["input", "output"].entries())
      assert.equal(
        r.turns.reduce((a, b) => a + b[i], 0),
        r[k],
      );
  }
}
console.log(
  pages.length,
  "pages,",
  links,
  "local references, 3 originals, 72 records verified",
);
