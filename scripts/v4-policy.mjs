// Run with Bun in the nested docs repository. Optional argument is an isolated V3 source folder.
import { mkdtemp, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { contextConfig, MODEL, GATEWAY } from "../../src/ContextManager/config";
import { allocation } from "../../src/agent/policy";
const config = contextConfig({
  ORBIT_EXPANDED_CONTEXT: "1",
  ORBIT_EXPANDED_OUTPUT: "1",
  ORBIT_VERIFIED_WINDOW: "65536",
  ORBIT_VERIFIED_OUTPUT: "8192",
  ORBIT_VERIFIED_ROUTE: GATEWAY + "/v1/messages#" + MODEL,
});
for (const task of ["briefly", "hello", "investigate"]) {
  const s = {
    task,
    config,
    phase: "investigation",
    executions: [],
    previousOutput: 0,
    tokens: { output: 0, totalInput: 0 },
    priorTokens: 0,
  };
  console.log(task, {
    fixed: config.output,
    adaptive: allocation(s, 4000, config.input),
  });
}
for (const src of [resolve("../src"), ...process.argv.slice(2)]) {
  const { ContextManager } = await import(
    join(src, "ContextManager/manager.ts")
  );
  const { executeCall } = await import(join(src, "tools/core/executor.ts"));
  for (const mode of ["coverage", "reuse", "fresh"]) {
    const root = await mkdtemp(join(tmpdir(), "orbit-policy-"));
    for (let j = 1; j <= 4; j++)
      await writeFile(
        join(root, "source" + j + ".ts"),
        "// source " + j + "\n" + "const value=1;\n".repeat(100),
      );
    const m = await ContextManager.initialize({
      root,
      task: "inspect source",
      config,
    });
    m.startRun();
    m.build();
    const rows = [];
    for (let j = 1; j <= (mode === "coverage" ? 4 : 2); j++) {
      const call = {
        id: "read" + j,
        name: "read_file",
        caller: { type: "direct" },
        type: "tool_use",
        input: {
          path: "source" + (mode === "coverage" ? j : 1) + ".ts",
          offset: 1,
          limit: 100,
          fresh: mode === "fresh",
        },
      };
      const result = await executeCall(m.toolContext, call);
      if (result.isError) throw Error("fixture failed");
      m.recordTurn([call], [result]);
      const wire = JSON.stringify(m.build().messages.at(-1));
      rows.push([
        m.state.phase,
        wire.length,
        m.state.evidence.stats.filesystemCacheHits,
      ]);
    }
    console.log(
      src === resolve("../src") ? "V4" : "V3",
      mode,
      JSON.stringify(rows),
    );
  }
}
