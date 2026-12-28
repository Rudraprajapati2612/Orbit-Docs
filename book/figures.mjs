import { names, metrics, tasks, rows } from "./data.mjs";
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export const inline = (s) =>
  esc(s)
    .replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
const frame = (title, body, desc = "", cl = "") =>
  `<figure class="${cl}"><figcaption>${title}</figcaption>${body}${desc ? "<small>" + desc + "</small>" : ""}</figure>`;
const table = (arr) =>
  '<div class="scroll" tabindex="0"><table>' +
  arr
    .map(
      (r, i) =>
        "<tr>" +
        r
          .map((v, j) =>
            i && j
              ? "<td>" + v + "</td>"
              : '<th scope="' + (i ? "row" : "col") + '">' + v + "</th>",
          )
          .join("") +
        "</tr>",
    )
    .join("") +
  "</table></div>";
const flow = (s) =>
  '<div class="flow">' +
  s
    .split(" → ")
    .map((x) => "<span>" + esc(x) + "</span>")
    .join('<i aria-hidden="true">→</i>') +
  "</div>";
const steps =
  '<div class="stepper"><button data-move="-1" aria-label="Previous step">←</button><output></output><button data-move="1" aria-label="Next step">→</button></div>';
export function fig(line, n) {
  const [kind, ...r] = line.slice(1).split("|"),
    [a, b, c] = r;
  switch (kind) {
    case "detail":
      return (
        "<details><summary>" +
        a +
        "</summary><p>" +
        inline(b) +
        "</p></details>"
      );
    case "code":
      return frame(
        a,
        '<button class="copy" data-code>Copy</button><pre><code>' +
          esc(b.replaceAll("\\n", "\n")) +
          "</code></pre>",
        "",
        "snippet",
      );
    case "vthree":
      return frame(
        "Proposed V3 · one preparation cycle",
        '<div class="branch"><strong>Agent runtime</strong><span>↓ &nbsp; Record and retrieve &nbsp; ↓</span><div><b>Raw history<small>Messages and results</small></b><b>Working memory<small>Facts and progress</small></b><b>Repository index<small>Paths and symbols</small></b></div><span>↓ &nbsp; Select evidence &nbsp; ↓</span><strong>ContextManager</strong><span>↓ &nbsp; Prepared request</span><strong>Model</strong><span>↩ &nbsp; Reply to the runtime</span></div>',
        "I would keep raw messages, verified findings and source locations separate, selecting what to send before each call.",
        "diagram",
      );
    case "flow":
      return frame(a, flow(b), c, "diagram");
    case "img":
      return frame(
        b,
        '<img loading="lazy" src="../assets/diagrams/' +
          a +
          '" alt="' +
          c +
          '">',
        c,
        "diagram original",
      );
    case "table":
      return table(r.map((x) => x.split("~").map(inline)));
    case "compare":
      return frame(
        "V1 and V2 · implemented paths",
        "<b>V1</b>" +
          flow("Prompt → Model → Inline tools → Append history") +
          "<b>V2</b>" +
          flow("State → ContextManager → Model → Registry → State"),
        "V2 builds a separate request from state every turn.",
        "diagram",
      );
    case "bars":
      return frame(
        a,
        r
          .slice(1)
          .map((x) => {
            const [s, v] = x.split("~");
            return (
              '<div class="bar"><span>' +
              s +
              '</span><meter value="' +
              v +
              '" max="24">' +
              v +
              "</meter><b>" +
              v +
              "</b></div>"
            );
          })
          .join(""),
        "Scale from 0 to 24 attempts.",
      );
    case "grades":
      return (
        table([
          ["Task", ...(n === 3 ? ["V1"] : names)],
          ...tasks.map((t) => [
            t.id,
            ...(n === 3 ? ["A"] : ["A", "B", "C"]).map((m) =>
              rows
                .filter((x) => x.task === t.id && x.mode === m)
                .map(
                  (x) =>
                    '<span class="' +
                    x.grade +
                    '" title="' +
                    x.grade +
                    '">' +
                    x.grade[0].toUpperCase() +
                    "</span>",
                )
                .join(" "),
            ),
          ]),
        ]) +
        "<small>C correct · P partial · W wrong. Each letter is one attempt.</small>"
      );
    case "metrics":
      return table([
        ["Measured", ...names, "Full vs V1"],
        ...Object.entries({
          accuracy: "Strict accuracy %",
          input: "Input",
          output: "Output",
          tokens: "Total tokens",
          calls: "Tool calls",
          requests: "Requests",
          seconds: "Seconds",
          inr: "Cost ₹",
          inrPerCorrect: "₹ per correct",
          tokensPerCorrect: "Tokens per correct",
          truncations: "Output caps",
        }).map(([k, v]) => {
          let [x, y, z] = Object.values(metrics).map((m) => m[k]);
          return [
            v,
            ...[x, y, z].map((f) =>
              f.toLocaleString("en-US", {
                maximumFractionDigits: k.startsWith("inr") ? 4 : 2,
              }),
            ),
            (z > x ? "+" : "") +
              (k === "accuracy"
                ? (z - x).toFixed(2) + " pp"
                : ((z / x - 1) * 100).toFixed(2) + "%"),
          ];
        }),
      ]);
    case "cut":
      return frame(
        "The inaccessible record · bun.lock",
        '<div class="cut"><span></span><b></b></div><small>0 — 12,000 visible · marker at 66,978 · end at 84,057</small>',
        "The orange slice is the entire range V1 could show.",
        "diagram",
      );
    case "session":
      return table([
        ["First prompt", "Recorded or calculated"],
        ["User prompts", "1"],
        ["Model requests", "11"],
        ["Tool calls", "49"],
        ["Input tokens", "186,282"],
        ["Output tokens", "11,792"],
        ["Total tokens", "198,074"],
        ["Average input per request", "16,935"],
        ["Last request occupancy", "28,499 / 32,000"],
        ["Utilization", "89.06%"],
        ["Cached reads", "0"],
        ["Saved notes", "0"],
        ["Elapsed time", "66.51 seconds"],
      ]);
    case "sim":
      return frame(
        "Illustration · simulated requests",
        steps + '<div class="live" aria-live="polite"></div>',
        "Simulated values only. Each call includes 2,000 fixed tokens. Earlier output and results move into history.",
        "sim",
      );
    case "budget":
      return frame(
        "Budget lab · illustrative inputs",
        '<label>Raw input estimate <input type="range" min="10000" max="46000" step="100" value="30000"></label><div class="live" aria-live="polite"></div>',
        "This example assumes 6,000 tokens can be pruned and another 8,000 removed by compaction. Actual edits depend on exchange sizes.",
        "budget",
      );
    case "cycle":
      return frame(
        "A possible retrieval cycle",
        steps +
          '<ol class="loop">' +
          [
            "Read file",
            "Add result",
            "History grows",
            "Prune text",
            "Lose passage",
            "Request reread",
            "Add new result",
            "Prune again",
          ]
            .map((s) => "<li>" + s + "</li>")
            .join("") +
          '</ol><p aria-live="polite"></p>',
        "A hypothesis about the loop. Exact repeated calls were not recorded.",
        "cycle",
      );
    case "prune":
      return frame(
        "One real result · before and after fitting",
        '<div class="toggle"><button data-prune="0">Before</button><button data-prune="1">After</button></div><pre aria-live="polite"></pre>',
        "Reconstruction using the measured web manifest and the implemented omission rule. The benchmark itself did not prune this result.",
        "pruning",
      );
    case "explore":
      return '<a class="action" href="../benchmarks/index.html">Open benchmark explorer ↗</a>';
    case "end":
      return (
        '<section class="end"><h2>What I learned</h2><p>' +
        a +
        "</p><p><b>Still open</b> " +
        b +
        "</p><p><b>Next step</b> " +
        c +
        "</p></section>"
      );
    default:
      throw Error(kind);
  }
}
