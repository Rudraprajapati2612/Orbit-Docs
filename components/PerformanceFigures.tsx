"use client";
import { useState } from "react";
import data from "@/data/v4.json";
import local from "@/data/v4-offline.json";
import { format, spread } from "@/lib/performance";
export function Bar({
  name,
  val,
  max,
  label,
  old,
}: {
  name: string;
  val?: number;
  max: number;
  label?: string;
  old?: boolean;
}) {
  return (
    <div className="pBar">
      <span>{name}</span>
      <strong>{label ?? format(val)}</strong>
      {val !== undefined && (
        <div>
          <i
            className={old ? "vThree" : ""}
            style={{ width: Math.min(100, (100 * val) / max) + "%" }}
          />
        </div>
      )}
    </div>
  );
}
export function Cache() {
  const [step, set] = useState(5),
    [reset, R] = useState(false);
  return (
    <>
      <b>AI Credits · one synthetic sequence per policy</b>
      <div className="steps">
        {data.cache.fixed.map((_, i) => (
          <button key={i} aria-pressed={i === step} onClick={() => set(i)}>
            Send {i + 1}
          </button>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={reset}
          onChange={(e) => R(e.target.checked)}
        />{" "}
        Simulate a changed prefix on this send
      </label>
      {(["fixed", "rolling"] as const).map((k) => {
        const x = data.cache[k][step];
        return (
          <div key={k}>
            <Bar
              name={
                (k === "fixed" ? "V3 fixed" : "V4 rolling") +
                " · reused / " +
                x.count +
                " input tokens"
              }
              val={reset ? 0 : x.read}
              max={x.count}
              old={k === "fixed"}
            />
            <small>
              {reset
                ? "Illustration · " + x.count + " tokens outside the old prefix"
                : x.write +
                  " created · " +
                  x.ordinary +
                  " ordinary · " +
                  x.marks.join(" → ")}
            </small>
          </div>
        );
      })}
      <p>Provider reads across all six sends, on a shared 18,922-token scale</p>
      {data.cache.fixed.map((x, i) => (
        <div key={i}>
          <Bar name={"V3 · " + (i + 1)} val={x.read} max={18922} old />
          <Bar
            name={"V4 · " + (i + 1)}
            val={data.cache.rolling[i].read}
            max={18922}
          />
        </div>
      ))}
      <small>
        The last two markers move only in V4. Estimated sequence costs were
        ₹0.338 fixed and ₹0.291 rolling including output. One synthetic sequence
        cannot measure expiry.
      </small>
      <details>
        <summary>Provider counters</summary>
        <pre>{JSON.stringify(data.cache, null, 2)}</pre>
      </details>
    </>
  );
}
export function ToolTimes() {
  const [trial, T] = useState(0);
  return (
    <>
      <label>
        Offline pair {trial + 1} of 12
        <input
          type="range"
          min="0"
          max="11"
          value={trial}
          onChange={(e) => T(+e.target.value)}
        />
      </label>
      {[1, 4].map((width) => {
        const a = local.trials.filter((t) => t.concurrency === width),
          t = a[trial];
        const s = spread(a.map((t) => t.ms))!;
        return (
          <div key={width}>
            <b>
              V4 · peak {t.peak} · {format(t.ms)} ms
            </b>
            {t.spans.map(([i, start, ms]) => (
              <div key={i} className="pSpan">
                <span>{i + 1}</span>
                <div>
                  <i style={{ marginLeft: start + "%", width: ms + "%" }} />
                </div>
                {format(ms)} ms
              </div>
            ))}
            <small>
              Mean {format(s.mean)} · median {format(s.median)} · range{" "}
              {format(s.min)}–{format(s.max)} ms
            </small>
          </div>
        );
      })}
      <p>
        Each lane shows elapsed time from 0 to 100 ms. These are simulated
        waits. The fourth result carries an error. All eight stayed in request
        order.
      </p>
    </>
  );
}
