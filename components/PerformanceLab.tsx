"use client";
import { useState } from "react";
import { Bar, Cache, ToolTimes } from "./PerformanceFigures";
import PerformanceExplorer from "./PerformanceExplorer";
import { format } from "@/lib/performance";
import data from "@/data/v4.json";
const steps = {
  beginner: [
    "User|question → requested work|The task names the evidence to find. A vague instruction makes completion hard to grade.|orbit.ts · turn",
    "Terminal|submission → command|Keep typing and rendering independent of a slow model. A broken child pipe can stall delivery.|orbit-tui/src/agent.rs",
    "Harness|command → bounded turns|Decide what to send next. A session can expire before an answer.|agent/agent.ts",
    "Model|request → text or calls|Interpret the prompt and choose work. A generation ceiling can interrupt it.|agent/agent.ts · createSender",
    "Tools|calls → observations|Inspect actual files. Permission or pagination can limit the result.|tools/core/executor.ts",
    "Memory and context|observations → next input|Retain useful evidence across sends. Changed files invalidate captures.|ContextManager/manager.ts",
  ],
  engineering: [
    "Runtime|task → turn|Check cancellation before advancing to avoid late work.|agent/agent.ts",
    "Index|paths → searchable documents|Reuse unchanged content to avoid repeated decoding. Refresh metadata after edits.|retrieval/repository.ts",
    "Evidence|results → captures|Keep versions so stale ranges can be rejected. A pointer may lose its target.|memory/evidence.ts",
    "Progress|objectives → pending items|Preserve requirements through resets. Missing updates weaken the stopping signal.|ContextManager/history.ts · record",
    "Phase|coverage → decision|Stop exploring once supported. Incomplete test pages can delay the switch.|agent/policy.ts · decide",
    "Context|captures → message pairs|Select what fits without orphaning tool results. A protected pair may be too big.|ContextManager/manager.ts",
    "Estimator|raw size → prediction|Correct historical undercounts. New payload shapes can break calibration.|ContextManager/estimator.ts",
    "Budget|window → allowance|Leave space to generate. A session ceiling can still bind first.|ContextManager/budget.ts",
    "Reasoning|phase → generation settings|Preserve room for prose when finishing. Premature switching can hurt analysis.|agent/policy.ts + agent/agent.ts",
    "Cache|prefix → markers|Avoid reprocessing earlier inputs. An early edit can lose reuse.|ContextManager/cache.ts",
    "Scheduler|calls → ordered results|Overlap independent reads. A stalled read can delay its whole group.|tools/core/schedule.ts",
    "Recovery|pressure → checkpoint|Retain the newest pair and progress. A minimum payload may still exceed capacity.|ContextManager/history.ts · reset",
    "Continuation|cutoff → resume request|Recover visible text without replaying incomplete calls. Exact overlap misses paraphrases.|ContextManager/manager.ts · continuation",
    "Diagnostics|usage → trace|Separate provider totals from local estimates. Unsent drafts lack usage.|ContextManager/diagnostics.ts",
    "Rendering|JSON lines → screen|Show current phase and usage. A malformed packet interrupts updates.|orbit-tui/src/app.rs + ui.rs",
  ],
  execution: data.runs
    .find((r) => r.run === "v4")!
    .trace.map(
      (x, i) =>
        "Send " +
        (i + 1) +
        " · " +
        x.phase +
        "|" +
        x.input +
        " input → " +
        x.output +
        " output tokens|" +
        ("toolCalls" in x ? x.toolCalls : "Not recorded") +
        " tool calls · " +
        ("reason" in x ? x.reason : "Not recorded") +
        " · " +
        x.stop +
        " · " +
        (i === 3
          ? "All four definitions verified."
          : "Evidence returns to the manager. A tool call alone cannot complete the task.") +
        "|agent/agent.ts · runAgent",
    ),
  synthesis: [
    "Investigate|task → file read|The deterministic progress fixture asks to verify a value.|ContextManager/recovery.test.ts",
    "Collect evidence|verify-progress.ts → read|One capture holds the declaration. No repeated file call.|ContextManager/recovery.test.ts",
    "Evaluate|pending 1 · completed 0|The first update_progress leaves tools available.|ContextManager/history.ts",
    "Synthesize|pending 0 · completed 1|The second update links the completed item to read. Tool choice becomes none.|agent/policy.ts",
    "Answer|instruction → response|The fixture stops at the final instruction. In the separate live definition check budget pressure triggered synthesis and the answer contained four correct locations.|agent/agent.ts",
  ],
  recovery: [
    "Measure|five messages → forced 60,000 estimate|The fixture crosses the watermark.|ContextManager/recovery.test.ts",
    "Rebuild|protected task → checkpoint|Keep the task and linked evidence. Drop optional text before breaking a pair.|ContextManager/recovery.ts",
    "Fit fresh results|six files → six partial pages|V3 retained 12,165 tokens. V4 passed above that ceiling.|ContextManager/history.ts",
    "Restore neighbors|older pairs → up to 22% extra|Skip invalid captures. The watermark limits the combined size.|ContextManager/history.ts",
    "Resume|six cursors → two lists of three|Use the first unseen offsets to avoid skipped evidence.|ContextManager/batch.ts",
  ],
  terminal: [
    "Model|response → max_tokens|A cutoff can arrive without visible text.|agent/agent.ts",
    "Harness|resume → phase|V3 could wait silently. V4 emits “Continuing response 1 · waiting for provider”.|orbit.ts",
    "Transport|JSON line → packet|The bridge drains stderr separately and keeps only safe categories.|orbit-tui/src/agent.rs",
    "Handler|packet → event|An invalid message interrupts decoding.|orbit-tui/src/agent.rs",
    "UI state|event → label and clock|An unchanged phase retains its start time. Usage replaces stale counters.|orbit-tui/src/app.rs",
    "Render|state → terminal|Display the phase while waiting, then joined text and updated stats.|orbit-tui/src/ui.rs",
  ],
  lessons: [
    "Structure|early V4 → 3 of 3|All headings delivered. All three reviews missed evidence.|docs/orbit-v4",
    "Coverage|current V4 → 0 of 3|No final review. A shorter attempt earned no completion credit.|data/v4.json",
    "Accuracy|short check → 4 of 4 each|Both versions located the definitions. This doesn’t grade the full review.|data/v4.json",
    "Cost|current V4 → undefined per review|No completed review to divide by.|lib/performance.ts",
  ],
};
function Flow({ mode }: { mode: keyof typeof steps }) {
  const [n, set] = useState(0),
    a = steps[mode];
  const [, io, text, path] = a[n].split("|");
  return (
    <>
      <div className="steps">
        {a.map((s, i) => (
          <button key={s} aria-pressed={i === n} onClick={() => set(i)}>
            {i + 1} · {s.split("|")[0]}
            {i < a.length - 1 ? " →" : ""}
          </button>
        ))}
      </div>
      <div className="result" aria-live="polite">
        <b>{io}</b>
        <p>{text}</p>
        <small>{path}</small>
      </div>
      <button onClick={() => set((n + 1) % a.length)}>
        {n === a.length - 1 ? "Restart" : "Next step →"}
      </button>
    </>
  );
}
const code = [
  "export function capabilities(provider: string, model: string) {",
  "  const verified = provider === GATEWAY && model === MODEL;",
  "  return {",
  "    disableThinking: verified,",
  "    cacheSlots: verified ? 4 : 0,",
  "    countTokens: verified,",
  "  };",
  "}",
];
const examples = data.runs
  .flatMap<{ size: number; input: number }>((r) => r.trace)
  .filter((q) => [36807, 46213, 2689].includes(q.size));
