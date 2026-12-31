// Run with Bun. Dry by default. Adapt only the benchmark transport in private scratch space.
import { mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const root = resolve(import.meta.dirname, "../..");
const dir = await mkdtemp(join(tmpdir(), "orbit-review-"));
await symlink(join(root, "node_modules"), join(dir, "node_modules"));
const live = process.argv.includes("--live");
const task = process.argv[2];
if (!["review", "definitions", "cache"].includes(task))
  throw Error("Choose review, definitions or cache");
const data = JSON.parse(
  await readFile(join(root, "orbit-journey/data/v4.json"), "utf8"),
);
const cache = task === "cache";
const script = await readFile(
  join(root, "bench", cache ? "v4-cache.ts" : "v4-live.ts"),
  "utf8",
);
const cap = task === "review" ? 260000 : 120000;
const prepared = script
  .replaceAll('"../src/', JSON.stringify(join(root, "src") + "/").slice(0, -1))
  .replace("i <= 3", "i <= 1")
  .replaceAll("260000", String(cap))
  .replace(
    'await Bun.file("../../docs/orbit-v4/prompt.txt").text()',
    JSON.stringify(task === "review" ? data.prompt : data.short),
  )
  .replace(
    "const u = response.usage;",
    'const u = response.usage; console.log("usage", JSON.stringify([u.input_tokens,u.cache_read_input_tokens,u.cache_creation_input_tokens,u.output_tokens,u.output_tokens_details?.thinking_tokens,response.stop_reason]));',
  );
if (
  !cache &&
  (!prepared.includes("i <= 1") ||
    !prepared.includes("Control budget exhausted") ||
    !prepared.includes(
      JSON.stringify(task === "review" ? data.prompt : data.short),
    ))
)
  throw Error("Review updated runner before use");
if (cache && !prepared.includes("i < 6"))
  throw Error("Review updated cache probe before use");
console.log("Private measurements", dir);
for (const tag of cache
  ? ["rolling", "fixed"]
  : task === "review"
    ? ["b1", "v1", "v2", "b2", "b3", "v3"]
    : ["v4", "b4"]) {
  const file = join(dir, tag + ".ts");
  const source =
    tag === "fixed"
      ? prepared.replace(
          "const marks = rollCache(req);",
          'const marks = i <= 2 ? rollCache(req) : ["system","task","message-4","message-2"];',
        )
      : prepared;
  await writeFile(file, source, { mode: 0o600 });
  if (cache && !live) continue;
  const cmd = ["bun", "--no-env-file", file];
  if (tag.startsWith("b")) cmd.push("--baseline");
  if (live) cmd.push("--live");
  const child = Bun.spawn(cmd, { cwd: root, stdout: "pipe", stderr: "ignore" });
  const out = await new Response(child.stdout).text();
  await writeFile(join(dir, tag), out, { mode: 0o600 });
  const status = await child.exited;
  console.log(
    tag,
    status ? "Stopped, inspect private session diagnostics" : "Finished",
  );
  if (status) {
    const used = out
      .split("\n")
      .filter((x) => x.startsWith("usage "))
      .reduce(
        (sum, x) =>
          sum +
          JSON.parse(x.slice(6))
            .slice(0, 4)
            .reduce((a, b) => a + b, 0),
        0,
      );
    if (!tag.startsWith("b") || used + 65536 <= cap)
      throw Error("Trial failed");
  }
}
