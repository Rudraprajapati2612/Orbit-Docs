import { test } from "node:test";
import assert from "node:assert/strict";
import { allocate, penalty, suffix } from "../lib/journey";
import { audit, study } from "../data/traces.json";
import pages from "../data/pages.json";
import content from "../data/content.json";
import { load } from "cheerio";

test("audit and separate three-pair study reconcile with their reports", () => {
  assert.equal(audit.length, 32);
  for (const [k, v] of Object.entries({
    input: 614947,
    output: 28916,
    tools: 133,
    replayE: 383979,
  })) {
    assert.equal(
      audit.reduce((sum, r) => sum + Number(r[k as keyof typeof r]), 0),
      v,
    );
  }
  assert.equal(audit[14].stop, "max_tokens");
  assert.equal(study.length, 46);
  assert.deepEqual(
    Array.from(new Set(study.map((r) => r.name))).map((name) =>
      study.filter((r) => r.name === name).reduce((s, r) => s + r.input, 0),
    ),
    [208847, 195090, 220891, 252418, 236701, 202615],
  );
  assert.ok(
    study.every((r) => r.read + r.write <= r.input && r.thinking <= r.output),
  );
});
test("fixed, invalid and adaptive budgets", () => {
  assert.deepEqual(allocate(32000, 4096, 24000, false), {
    available: 26880,
    left: 2880,
    reserve: 4096,
    margin: 1024,
    output: 4096,
  });
  assert.equal(allocate(32000, 4096, 28621, false).left, -1741);
  assert.equal(allocate(32000, 4096, 28621, false).output, null);
  assert.equal(allocate(65536, 16384, 53000, true).output, 10488);
  assert.equal(allocate(65536, 16384, 0, true).output, 16384);
  assert.equal(penalty(256), 3);
  assert.equal(penalty(999999), 18);
});
test("trim substantial exact overlap only, except for complete echoes", () => {
  const t = "abcdefgh".repeat(4);
  assert.equal(suffix("a" + t, t + "!"), "!");
  assert.equal(suffix("aa", "a!"), "a!");
  assert.equal(suffix("a", "a!"), "!");
});
test("chapter pager and registry agree", () => {
  for (const p of pages.filter((p) => p.group)) {
    const $ = load(content[p.route as keyof typeof content].at(-1)!.html);
    assert.deepEqual(
      $("a")
        .map((_, a) => $(a).attr("href"))
        .get(),
      [p.previous, p.next],
      p.route,
    );
  }
});
