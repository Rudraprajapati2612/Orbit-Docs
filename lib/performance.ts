import data from "../data/v4.json";
export type Run = (typeof data.runs)[number];
export const missing = "Not recorded";
export const format = (n?: number) =>
  n === undefined
    ? missing
    : n.toLocaleString("en-US", { maximumFractionDigits: 3 });
export function spread(values: number[]) {
  const a = [...values].sort((x, y) => x - y),
    n = a.length;
  if (!n) return undefined;
  return {
    n,
    mean: a.reduce((s, x) => s + x, 0) / n,
    median: (a[Math.floor(n / 2)] + a[Math.floor((n - 1) / 2)]) / 2,
    min: a[0],
    max: a[n - 1],
    p95: n >= 20 ? a[Math.ceil(0.95 * n) - 1] : undefined,
  };
}
export function metrics(rows: Run[]) {
  const q = rows.flatMap<{ size: number; input: number }>((r) => r.trace);
  const sum = (key: "input" | "read" | "output" | "thinking" | "charge") =>
    rows.reduce((s, r) => s + r[key], 0);
  const ok = rows.filter((r) => r.success).length;
  const total = sum("charge");
  const review = rows[0]?.task === "Web review";
  const rate = (n: number, d = rows.length) => (d ? (100 * n) / d : undefined);
  const average = (
    key:
      | "seconds"
      | "first"
      | "tools"
      | "requests"
      | "peak"
      | "cutoffs"
      | "resume"
      | "resets"
      | "overlaps"
      | "duplicateReads"
      | "write",
  ) =>
    spread(rows.flatMap((r) => (r[key] === undefined ? [] : [r[key]])))?.mean;
  const n = rows.length;
  const mean = (x: number) => (n ? x / n : undefined);
  const facts = rows.reduce((a, r) => a + (r.correctFacts ?? 0), 0);
  const required = rows.reduce((a, r) => a + (r.requirements ?? 0), 0);
  const sections = rows.flatMap((r) =>
    r.finalSections == null ? [] : [r.finalSections],
  );
  return {
    "Completion %": rate(ok),
    "Requested facts correct %": rate(facts, required),
    "Requirement coverage %": review
      ? rate(
          sections.reduce((a, b) => a + b, 0),
          sections.length * 6,
        )
      : rate(facts, required),
    "Exact definitions %": review
      ? undefined
      : rate(
          rows.reduce((a, r) => a + (r.definitions ?? 0), 0),
          4 * n,
        ),
    "All claims cited %": review
      ? rate(rows.filter((r) => r.strictCitations).length)
      : undefined,
    "Input tokens": mean(sum("input")),
    "Ordinary input": mean(
      rows.reduce((a, r) => a + r.input - r.read - r.write, 0),
    ),
    "Cache writes": average("write"),
    "Cache reads": mean(sum("read")),
    "Cache hit %": rate(sum("read"), sum("input")),
    "Output tokens": mean(sum("output")),
    "Thinking tokens": mean(sum("thinking")),
    "Thinking share %": rate(sum("thinking"), sum("output")),
    "Visible tokens": undefined,
    "Estimated ₹": mean(total),
    "Total estimated ₹": n ? total : undefined,
    "₹ per completion": ok ? total / ok : undefined,
    "Seconds to stop": average("seconds"),
    "First text ms": average("first"),
    "Provider requests": average("requests"),
    "Tool calls": average("tools"),
    "Duplicate reads": average("duplicateReads"),
    Overlaps: average("overlaps"),
    "Peak input": average("peak"),
    Resets: average("resets"),
    "Recovery success %": undefined,
    "Continuation sends": average("resume"),
    Cutoffs: average("cutoffs"),
    "Mean absolute error %": spread(
      q.map((x) => (100 * Math.abs(x.size - x.input)) / x.input),
    )?.mean,
    "Underestimated %": rate(
      q.filter((x) => x.size < x.input).length,
      q.length,
    ),
    "Overflow stops": n ? rows.filter((r) => r.overflow).length : undefined,
    "Index rebuilds": undefined,
    "Explicit synthesis %": rate(rows.filter((x) => x.synthesis).length),
  };
}
export function delta(
  a: number | undefined,
  b: number | undefined,
  rate: boolean,
) {
  if (a === undefined || b === undefined) return missing;
  const diff = b - a;
  return (
    (diff > 0 ? "+" : "") +
    format(diff) +
    (rate ? " pp" : a ? " (" + format((100 * diff) / a) + "%)" : "")
  );
}
