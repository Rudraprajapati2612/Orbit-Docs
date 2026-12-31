"use client";
import Link from "next/link";
import { useState } from "react";
import data from "@/data/v4.json";
import {
  metrics,
  format,
  delta,
  spread,
  missing,
  type Run,
} from "@/lib/performance";
import { Bar, ToolTimes, Cache } from "./PerformanceFigures";
function Distribution({ rows }: { rows: Run[] }) {
  return (
    <details>
      <summary>Means, medians and ranges · {rows[0].snapshot}</summary>
      {(
        [
          "input",
          "output",
          "thinking",
          "read",
          "write",
          "charge",
          "seconds",
          "first",
          "requests",
          "tools",
          "peak",
          "cutoffs",
          "resume",
          "duplicateReads",
          "overlaps",
          "resets",
        ] as const
      ).map((k) => {
        const x = spread(
          rows.flatMap((r) => (r[k] === undefined ? [] : [r[k]])),
        );
        return (
          <div className="pair" key={k}>
            <b>
              {k} {k === "charge" ? "₹" : k === "first" ? "ms" : ""}
            </b>
            {x
              ? "n=" +
                x.n +
                " · " +
                format(x.mean) +
                " / " +
                format(x.median) +
                " · " +
                format(x.min) +
                "–" +
                format(x.max)
              : missing}
          </div>
        );
      })}
    </details>
  );
}
export default function PerformanceExplorer() {
  const [showCache, setCache] = useState(false),
    [showTools, setTools] = useState(false);
  const [version, V] = useState("All"),
    [task, T] = useState("Web review"),
    [study, S] = useState("Controlled"),
    [cache, C] = useState("All"),
    [metric, M] = useState<keyof ReturnType<typeof metrics>>("Completion %");
  const rows = data.runs.filter(
    (r) =>
      r.task === task &&
      r.study === study &&
      (version === "All" || version === r.version) &&
      (cache === "All" || cache === r.cache),
  );
  const groups = [...new Set(rows.map((r) => r.snapshot))].map((s) =>
    rows.filter((r) => r.snapshot === s),
  );
  const stats = groups.map(metrics),
    keys = Object.keys(metrics([])) as (keyof ReturnType<typeof metrics>)[];
  const max = metric.endsWith("%")
    ? 100
    : Math.max(1, ...stats.map((s) => s[metric] ?? 0));
  function select(
    label: string,
    values: string[],
    value: string,
    change: (x: string) => void,
  ) {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => change(e.target.value)}>
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function value(i: number, k: typeof metric) {
    return k === "₹ per completion" && stats[i][k] === undefined
      ? "Undefined"
      : format(stats[i][k]);
  }
  return (
    <>
      <figcaption>Execution study · {data.id}</figcaption>
      <div className="steps">
        {select("Version", ["All", "V2", "V3", "V4"], version, V)}
        {select("Study", ["Controlled", "Historical"], study, S)}
        {select("Task", ["Web review", "Definition check"], task, T)}
        {select("First request", ["All", "Cold", "Warm"], cache, C)}
      </div>
      <small>
        Cold means zero cache reads on send one. Warm includes partial hits. No
        forced eviction. Each bar uses the available attempts for that snapshot.
      </small>
      {!rows.length ? (
        <div className="result">
          {missing} for this selection.{" "}
          {version === "V2" && (
            <>
              The V2 tasks differ.{" "}
              <Link href="/benchmarks#arm">
                Open Experiment 01 and select V2 →
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          {select("Compare", keys, metric, (x) => M(x as typeof metric))}
          <div aria-live="polite">
            {groups.map((g, i) => (
              <Bar
                key={g[0].snapshot}
                name={
                  g[0].version +
                  " · " +
                  g[0].snapshot +
                  " · n=" +
                  (metric === "₹ per completion"
                    ? g.length
                    : g.filter((r) => metrics([r])[metric] !== undefined)
                        .length)
                }
                val={stats[i][metric]}
                label={value(i, metric)}
                max={max}
                old={g[0].version === "V3"}
              />
            ))}
          </div>
          <small>
            Means per attempt unless marked total. Token shares pool tokens.
            Estimation errors pool sent requests. First text includes progress.
            Failed runs count toward cost. A short failed attempt can make the
            average look fast.
          </small>
          <details open>
            <summary>All metrics · {rows.length} attempts</summary>
            <div
              className="pTable"
              tabIndex={0}
              role="region"
              aria-label="Measurement comparison"
            >
              <table>
                <thead>
                  <tr>
                    <th>Measurement</th>
                    <th>V2</th>
                    {groups.map((g) => (
                      <th key={g[0].snapshot}>
                        {g[0].version} · {g[0].snapshot}
                      </th>
                    ))}
                    {study === "Controlled" && groups.length === 2 && (
                      <th>V3 → V4</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td>{missing}</td>
                      {groups.map((g, i) => (
                        <td key={i}>{value(i, k)}</td>
                      ))}
                      {study === "Controlled" && groups.length === 2 && (
                        <td>
                          {delta(stats[0][k], stats[1][k], k.endsWith("%"))}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <small>
              pp means percentage points. V2 had different tasks. Missing
              durations, counters and outcomes stay out of means. No percentiles
              for groups of at most three attempts. Coverage counts delivered
              sections on new reviews. The short score covers only the requested
              facts. All-claim citation success requires every claim to be
              supported.
            </small>
          </details>
          {groups.map((g) => (
            <Distribution key={g[0].snapshot} rows={g} />
          ))}
          <details>
            <summary>Task, conditions and grading</summary>
            {data.model} · {data.target} · {data.config}
            <pre>{task === "Web review" ? data.prompt : data.short}</pre>
            {data.criteria}
          </details>
          {rows.map((r) => (
            <details key={r.run}>
              <summary>
                {r.version} · {r.run} · {r.cache} ·{" "}
                {r.success ? "Delivered" : "Incomplete"} · {r.stop}
              </summary>
              <div className="result">
                {r.grade} · {r.failure && r.failure + " · "} {r.snapshot} · ₹
                {format(r.charge)} estimated · seconds {format(r.seconds)} ·
                resets {format(r.resets)}
              </div>
              {r.trace.map((x, i) => (
                <div key={i}>
                  <Bar
                    name={i + 1 + " · " + x.phase + " · " + x.stop}
                    val={x.input}
                    max={r.peak}
                    old={r.version === "V3"}
                  />
                  <small>
                    {x.read} read + {x.write} written +{" "}
                    {x.input - x.read - x.write} ordinary input tokens ·{" "}
                    {x.thinking} thinking within {x.output} output
                  </small>
                </div>
              ))}
              <details>
                <summary>Sanitized measurements · JSON</summary>
                <pre>{JSON.stringify(r, null, 2)}</pre>
              </details>
            </details>
          ))}
        </>
      )}
      <details>
        <summary>
          Field notes · ten saved sessions outside the comparison
        </summary>
        <p>
          Anonymous workspace letters link sessions from the same repository.
          Each saved a response. No independent grade or fixed snapshot was
          available. These are session totals, including follow-ups.
        </p>
        {data.manual.map((x) => (
          <div className="result" key={x.task}>
            <b>
              {x.workspace} · {x.task}
            </b>
            <br />
            {x.requests} requests · {x.tools} tools · {x.seconds} s ·{" "}
            {format(x.input)} input · {format(x.output)} output ·{" "}
            {format(x.peak)} peak input tokens · {x.resets} resets
          </div>
        ))}
      </details>
      <details onToggle={(e) => setCache(e.currentTarget.open)}>
        <summary>Independent cache experiment</summary>
        {showCache && <Cache />}
      </details>
      <details onToggle={(e) => setTools(e.currentTarget.open)}>
        <summary>Offline tool timelines</summary>
        {showTools && <ToolTimes />}
      </details>
    </>
  );
}
