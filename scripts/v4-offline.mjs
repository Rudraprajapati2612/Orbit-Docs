// Run with Bun inside the nested Orbit checkout. Writes only numeric observations to stdout.
import { schedule } from "../../src/tools/core/schedule";
import { contextConfig } from "../../src/ContextManager/config";
import { ContextManager } from "../../src/ContextManager/manager";
import { executeCall } from "../../src/tools/core/executor";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const config = contextConfig({});
const calls = Array.from({ length: 8 }, (_, i) => ({
  id: String(i),
  name: "read_file",
  type: "tool_use",
  caller: { type: "direct" },
  input: { path: "lines.ts", offset: 1, limit: 100 },
}));
const trials = [];
for (let i = 0; i < 12; i++)
  for (const concurrency of i % 2 ? [4, 1] : [1, 4]) {
    let active = 0,
      peak = 0;
    const spans = [],
      start = performance.now();
    const results = await schedule(
      calls,
      { ...config, concurrency },
      async (c) => {
        const t = performance.now();
        peak = Math.max(peak, ++active);
        await Bun.sleep(10);
        active--;
        spans.push([+c.id, t - start, performance.now() - t]);
        return { id: c.id, isError: c.id === "3" };
      },
    );
    const ms = performance.now() - start;
    assert.deepEqual(
      results.map((x) => x.id),
      calls.map((x) => x.id),
    );
    assert.equal(results[3].isError, true);
    assert.equal(peak, concurrency);
    trials.push({ concurrency, peak, ms, spans });
  }
const root = await mkdtemp(join(tmpdir(), "orbit-lines-"));
const file = join(root, "lines.ts");
const fixture = "let example = 1;\n".repeat(160);
await writeFile(file, fixture);
const m = await ContextManager.initialize({
  root,
  task: "inspect lines.ts",
  config,
});
m.startRun();
m.build();
const reads = [];
for (const [i, offset, limit] of [
  [0, 1, 100],
  [1, 1, 100],
  [2, 80, 71],
  [3, 1, 100],
]) {
  if (i === 3) {
    await writeFile(file, "// changed\n" + fixture);
    await m.validateSources();
  }
  const c = { ...calls[i], input: { path: "lines.ts", offset, limit } };
  const result = await executeCall(m.toolContext, c);
  m.recordTurn([c], [result]);
  const body = JSON.stringify(m.build().messages.at(-1));
  reads.push({
    offset,
    limit,
    characters: body.length,
    reused: body.includes("unchanged"),
    changed: body.includes("// changed"),
    hits: m.state.evidence.stats.filesystemCacheHits,
  });
}
assert.ok(reads[3].changed);
console.log(JSON.stringify({ trials, reads }));
