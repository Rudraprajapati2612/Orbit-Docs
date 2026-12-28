import test from "node:test";
import assert from "node:assert/strict";
import { budget, request } from "../lib/math";
import { summarize } from "../lib/bench";
import data from "../data/results.json";
test("budget boundaries and invalid settings", () => {
  const run = (raw: number) => budget(raw, 32000, 4096, 1024)!;
  assert.equal(run(26880).prune, 0);
  assert.equal(run(26881).prune, 6000);
  assert.equal(run(32880).compact, 0);
  assert.equal(run(32881).compact, 8000);
  assert.equal(run(40881).final, 26881);
  assert.equal(budget(10000, 5000, 4096, 1024), null);
  assert.equal(budget(10000, 5000, -1, 0), null);
});
test("simulation accumulates every input and output", () => {
  let total = 0;
  for (let i = 0; i < 8; i++) {
    const r = request(i);
    total += r.input + 500;
    assert.equal(r.cumulative, total);
  }
  assert.equal(total, 104000);
});
test("archived scores, token totals, calls and requests", () => {
  const results = ["A", "B", "C"].map((m) => {
    const rows = data.rows.filter((r) => r.mode === m);
    assert.equal(rows.length, 24);
    for (const r of rows) {
      assert.equal(r.trace.length, r.calls);
      assert.equal(r.turns.length, r.requests);
    }
    const s = summarize(rows);
    return [s.correct, s.input, s.output, s.calls, s.requests];
  });
  assert.deepEqual(results, [
    [16, 401815, 54418, 303, 95],
    [21, 550729, 62476, 268, 88],
    [22, 677285, 65011, 255, 95],
  ]);
});
test("missing counts are not zero", () => {
  const result = summarize([{ ...data.rows[0], input: null }]);
  assert.equal(result.input, null);
  assert.equal(result.tokens, null);
});