function Mechanism({ name }: { name: string }) {
  const [n, N] = useState(0),
    [start, A] = useState(6),
    [end, B] = useState(10),
    [budget, F] = useState(5220),
    [mode, M] = useState<"beginner" | "engineering" | "execution">("beginner");
  if (name === "results") return <PerformanceExplorer />;
  if (name === "architecture")
    return (
      <>
        <figcaption>V4 · from submission to answer</figcaption>
        <div className="steps">
          {(["beginner", "engineering", "execution"] as const).map((x) => (
            <button key={x} aria-pressed={mode === x} onClick={() => M(x)}>
              {x}
            </button>
          ))}
        </div>
        <Flow key={mode} mode={mode} />
        <small>
          Paths start in apps/anthropic/src unless marked orbit-tui under apps.
          Execution follows one live definition check.
        </small>
      </>
    );
  if (name === "recovery")
    return (
      <>
        <figcaption>V3 and V4 · six-file recovery fixture</figcaption>
        <Flow mode="recovery" />
        <label>
          Separate 16-file replay · send {n + 1} of 9
          <input
            type="range"
            value={n}
            min={0}
            max={8}
            onChange={(e) => N(+e.target.value)}
          />
        </label>
        {data.retention.map((r) => (
          <Bar
            key={r.version}
            name={
              r.version + " · " + r.phases[n] + " · labels visible out of 16"
            }
            val={r.trace[n].visible}
            max={16}
            old={r.version === "V3"}
          />
        ))}
        <small>
          One offline scenario per version. Each batch adds two files. A drop
          shows earlier labels leaving the request. Neither version reopens
          evidence in this script.
        </small>
      </>
    );
  if (name === "cache") return <Cache />;
  if (name === "tools") return <ToolTimes />;
  if (name === "output")
    return (
      <>
        <figcaption>
          December candidate · three V3 runs · pooled output
        </figcaption>
        <Bar name="Thinking" val={38136} max={59852} old />
        <Bar name="Other output including tools" val={21716} max={59852} old />
        <label>
          Illustration · thinking within one 8,192-token send
          <input
            type="range"
            min={0}
            max={8192}
            value={budget}
            onChange={(e) => F(+e.target.value)}
          />
        </label>
        <div className="result" aria-live="polite">
          {budget} thinking · {8192 - budget} left for text and tool
          instructions
        </div>
        Move to the end to reproduce the empty answer allowance.
      </>
    );
  if (name === "policy")
    return (
      <>
        <figcaption>
          V4 allocation · illustrative first send with full headroom
        </figcaption>
        <div className="steps">
          {["Brief", "Ordinary", "Investigate", "Synthesize", "Continue"].map(
            (x, i) => (
              <button key={x} aria-pressed={n === i} onClick={() => N(i)}>
                {x}
              </button>
            ),
          )}
        </div>
        <Bar
          name="Maximum output tokens"
          val={[2048, 4096, 8192, 8192, 8192][n]}
          max={8192}
        />
        {n < 3 ? "Provider default" : "Thinking disabled on the verified route"}{" "}
        · session limits can lower these ceilings.
      </>
    );
  if (name === "estimator") {
    const q = examples[n],
      updated = Math.ceil(728 + 1.111 * q.size);
    return (
      <>
        <figcaption>
          December V3 · choose one recorded input, in tokens
        </figcaption>
        <div className="steps">
          {[...new Set(examples.map((x) => x.size))].map((s) => (
            <button
              key={s}
              aria-pressed={s === q.size}
              onClick={() => N(examples.findIndex((x) => x.size === s))}
            >
              {format(s)}
            </button>
          ))}
        </div>
        {[q.size, q.input, updated].map((v, i) => (
          <Bar
            key={v}
            name={["V3 estimate", "Provider", "V4 replay"][i]}
            val={v}
            label={
              format(v) +
              (i === 1
                ? ""
                : " · " + format(Math.abs(v / q.input - 1) * 100) + "% error")
            }
            max={55000}
            old={!i}
          />
        ))}
        The V4 prior was fitted on these requests. The live evaluation below
        uses new inputs.
      </>
    );
  }
  if (name === "citations")
    return (
      <>
        <figcaption>
          agent/policy.ts · lines 4–11 · illustrative reuse of 4–7
        </figcaption>
        <label>
          First line {start}
          <input
            type="range"
            min={4}
            max={11}
            value={start}
            onChange={(e) => {
              A(+e.target.value);
              B(Math.max(end, +e.target.value));
            }}
          />
        </label>
        <label>
          Last line {end}
          <input
            type="range"
            min={start}
            max={11}
            value={end}
            onChange={(e) => B(+e.target.value)}
          />
        </label>
        <pre>
          {code.map((s, i) => (
            <span
              key={i}
              className={i + 4 >= start && i + 4 <= end ? "chosen" : ""}
            >
              {i + 4} {i < 4 ? "held" : "new "} {s}
              {"\n"}
            </span>
          ))}
        </pre>
        <div aria-live="polite">
          Requested policy.ts:{start}–{end} ·{" "}
          {Math.max(0, Math.min(7, end) - start + 1)} overlapping · returned new
          lines {end > 7 ? Math.max(8, start) + "–" + end : "none"}
        </div>
      </>
    );
  return (
    <>
      <figcaption>
        {
          (
            {
              terminal: "JSON Lines · event flow",
              recovery: "V3 and V4 · six-file fixture",
              synthesis: "V4 · progress fixture",
              lessons: "Four ways to score the work",
            } as Record<string, string>
          )[name]
        }
      </figcaption>
      <Flow mode={name as keyof typeof steps} />
    </>
  );
}
export default function PerformanceLab({ id }: { id: string }) {
  return (
    <figure id={id} className="journey performance">
      <Mechanism name={id.slice(4)} />
    </figure>
  );
}
