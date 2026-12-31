import { test } from "node:test";
import assert from "node:assert/strict";
import data from "../data/v4.json";
import local from "../data/v4-offline.json";
import { metrics, spread, delta } from "../lib/performance";

test("provider totals and archived INR rates reconcile without double counting", () => {
  for (const r of data.runs) {
    assert.equal(r.requests, r.trace.length);
    for (const k of ["input", "output", "thinking", "read", "write"] as const)
      assert.equal(
        r[k],
        r.trace.reduce((a, x) => a + x[k], 0),
      );
    const ordinary = r.input - r.read - r.write;
    assert.ok(ordinary >= 0 && r.thinking <= r.output);
    assert.ok(
      Math.abs(
        (9.82016 * ordinary +
          0.98202 * r.read +
          12.2752 * r.write +
          49.10081 * r.output) /
          1e6 -
          r.charge,
      ) < 1e-7,
    );
  }
  for (const sequence of Object.values(data.cache))
    for (const x of sequence)
      assert.equal(x.read + x.write + x.ordinary, x.count);
});
test("review denominators include failures and exclude unsent drafts", () => {
  const runs = data.runs.filter(
    (r) => r.study === "Controlled" && r.task === "Web review",
  );
  const [a, b] = ["V3", "V4"].map((v) =>
    metrics(runs.filter((r) => r.version === v)),
  );
  assert.equal(runs.length, 6);
  assert.equal(a["Completion %"], 200 / 3);
  assert.equal(b["Completion %"], 0);
  assert.equal(b["₹ per completion"], undefined);
  assert.equal(a["₹ per completion"], a["Total estimated ₹"]! / 2);
  assert.equal(b["Underestimated %"], 4);
  assert.equal(a["Underestimated %"], 100);
  assert.equal(delta(50, 25, true), "-25 pp");
  assert.equal(spread([2, 10, 8, 4])?.median, 6);
  assert.equal(spread([2, 10])?.p95, undefined);
  assert.equal(
    spread(
      local.trials.filter((x) => x.peak === 4).map((x) => x.ms),
    )?.median.toFixed(2),
    "20.24",
  );
});

test("retention measures visible evidence separately from normal termination", () => {
  for (const r of data.retention) {
    assert.equal(r.trace.length, 9);
    assert.equal(r.trace.every((q) => q.task), true);
    assert.equal(r.stop, "end_turn");
    assert.equal(r.trace.at(-1)?.visible, r.answers);
    assert.ok(r.answers < r.tools);
  }
});
