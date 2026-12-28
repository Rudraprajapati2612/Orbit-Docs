"use client";
import { useState } from "react";
import data from "@/data/results.json";
import { labels, summarize, type Trial, type Metric } from "@/lib/bench";
import { fmt } from "@/lib/math";
const rows: Trial[] = data.rows;
const name = (mode: string) => data.names["ABC".indexOf(mode)];
const measures = {
  accuracy: "Strict accuracy",
  tokens: "Total tokens",
  input: "Input tokens",
  output: "Output tokens",
  seconds: "Time in seconds",
  calls: "Tool calls",
  requests: "Model requests",
  inr: "Cost in INR",
};
function Trace({ r }: { r: Trial }) {
  const [open, set] = useState(false);
  return (
    <details onToggle={(e) => set(e.currentTarget.open)}>
      <summary>
        {name(r.mode)} · trial {r.rep} · {r.grade}
        <small>
          {fmt(r.input == null || r.output == null ? null : r.input + r.output)}{" "}
          tokens
        </small>
      </summary>
      {open && (
        <>
          <p>
            {[
              r.cause,
              r.stop,
              r.calls + " tool calls",
              fmt(r.seconds, 2) + " s",
              "₹" + fmt(r.inr, 4),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>{r.review}</p>
          {r.claims.map((c, i) => (
            <p key={i}>Review flag · {c}</p>
          ))}
          <small>
            Tool execution time ·{" "}
            {r.toolMs == null ? "Not recorded" : fmt(r.toolMs, 2) + " ms"}
          </small>
          <pre className="trace">
            {r.turns
              .map(([input, output], i) => {
                const tools = r.trace
                  .filter((t) => t[0] === i + 1)
                  .map(
                    ([, tool, q, path, offset, ok]) =>
                      "  " +
                      (ok ? "" : "Failed · ") +
                      tool +
                      " " +
                      [q, path, offset == null ? "" : "@" + offset]
                        .filter(Boolean)
                        .join(" "),
                  )
                  .join("\n");
                return (
                  "Request " +
                  (i + 1) +
                  " · " +
                  fmt(input) +
                  " in / " +
                  fmt(output) +
                  " out\n" +
                  (tools || "  " + r.stop)
                );
              })
              .join("\n")}
          </pre>
        </>
      )}
    </details>
  );
}
export function Explorer() {
  const [arm, version] = useState(""),
    [suite, filter] = useState(""),
    [metric, measure] = useState<keyof typeof measures>("accuracy"),
    [table, show] = useState(false);
  const tasks = data.tasks.filter((t) => !suite || suite === t.kind);
  const selected = rows.filter(
    (r) => (!arm || arm === r.mode) && tasks.some((t) => t.id === r.task),
  );
  const stats = [...new Set(selected.map((r) => r.mode))]
    .sort()
    .map((mode) => ({
      name: name(mode),
      ...summarize(selected.filter((r) => r.mode === mode)),
    }));
  const max =
    metric === "accuracy"
      ? 100
      : Math.max(...stats.flatMap((s) => s[metric] ?? []));
  const format = (v: number | null) =>
    fmt(v, metric === "inr" ? 4 : 2) +
    (metric === "accuracy" && v != null ? "%" : "");
  const causes = [...new Set(selected.map((r) => r.cause).filter(Boolean))];
  return (
    <>
      <div className="filters">
        <label>
          Version
          <select
            id="arm"
            value={arm}
            onChange={(e) => version(e.target.value)}
          >
            <option value="">All configurations</option>
            <option value="A">V1 · Historical</option>
            <option value="B">V2 · Retrieval</option>
            <option value="C">V2 · Full</option>
          </select>
        </label>
        <label>
          Benchmark
          <select
            id="suite"
            value={suite}
            onChange={(e) => filter(e.target.value)}
          >
            {Object.entries({
              "": "All original tasks",
              lookup: "Direct lookup",
              trace: "Source trace",
              broad: "Architecture",
              absent: "False premise",
              cutoff: "Long file",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Measure
          <select
            id="metric"
            value={metric}
            onChange={(e) => measure(e.target.value as keyof typeof measures)}
          >
            {Object.entries(measures).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => {
            version("");
            filter("");
            measure("accuracy");
            show(false);
          }}
        >
          Reset
        </button>
      </div>
      <small>
        V1 is historical. Provider conditions may differ.{" "}
        <a href="#methods">Scoring and limitations ↓</a>
      </small>
      <div id="results">
        <div className="toggle">
          {["Chart", "Table"].map((label, i) => (
            <button
              key={label}
              onClick={() => show(!!i)}
              aria-pressed={table === !!i}
            >
              {label}
            </button>
          ))}
        </div>
        <figure>
          <figcaption aria-live="polite">
            {measures[metric]} · {selected.length} attempts
          </figcaption>
          {table ? (
            <div className="scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Outcome</th>
                    {stats.map((s) => (
                      <th key={s.name}>{s.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(labels) as Metric[]).map((k) => (
                    <tr key={k} className={k === metric ? "chosen" : ""}>
                      <th scope="row">{labels[k]}</th>
                      {stats.map((s) => (
                        <td key={s.name}>{fmt(s[k], k === "inr" ? 4 : 2)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            stats.map((s) => (
              <div className="bar" key={s.name}>
                <span>{s.name}</span>
                <div tabIndex={0} className="track">
                  <div
                    style={{
                      width:
                        s[metric] == null || !max
                          ? "0%"
                          : (100 * s[metric]) / max + "%",
                    }}
                  />
                  <small>
                    {s.name} · {measures[metric]} · {format(s[metric])}
                  </small>
                </div>
                <b>{format(s[metric])}</b>
              </div>
            ))
          )}
          <small>
            {!table &&
              Number.isFinite(max) &&
              "Scale from 0 to " + format(max) + ". "}
            Totals include all attempts.
          </small>
        </figure>
        <h3>Primary causes of misses</h3>
        {causes.length ? (
          causes.map((c) => (
            <p key={c}>
              {c} · {selected.filter((r) => r.cause === c).length}
            </p>
          ))
        ) : (
          <p>No partial or wrong answers in this selection.</p>
        )}
        <h2>Questions and traces</h2>
        {tasks.map((t) => {
          const subset = selected.filter((r) => r.task === t.id);
          return (
            <details id={t.id} key={t.id}>
              <summary>
                {t.id}
                <small>
                  {subset.filter((r) => r.grade === "correct").length} of{" "}
                  {subset.length} correct
                </small>
              </summary>
              <p>{t.task}</p>
              <b>Required facts</b>
              <ul>
                {t.expected.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              {subset.map((r) => (
                <Trace key={r.mode + r.rep} r={r} />
              ))}
            </details>
          );
        })}
      </div>
    </>
  );
}
