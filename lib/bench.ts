export type Trial = {
  mode: string;
  task: string;
  rep: number;
  grade: string;
  requests: number;
  calls: number;
  input: number | null;
  output: number | null;
  cacheRead: number | null;
  cacheWrite: number | null;
  seconds: number | null;
  inr: number | null;
  stop: string;
  review: string;
  claims: string[];
  toolMs: number | null;
  trace: (string | boolean | null | number)[][];
  cause?: string;
  turns: number[][];
};
export const labels = {
  accuracy: "Strict accuracy %",
  correct: "Correct",
  partial: "Partial",
  wrong: "Wrong",
  input: "Input tokens",
  output: "Output tokens",
  tokens: "Combined",
  cache: "Cache read tokens",
  writes: "Cache write tokens",
  peak: "Peak input tokens",
  limits: "Output interruptions",
  reads: "File reads",
  listings: "Directory listings",
  paths: "Path searches",
  content: "Content searches",
  calls: "Tool calls",
  requests: "Model requests",
  seconds: "Total seconds",
  inr: "Gateway ₹",
};
export type Metric = keyof typeof labels;
export function summarize(rows: Trial[]): Record<Metric, number | null> {
  if (!rows.length) throw Error("No attempts");
  function sum(
    key:
      | "input"
      | "output"
      | "cacheRead"
      | "cacheWrite"
      | "calls"
      | "requests"
      | "seconds"
      | "inr",
  ) {
    let total = 0;
    for (const row of rows) {
      const n = row[key];
      if (n == null) return null;
      total += n;
    }
    return total;
  }
  const count = (grade: string) => rows.filter((r) => r.grade === grade).length;
  const tool = (name: string) =>
    rows.reduce((n, r) => n + r.trace.filter((t) => t[1] === name).length, 0);
  const input = sum("input"),
    output = sum("output"),
    correct = count("correct");
  const peaks = rows.flatMap((r) => r.turns.map((t) => t[0]));
  return {
    accuracy: (100 * correct) / rows.length,
    correct,
    partial: count("partial"),
    wrong: count("wrong"),
    input,
    output,
    tokens: input == null || output == null ? null : input + output,
    cache: sum("cacheRead"),
    writes: sum("cacheWrite"),
    peak:
      peaks.length && peaks.every(Number.isFinite) ? Math.max(...peaks) : null,
    limits: rows.filter((r) => r.stop === "max_tokens").length,
    reads: tool("read_file"),
    listings: tool("list_files"),
    paths: tool("search_files"),
    content: tool("search_content"),
    calls: sum("calls"),
    requests: sum("requests"),
    seconds: sum("seconds"),
    inr: sum("inr"),
  };
}
