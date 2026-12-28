"use client";
import { useEffect, useState } from "react";
import { budget, request, fmt } from "@/lib/math";
function Stack({ values, total }: { values: number[]; total: number }) {
  return (
    <div className="stack" aria-hidden>
      {values.map((n, i) => (
        <span key={i} style={{ width: (n / total) * 100 + "%" }} />
      ))}
    </div>
  );
}
function Budget() {
  const [raw, setRaw] = useState(30000),
    [config, set] = useState(["32000", "4096", "1024"]);
  const [total, out, safety] = config.map((x) => (x === "" ? NaN : Number(x)));
  const result = budget(raw, total, out, safety);
  return (
    <>
      <small>
        Recorded configuration · 32,000 − 4,096 − 1,024 = 26,880 input tokens
      </small>
      <div className="config">
        {["Working budget", "Output reserve", "Safety margin"].map(
          (label, i) => (
            <label key={label}>
              {label}
              <input
                type="number"
                min={0}
                value={config[i]}
                onChange={(e) =>
                  set(config.map((x, j) => (i === j ? e.target.value : x)))
                }
              />
            </label>
          ),
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <b>
          {total === 32000 && out === 4096 && safety === 1024
            ? "Recorded settings"
            : "Hypothetical settings"}
        </b>
        <button
          onClick={() => {
            set(["32000", "4096", "1024"]);
            setRaw(30000);
          }}
        >
          Reset
        </button>
      </div>
      <label>
        Raw input estimate{" "}
        <input
          type="range"
          min={10000}
          max={46000}
          step={100}
          value={raw}
          onChange={(e) => setRaw(+e.target.value)}
        />
      </label>
      <div className="live" aria-live="polite">
        {result ? (
          <>
            <strong>{fmt(raw)}</strong> raw tokens
            <Stack
              values={[
                result.input,
                result.capacity - result.input,
                out,
                safety,
              ]}
              total={total}
            />
            Input {fmt(result.input)} of {fmt(result.capacity)} · Output reserve{" "}
            {fmt(out)} · Safety {fmt(safety)}
            <hr />
            Pruned {fmt(result.prune)} · Compacted {fmt(result.compact)} ·
            Remaining {fmt(result.final)}
            <br />
            <b>
              {result.final > result.capacity
                ? "Stop · cannot fit"
                : result.compact
                  ? "Send after compaction"
                  : result.prune
                    ? "Send after pruning"
                    : "Send unchanged"}
            </b>
          </>
        ) : (
          <p role="alert">
            Use whole nonnegative counts and leave room for input.
          </p>
        )}
      </div>
    </>
  );
}
const cycle = [
  "I need a fact from a file.",
  "The executor returns the text and source.",
  "Later turns carry that evidence again.",
  "Under pressure an older result can become a reference.",
  "The path survives, but the specific fact may be gone.",
  "The model can ask for the same range again.",
  "That result enters a later request and counts toward input.",
  "The larger transcript can trigger another round of pruning.",
];
function Pruning() {
  const [after, set] = useState(false);
  const metadata = {
    source: "apps/web/package.json",
    offset: 0,
    totalChars: 636,
    retrievable: true,
    truncated: false,
  };
  return (
    <>
      <div className="toggle">
        {["Before", "After"].map((x, i) => (
          <button key={x} aria-pressed={after === !!i} onClick={() => set(!!i)}>
            {x}
          </button>
        ))}
      </div>
      <div className="comparison">
        {[
          { content: '… "dev": "next dev --port 3000", …', metadata },
          { omitted: true, metadata },
        ].map((obj, i) => (
          <div key={i} className={after === !!i ? "selected" : ""}>
            <b>{i ? "Prepared context" : "Raw result"}</b>
            <pre>{JSON.stringify(obj, null, 2)}</pre>
          </div>
        ))}
      </div>
      <p aria-live="polite">
        {after
          ? "The reference remains. The file content is omitted."
          : "The result includes content and source metadata."}
      </p>
    </>
  );
}
const execution = [
  "User request",
  "Agent harness",
  "Prepare context",
  "Model request",
  "Tool call",
  "Execute tool",
  "Tool result",
  "Next model request",
  "Final response",
];
function Steps({ kind, labels }: { kind: string; labels: string[] }) {
  const [i, step] = useState(0),
    [playing, play] = useState(false);
  const sim = kind === "sim",
    agent = kind === "execution",
    count = agent ? execution.length : 8;
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      step(i + 1);
      if (i + 2 === count) play(false);
    }, 1700);
    return () => clearTimeout(id);
  }, [playing, i, count]);
  const r = request(i);
  return (
    <>
      {!sim && (
        <ol className="loop">
          {(agent ? execution : labels).map((text, j) => (
            <li
              className={i === j ? "active" : ""}
              aria-current={i === j ? "step" : undefined}
              key={text}
            >
              {text}
            </li>
          ))}
        </ol>
      )}
      <div className="stepper">
        <button
          disabled={!i}
          aria-label="Previous step"
          onClick={() => {
            play(false);
            step(i - 1);
          }}
        >
          ←
        </button>
        <output>
          {sim ? "Request" : "Stage"} {i + 1} / {count}
        </output>
        <button
          disabled={i === count - 1}
          aria-label="Next step"
          onClick={() => {
            play(false);
            step(i + 1);
          }}
        >
          →
        </button>
      </div>
      <div className="toggle">
        <button
          onClick={() => {
            if (i === count - 1) step(0);
            play(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          onClick={() => {
            step(0);
            play(false);
          }}
        >
          Reset
        </button>
      </div>
      {sim ? (
        <div className="live" aria-live="polite">
          <Stack values={[2000, r.history, r.results, 500]} total={32000} />
          Fixed 2,000 · Previous history {fmt(r.history)} · New results{" "}
          {fmt(r.results)}
          <br />
          Input {fmt(r.input)} + output 500 ·{" "}
          {((r.input + 500) / 320).toFixed(1)}% occupied
          <hr />
          <strong key={i}>{fmt(r.cumulative)}</strong> cumulative tokens
        </div>
      ) : (
        !agent && <p aria-live="polite">{cycle[i]}</p>
      )}
    </>
  );
}
export function Lab({
  cls,
  caption,
  note,
  labels,
}: {
  cls: string;
  caption: string;
  note: string;
  labels: string[];
}) {
  return (
    <figure className={cls}>
      <figcaption>{caption}</figcaption>
      {cls === "budget" ? (
        <Budget />
      ) : cls === "pruning" ? (
        <Pruning />
      ) : (
        <Steps kind={cls} labels={labels} />
      )}
      <small>{note}</small>
    </figure>
  );
}
