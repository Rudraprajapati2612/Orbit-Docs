"use client";
import { useState } from "react";
import { allocate, penalty, suffix } from "@/lib/journey";
import traces from "@/data/traces.json";
import { Architecture } from "./Architecture";

const { audit, study } = traces;
const fmt = (v: number) => v.toLocaleString("en-US");
function Range({
  label,
  value,
  set,
  max,
  min = 0,
  step = 1,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  max: number;
  min?: number;
  step?: number;
}) {
  return (
    <label>
      {label} <b>{fmt(value)}</b>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
function Meter({ items, total }: { items: [string, number][]; total: number }) {
  return (
    <div className="segments">
      <div aria-hidden>
        {items.map(([label, value]) => (
          <i
            key={label}
            style={{ width: (100 * Math.max(0, value)) / total + "%" }}
          />
        ))}
      </div>
      {items.map(([label, value]) => (
        <span key={label}>
          {label} <b>{fmt(value)}</b>
        </span>
      ))}
    </div>
  );
}
function Steps({
  labels,
  i,
  set,
}: {
  labels: string[];
  i: number;
  set: (i: number) => void;
}) {
  return (
    <div className="steps">
      {labels.map((s, j) => (
        <button key={s} aria-pressed={j === i} onClick={() => set(j)}>
          {j + 1} · {s}
        </button>
      ))}
    </div>
  );
}
function Trace({ later }: { later: boolean }) {
  const [name, choose] = useState("new3"),
    [i, set] = useState(0);
  const rows = later ? study.filter((r) => r.name === name) : audit;
  const r = rows[i],
    seen = rows.slice(0, i + 1);
  const sum = (key: "input" | "output") => seen.reduce((a, v) => a + v[key], 0);
  const cap = later ? 65536 : 32000;
  return (
    <>
      <figcaption>
        {later
          ? "Output study · recorded requests"
          : "V2 audit · both questions"}
      </figcaption>
      {later && (
        <label>
          Study attempt{" "}
          <select
            value={name}
            onChange={(e) => {
              choose(e.target.value);
              set(0);
            }}
          >
            {Array.from(new Set(study.map((r) => r.name))).map((n) => (
              <option key={n} value={n}>
                {n.replace("new", "Candidate ").replace("old", "Previous ")}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="spark">
        {rows.map((v, j) => (
          <button
            key={j}
            aria-label={"Request " + (j + 1) + ", " + fmt(v.input) + " input"}
            aria-pressed={i === j}
            onClick={() => set(j)}
          >
            <i style={{ height: (100 * v.input) / cap + "%" }} />
          </button>
        ))}
      </div>
      <Range
        label="Request"
        min={1}
        max={rows.length}
        value={i + 1}
        set={(v) => set(v - 1)}
      />
      <div aria-live="polite">
        <strong>
          {"request" in r ? r.request : r.phase} · {r.stop}
        </strong>
        <Meter
          total={cap}
          items={[
            ["Input", r.input],
            ["Output", r.output],
            ["Capacity left", cap - r.input - r.output],
          ]}
        />
        {"tools" in r ? (
          <div>
            {r.tools} tool calls · {fmt(r.replayE)} estimated replay tokens
          </div>
        ) : (
          <>
            <div>
              Local estimate {fmt(r.size)} · thinking {fmt(r.thinking)} within
              output
            </div>
            <Meter
              total={r.input}
              items={[
                ["Cache reads", r.read],
                ["Cache writes", r.write],
                ["Uncached input", r.input - r.read - r.write],
              ]}
            />
            <div>
              Peak context used{" "}
              {fmt(Math.max(...seen.map((v) => v.input + v.output)))} · Last
              context used {fmt(r.input + r.output)}
            </div>
          </>
        )}
        <div className="result">
          Running total · {fmt(sum("input"))} input + {fmt(sum("output"))}{" "}
          output
        </div>
      </div>
      <small>
        Bars show provider input relative to the configured window. Drag the
        slider or use arrow keys. Negative headroom means reported usage
        exceeded the local setting.
      </small>
    </>
  );
}
function Budget({ compare }: { compare: boolean }) {
  const [window, w] = useState(compare ? 65536 : 32000),
    [cap, c] = useState(compare ? 16384 : 4096),
    [margin, m] = useState(1024),
    [input, u] = useState(compare ? 32000 : 24000);
  return (
    <>
      <figcaption>
        {compare
          ? "Same ceilings · two policies"
          : "One request · fixed budget"}
      </figcaption>
      <Range
        label="Window"
        min={8192}
        max={131072}
        step={256}
        value={window}
        set={w}
      />
      <Range
        label={compare ? "Output cap" : "Output reserve"}
        min={512}
        max={32768}
        step={512}
        value={cap}
        set={c}
      />
      {!compare && (
        <Range
          label="Safety margin"
          min={128}
          max={4096}
          step={128}
          value={margin}
          set={m}
        />
      )}
      <Range
        label="Estimated input"
        value={input}
        set={u}
        max={131072}
        step={100}
      />
      <div aria-live="polite">
        {(compare ? [false, true] : [false]).map((a) => {
          const v = allocate(
            window,
            cap,
            input,
            a,
            compare ? undefined : margin,
          );
          return (
            <div key={String(a)} className="result">
              <strong>
                {a ? "Adaptive" : "Fixed"} ·{" "}
                {v.available <= 0
                  ? "Invalid configuration"
                  : fmt(v.available) + " input capacity"}
              </strong>
              <Meter
                total={window}
                items={[
                  ["Reserve", v.reserve],
                  ["Margin", v.margin],
                  ["Input", input],
                  ["Remaining", Math.max(0, v.left)],
                ]}
              />
              {v.output === null
                ? fmt(-v.left) + " over allowance · cannot send"
                : "Output limit " + fmt(v.output)}
            </div>
          );
        })}
      </div>
      <small>
        Illustration using Orbit’s formulas. Assumes confirmed route limits
        above the sliders. Bars clip at capacity.
      </small>
    </>
  );
}
function selectExamples(limit: number) {
  const rows: [string, number, number][] = [
    ["Task and newest exchange", 1400, 0],
    ["auth.ts", 1600, 56],
    ["Database config", 900, 40],
    ["Timeout error", 400, 54],
    ["Previous search", 650, 20],
    ["CSS", 300, 0],
    ["Lockfile", 6200, 0],
  ];
  let left = limit;
  const ranked = rows
    .map(([label, size, signals], i) => ({
      label,
      size,
      score: i ? signals - penalty(size) : Infinity,
      signals,
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ label, size, score, signals }) => {
      const keep = size <= left && score >= 16;
      if (keep) left -= size;
      return { label, size, score, signals, keep };
    });
  return { ranked, left };
}
function Selection() {
  const [limit, set] = useState(3400);
  const { ranked, left } = selectExamples(limit);
  return (
    <>
      <figcaption>Teaching model · fit high scores first</figcaption>
      <Range
        label="Input allowance"
        value={limit}
        min={1400}
        max={12000}
        step={50}
        set={set}
      />
      {ranked.map(({ label, size, score, signals, keep }) => {
        return (
          <div className="pair" key={label}>
            <span>
              {label} · {size}
            </span>
            <b>
              {score === Infinity
                ? "Protected"
                : signals +
                  " − " +
                  penalty(size) +
                  " = " +
                  score +
                  (keep ? " · keep" : " · omit")}
            </b>
          </div>
        );
      })}
      <small>
        {left} spare. Invented signal totals with the actual default penalty.
        This greedy illustration omits group fitting and stable history.
      </small>
    </>
  );
}
function Cache() {
  const [change, toggle] = useState(false),
    [i, set] = useState(4);
  const reads = (change ? [0, 3, 0, 5, 6] : [0, 3, 4, 5, 6]).slice(0, i + 1);
  const total = reads.reduce((a, _, j) => a + 3 + j, 0),
    hits = reads.reduce((a, b) => a + b, 0);
  return (
    <>
      <figcaption>Illustration · five requests</figcaption>
      <label>
        <input
          type="checkbox"
          checked={change}
          onChange={() => toggle(!change)}
        />{" "}
        Change tools before request 3
      </label>
      <Range
        label="Through request"
        min={1}
        max={5}
        value={i + 1}
        set={(x) => set(x - 1)}
      />
      {reads.map((n, j) => (
        <div className="cacheRow" key={j}>
          {j + 1}
          {["Tools", "System", "Task", "A", "B", "C", "D"]
            .slice(0, j + 3)
            .map((v, k) => (
              <span key={k} data-hit={k < n}>
                {v} {k < n ? "R" : "W"}
              </span>
            ))}
        </div>
      ))}
      <div className="result">
        {hits} reads / {total} input · {Math.round((hits / total) * 100)}% reuse
        <br />
        {(hits * 0.1 + (total - hits) * 1.25).toFixed(2)} cost units vs {total}{" "}
        without caching
      </div>
      <small>
        Hypothetical equal blocks. A–D are successive exchanges. Assume every
        new block is written (W, 1.25), identical prefixes are read (R, 0.10)
        and ordinary input costs 1. No expiry here. Orbit marks fewer
        boundaries.
      </small>
    </>
  );
}
function Terminal() {
  const [mode, m] = useState("normal"),
    [search, q] = useState(""),
    [open, o] = useState(false),
    [lines, l] = useState(true),
    [preview, p] = useState(false),
    [message, s] = useState("");
  const title = "Check expiry",
    code = "return now < expiresAt",
    file = "auth.ts:12",
    md = [
      "## " + title,
      file,
      "\u0060\u0060\u0060ts",
      code,
      "\u0060\u0060\u0060",
    ].join("\n");
  function mark(t: string) {
    const k = t.toLowerCase().indexOf(search.toLowerCase());
    return k < 0 || !search ? (
      t
    ) : (
      <>
        {t.slice(0, k)}
        <mark>{t.slice(k, k + search.length)}</mark>
        {t.slice(k + search.length)}
      </>
    );
  }
  const found = !!search && code.toLowerCase().includes(search.toLowerCase());
  return (
    <>
      <figcaption>Browser demo · fictional auth.ts</figcaption>
      <label>
        Reading mode{" "}
        <select value={mode} onChange={(e) => m(e.target.value)}>
          {["normal", "focus", "compact", "verbose"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Find{" "}
        <input
          type="search"
          placeholder="Try expires"
          value={search}
          onChange={(e) => q(e.target.value)}
        />
      </label>
      <div className={"readerDemo mode-" + mode}>
        {mode === "verbose" && <div>read_file · auth.ts · lines 11–13</div>}
        <strong>{mark(title)}</strong>
        {mode !== "compact" && <div>Compare timestamps in the same unit.</div>}
        <button aria-expanded={preview} onClick={() => p(!preview)}>
          {mark(file)} ↗
        </button>
        {preview && (
          <pre>
            11 function valid(now, expiresAt) {"{"}
            {"\n"}12 {code}
            {"\n"}13 {"}"}
          </pre>
        )}
        <div>
          <button
            disabled={found}
            aria-expanded={open || found}
            onClick={() => o(!open)}
          >
            {open || found ? "▾" : "▸"} TypeScript
          </button>{" "}
          <button aria-pressed={lines} onClick={() => l(!lines)}>
            Line numbers
          </button>
        </div>
        {(open || found) && (
          <pre>
            {lines ? "1  " : ""}
            {mark(code)}
          </pre>
        )}
      </div>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(md);
            s("Copied");
          } catch {
            s("Clipboard unavailable");
          }
        }}
      >
        Copy sample Markdown
      </button>{" "}
      <output>{message}</output>
      <small>
        Search highlights the heading, path and code. Matching code opens
        temporarily. Copy writes the sample to your clipboard.
      </small>
    </>
  );
}
const sequence = {
  rereads: [
    "Read auth.ts",
    "Read database.ts",
    "Inspect user and server",
    "Mask auth.ts",
    "Need expiry",
    "Reread auth.ts",
  ],
  evidence: [
    "Read file",
    "Register r1",
    "Remove from context",
    "Restore r1",
    "Edit original",
    "Check r1 again",
    "Read fresh",
  ],
  progress: [
    "Receive task",
    "Count files",
    "Explain roles",
    "Check bugs",
    "Invalidate source",
  ],
  checkpoint: [
    "Task",
    "Run tools",
    "Grow history",
    "Test minimum",
    "Checkpoint",
    "Retain pairs",
    "Resume",
    "Reset again",
    "Last reset",
    "Hard stop",
  ],
  pages: ["First page", "Second page", "Last page"],
  continuation: ["V2 cutoff", "Ask once", "Compare echo", "Join answer"],
  synthesis: [
    "Question",
    "Investigate",
    "Execute tools",
    "Record evidence",
    "Evaluate",
    "Recover if needed",
    "Synthesize",
    "Answer",
    "Failure path",
  ],
  experiments: ["Control", "Caching", "Selection", "Continuation", "Recovery"],
};
type Sequence = keyof typeof sequence;
function Walk({ kind }: { kind: Sequence }) {
  const [i, set] = useState(0),
    labels = sequence[kind];
  function detail() {
    switch (kind) {
      case "evidence":
      case "rereads": {
        const older = kind === "rereads",
          changed = !older && i >= 4,
          active = older ? i < 3 || i === 5 : i !== 2 && i !== 5;
        return (
          <>
            <div className="pair">
              Disk · auth.ts <b>{changed ? "v2 · edited" : "v1"}</b>
            </div>
            <div className="pair">
              Task transcript{" "}
              <b>{i === labels.length - 1 ? "r1 + new read" : "r1 · v1"}</b>
            </div>
            <div className="pair">
              Current request{" "}
              <b>
                {active
                  ? i === 6
                    ? "new v2 page"
                    : "v1 source"
                  : older
                    ? "omission metadata"
                    : i === 5
                      ? "stale warning"
                      : "reference only"}
              </b>
            </div>
            <div className="pair">
              Evidence map{" "}
              <b>
                {older
                  ? "No V3 store"
                  : !i
                    ? "Awaiting batch"
                    : i < 4
                      ? "r1 available"
                      : i === 4
                        ? "r1 needs validation"
                        : i === 5
                          ? "r1 invalid"
                          : "new ID · v2"}
              </b>
            </div>
            <div className="result">
              {older
                ? [
                    "Check expiry",
                    "Find timestamp storage",
                    "More results take space",
                    "Metadata replaces code",
                    "Which units did auth.ts use?",
                    "Another disk read supplies the comparison.",
                  ][i]
                : [
                    "Read returns page v1.",
                    "Register the original call ID.",
                    "Only the reference travels.",
                    "Version matches. Return captured text.",
                    "Active text still describes v1.",
                    "Version mismatch. Reject the old capture.",
                    "Register the changed page separately.",
                  ][i]}
            </div>
          </>
        );
      }
      case "progress":
        return (
          <>
            {[
              "Count files",
              "Explain responsibilities",
              "Identify three bugs",
            ].map((x, j) => (
              <div className="pair" key={x}>
                {x}
                <b>
                  {i === 4 && j === 1
                    ? "Completed · r2 stale"
                    : j < i
                      ? "Completed · r" + (j + 1)
                      : j === i
                        ? "Pending · working"
                        : "Pending"}
                </b>
              </div>
            ))}
            <div className="result">
              {i === 3
                ? "Reported ready if phase is synthesizing and the batch succeeded."
                : i === 4
                  ? "Read the edited source again. The stale link blocks readiness."
                  : "Deliverables still open."}
            </div>
          </>
        );
      case "checkpoint": {
        const old = i < 4 || i === 9,
          used = [0, 3000, 17000, 20500, 0, 4200, 9200, 3900, 4500, 20500][i];
        return (
          <>
            <Meter
              items={[
                ["Mandatory", 4000],
                [old ? "Old history" : "Retained pairs", used],
                ["Checkpoint", old ? 0 : 1600],
                ["Free", 26880 - 4000 - used - (old ? 0 : 1600)],
              ]}
              total={26880}
            />
            <div>
              Watermark 24,192 · resets{" "}
              {i < 4 ? 0 : i < 7 ? 1 : i === 7 ? 2 : 3}/3
            </div>
            <div className="result">
              {
                [
                  "Original task and system",
                  "Append a complete tool pair.",
                  "Still below the target.",
                  "With minimum deliveries, 24,500 exceeds the target.",
                  "Remove older exchanges. Preserve requirements and cursors.",
                  "Keep a recent intact suffix.",
                  "Continue with new tool results.",
                  "Another large batch needs recovery.",
                  "Last recovery. Hard allowance now governs.",
                  "Another 3,000 would exceed 26,880. Reject locally.",
                ][i]
              }
            </div>
            {i >= 4 && (
              <div>
                <del>Older chat</del> · Recoverable r1 · Pending checks
                <br />
                Checkpoint example · verify expiry against database units.
                Source r1, auth.ts. Finding unverified.
              </div>
            )}
          </>
        );
      }
      case "pages": {
        const text = [
          "// Check clock\n",
          "const now = time()\n",
          "return now < expiry\n",
        ];
        return (
          <>
            <pre>{text[i]}</pre>read_file · offset{" "}
            {text.slice(0, i).join("").length} ·{" "}
            {i < 2
              ? "nextOffset " + text.slice(0, i + 1).join("").length
              : "end of file"}
            <div>Same location in line mode · line {i + 1}</div>
          </>
        );
      }
      case "continuation": {
        const echo = "The token expires before the next request",
          a = "I checked the clock. " + echo,
          b = echo + " because the units differ.";
        return (
          <>
            <div>{i === 3 ? a + suffix(a, b) : a}</div>
            <div className="result">
              {
                [
                  "max_tokens · partial",
                  "Request a finish with tools disabled.",
                  "Exact prefix repeated · remove " + echo.length + " units",
                  "end_turn · one visible message",
                ][i]
              }
            </div>
            {i === 2 && (
              <div>
                <del>{echo}</del>
                {suffix(a, b)}
              </div>
            )}
          </>
        );
      }
      case "synthesis":
        return (
          <>
            <div className="path">
              {[
                "Question → model",
                "Tool calls → observations",
                "Decision → investigate again",
                "If space runs out → checkpoint → rebuild",
                "Ready or forced → synthesis → answer",
                "No valid fit or second cutoff → incomplete",
              ].map((s, k) => (
                <div
                  key={s}
                  aria-current={
                    k === [0, 0, 1, 1, 2, 3, 4, 4, 5][i] ? "step" : undefined
                  }
                >
                  {s}
                </div>
              ))}
            </div>
            <strong>{labels[i]}</strong>
            <div>
              {
                [
                  "Prepare the task and registry.",
                  "Build a request. An early end_turn can finish directly.",
                  "Match tool names, validate arguments and collect results.",
                  "Track sources and compare file pages.",
                  "Continue investigation unless ready, repeated twice or approaching turn 20.",
                  "Optional reset before the next send. Resume with the chosen tool policy.",
                  "No tools. Explain uncertainty even if forced here by the limit.",
                  "Return visible text. A cutoff can use one remaining turn.",
                  "Invalid fit → context_budget. Repeated cutoff → incomplete. Neither proves success.",
                ][i]
              }
            </div>
          </>
        );
      case "experiments":
        return (
          <div className="result">
            {
              [
                "Freeze full candidate and score it blind.",
                "Set AGENT_CACHE=0. Compare bills and identical prefixes.",
                "Disable dynamic selection while holding relevance fixed. Check citations.",
                "Set ORBIT_OUTPUT_CONTINUATION=0. Count complete answers and elapsed time.",
                "Design a separate build without resets. Count local stops at equal budgets.",
              ][i]
            }
            <br />
            Result · awaiting trials
          </div>
        );
    }
  }
  return (
    <>
      <figcaption>
        {kind === "experiments" ? "Proposed comparison" : "Illustration"} ·{" "}
        {labels[i]}
      </figcaption>
      <Steps labels={labels} i={i} set={set} />
      <div aria-live="polite">{detail()}</div>
      <div className="controls">
        <button disabled={!i} onClick={() => set(i - 1)}>
          ← Back
        </button>
        <button disabled={i === labels.length - 1} onClick={() => set(i + 1)}>
          Next step →
        </button>
      </div>
    </>
  );
}
function Overflow() {
  const [omit, set] = useState(false);
  return (
    <>
      <figcaption>Offline replay · candidate five</figcaption>
      <label>
        <input type="checkbox" checked={omit} onChange={() => set(!omit)} />{" "}
        Remove even the optional 1,961
      </label>
      <Meter
        items={[
          ["Allowance", 26880],
          ["Excess", omit ? 1741 : 3702],
        ]}
        total={30582}
      />
      <div className="result">
        {omit
          ? "28,621 mandatory · still 1,741 over"
          : "30,582 before and after selection · 3,702 over"}
      </div>
      <small>Removing all optional text is a hypothetical best case.</small>
    </>
  );
}
function Panel({ kind }: { kind: string }) {
  switch (kind) {
    case "audit":
    case "telemetry":
      return <Trace later={kind === "telemetry"} />;
    case "budget":
    case "allocation":
      return <Budget compare={kind === "allocation"} />;
    case "overflow":
      return <Overflow />;
    case "cache":
      return <Cache />;
    case "selection":
      return <Selection />;
    case "terminal":
      return <Terminal />;
    case "architecture":
      return <Architecture />;
    case "comparison":
      return (
        <>
          <figcaption>Input tokens · separate runs</figcaption>
          <Meter items={[["V2", 614947]]} total={614947} />
          <Meter items={[["P0 ≈", 264400]]} total={614947} />
          <strong>Uncontrolled · both incomplete</strong>
          <div>
            About 57% fewer input tokens in the manual observation. No measured
            cost saving.
          </div>
        </>
      );
    default:
      return <Walk kind={kind as Sequence} />;
  }
}
export function Journey({ id }: { id: string }) {
  const [key, reset] = useState(0);
  return (
    <figure id={id} className="journey">
      <Panel key={key} kind={id.replace(/-lab$/, "")} />
      {id !== "comparison-lab" && (
        <button className="restart" onClick={() => reset(key + 1)}>
          Reset
        </button>
      )}
    </figure>
  );
}
