import {
  readFileSync as read,
  writeFileSync as save,
  readdirSync,
} from "node:fs";
const json = (p) => JSON.parse(read(p, "utf8"));
const root = "../bench/results/v2-20261227-144039-i1mzu6tg/";
export const tasks = json("../bench/tasks.json");
export const names = ["V1", "V2 Retrieval", "V2 Full"];
export const metrics = json(root + "metrics.json").overall;
const failures = json(root + "failures.json");
export const rows = [];
for (const dir of ["historical", "retrieval", "full"]) {
  for (const file of readdirSync(root + "trajectories/" + dir)) {
    const r = json(root + "trajectories/" + dir + "/" + file);
    const {
      mode,
      task,
      rep,
      grade,
      requests,
      calls,
      input,
      output,
      cacheRead,
      cacheWrite,
      seconds,
      inr,
      stop,
    } = r;
    const trace = r.tools.map(({ turn, name, args, ok }) => [
      turn,
      name,
      args.query,
      args.path,
      args.offset,
      ok,
    ]);
    rows.push({
      mode,
      task,
      rep,
      grade,
      requests,
      calls,
      input,
      output,
      cacheRead,
      cacheWrite,
      seconds,
      inr,
      stop,
      review: r.review,
      claims: r.claims,
      toolMs: r.toolMs,
      trace,
      cause: failures[[mode, task, rep].join("-")]?.cause,
      turns: r.turns.map((t) => [t.input, t.output]),
    });
  }
}
for (const [mode, m] of Object.entries(metrics)) {
  const list = rows.filter((r) => r.mode === mode);
  if (
    list.length !== 24 ||
    list.filter((r) => r.grade === "correct").length !== m.correct
  )
    throw Error(mode);
  for (const k of ["input", "output", "calls", "requests", "seconds", "inr"]) {
    if (Math.abs(m[k] - list.reduce((n, r) => n + r[k], 0)) > 1e-6)
      throw Error(mode + k);
  }
}
save(
  "assets/data/results.js",
  "window.orbitResults=" + JSON.stringify({ tasks, rows, names }) + ";\n",
);
