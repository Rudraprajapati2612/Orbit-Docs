// Deterministic provider. Each file has one unique marker. Only answer from the final request.
import { mkdtemp, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
const scratch = await mkdtemp(join(tmpdir(), "orbit-retention-"));
const root = await mkdtemp(join(scratch, "target-"));
const markers = Array.from(
  { length: 16 },
  (_, i) => "EVIDENCE_" + String(i).padStart(2, "0"),
);
for (const [i, m] of markers.entries())
  await writeFile(
    join(root, "source" + i + ".ts"),
    "// " +
      m +
      "\n" +
      'export const value = "this is a disposable local evidence fixture";\n'.repeat(
        135,
      ),
  );
for (const src of [...process.argv.slice(2), resolve("../src")]) {
  const { runAgent } = await import(join(src, "agent/agent.ts"));
  const { contextConfig } = await import(join(src, "ContextManager/config.ts"));
  const version = src === resolve("../src") ? "V4" : "V3";
  const config = contextConfig({
    ORBIT_LINE_READS: "1",
    ORBIT_DYNAMIC_CONTEXT: "1",
    ORBIT_CONTEXT_DIAGNOSTICS: "1",
    ORBIT_RELEVANCE: "1",
    ORBIT_FILTER_TOOLS: "1",
  });
  const trace = [];
  const r = await runAgent({
    root,
    task: "Inspect source files and report each of the sixteen evidence labels. REQUIRE_ALL",
    config,
    web: false,
    cache: true,
    logDir: join(scratch, version),
    send: async (req) => {
      const wire = JSON.stringify(req.messages);
      const seen = markers.filter((m) => wire.includes(m));
      const start = trace.length * 2;
      trace.push({ visible: seen.length, task: wire.includes("REQUIRE_ALL") });
      if (start === 16 || req.tool_choice?.type === "none")
        return {
          stop_reason: "end_turn",
          content: [
            { type: "text", text: seen.join(" ") || "empty", citations: null },
          ],
        };
      return {
        stop_reason: "tool_use",
        content: [start, start + 1].map((i) => ({
          id: "call" + i,
          type: "tool_use",
          caller: { type: "direct" },
          name: "read_file",
          input: { path: "source" + i + ".ts", offset: 1, limit: 135 },
        })),
      };
    },
  });
  const s = r.state;
  console.log(
    JSON.stringify({
      version,
      trace,
      stop: r.reason,
      peakEstimate: Math.max(...s.budgets.map((b) => b.estimatedInput)),
      resets: s.resets,
      duplicates: s.evidence.stats.duplicateReads,
      tools: s.executions.length,
      errors: s.errors.length,
      answers: markers.filter((m) => r.output.includes(m)).length,
      phases: s.traces.map((t) => t.phase),
    }),
  );
}
