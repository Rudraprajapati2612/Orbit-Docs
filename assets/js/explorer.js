const { rows, tasks, names } = window.orbitResults;
const escapeText = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const label = (m) => names["ABC".indexOf(m)];
const field = (id) => one("#" + id).value;
const sum = (rs, k) =>
  rs.every((x) => x[k] != null) ? rs.reduce((v, x) => v + x[k], 0) : null;
const val = (n, d = 0) =>
  n == null
    ? "Not recorded"
    : n.toLocaleString("en-US", { maximumFractionDigits: d });
function summarize(rs) {
  const count = (g) => rs.filter((r) => r.grade === g).length;
  const correct = count("correct"),
    input = sum(rs, "input"),
    output = sum(rs, "output");
  const countTool = (name) =>
    rs.reduce((n, r) => n + r.trace.filter((t) => t[1] === name).length, 0);
  return {
    name: label(rs[0].mode),
    accuracy: (100 * correct) / rs.length,
    correct,
    partial: count("partial"),
    wrong: count("wrong"),
    input,
    output,
    tokens: input + output,
    cache: sum(rs, "cacheRead"),
    writes: sum(rs, "cacheWrite"),
    reads: countTool("read_file"),
    listings: countTool("list_files"),
    paths: countTool("search_files"),
    content: countTool("search_content"),
    limits: rs.filter((r) => r.stop === "max_tokens").length,
    peak: Math.max(...rs.flatMap((r) => r.turns.map((t) => t[0]))),
    calls: sum(rs, "calls"),
    requests: sum(rs, "requests"),
    seconds: sum(rs, "seconds"),
    inr: sum(rs, "inr"),
  };
}
function trace(r) {
  const calls = r.turns
    .map(([input, output], i) => {
      const tools = r.trace
        .filter((t) => t[0] === i + 1)
        .map(
          ([, name, q, path, offset, ok]) =>
            "  " +
            (ok ? "" : "Failed · ") +
            name +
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
        val(input) +
        " in / " +
        val(output) +
        " out\n" +
        (tools || "  " + r.stop)
      );
    })
    .join("\n");
  return (
    "<details><summary>" +
    label(r.mode) +
    " · trial " +
    r.rep +
    " · " +
    r.grade +
    "<small>" +
    val(r.input + r.output) +
    " tokens</small></summary><p>" +
    [
      escapeText(r.cause || ""),
      r.stop,
      r.calls + " tool calls",
      val(r.seconds, 2) + " s",
      "₹" + val(r.inr, 4),
    ]
      .filter(Boolean)
      .join(" · ") +
    "</p><p>" +
    escapeText(r.review) +
    "</p>" +
    r.claims.map((c) => "<p>Review flag · " + escapeText(c) + "</p>").join("") +
    "<small>Tool execution time · " +
    (r.toolMs == null ? "Not recorded" : val(r.toolMs, 2) + " ms") +
    '</small><pre class="trace">' +
    escapeText(calls) +
    "</pre></details>"
  );
}
function render() {
  const selected = tasks.filter(
    (t) => !field("suite") || t.kind === field("suite"),
  );
  const rs = rows.filter(
    (r) =>
      (!field("arm") || field("arm") === r.mode) &&
      selected.some((t) => t.id === r.task),
  );
  const arms = [...new Set(rs.map((r) => r.mode))].sort(),
    stats = arms.map((m) => summarize(rs.filter((r) => r.mode === m))),
    k = field("metric");
  const max = k === "accuracy" ? 100 : Math.max(...stats.map((s) => s[k]));
  const num = (x) =>
    val(x, k === "inr" ? 4 : 2) + (k === "accuracy" ? "%" : "");
  const categories = [...new Set(rs.map((r) => r.cause).filter(Boolean))];
  one("#results").innerHTML =
    "<figure><figcaption>" +
    one("#metric").selectedOptions[0].textContent +
    " · " +
    rs.length +
    " attempts</figcaption>" +
    stats
      .map(
        (s) =>
          '<div class="bar"><span>' +
          s.name +
          '</span><meter max="' +
          max +
          '" value="' +
          s[k] +
          '"></meter><b>' +
          num(s[k]) +
          "</b></div>",
      )
      .join("") +
    "<small>Scale from 0 to " +
    num(max) +
    ". Totals include all attempts.</small></figure>" +
    '<div class="scroll" tabindex="0"><table><tr><th>Outcome</th>' +
    stats.map((s) => "<th>" + s.name + "</th>").join("") +
    "</tr>" +
    Object.entries({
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
    })
      .map(
        ([key, name]) =>
          "<tr><th>" +
          name +
          "</th>" +
          stats
            .map((s) => "<td>" + val(s[key], key === "inr" ? 4 : 2) + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table></div>" +
    "<h3>Primary causes of misses</h3><p>" +
    (categories
      .map(
        (c) => escapeText(c) + " · " + rs.filter((r) => r.cause === c).length,
      )
      .join("<br>") || "No partial or wrong answers in this selection.") +
    "</p><h2>Questions and traces</h2>" +
    selected
      .map((t) => {
        const subset = rs.filter((r) => r.task === t.id);
        return (
          "<details><summary>" +
          t.id +
          "<small>" +
          subset.filter((r) => r.grade === "correct").length +
          " of " +
          subset.length +
          " correct</small></summary><p>" +
          escapeText(t.task) +
          "</p><b>Required facts</b><ul>" +
          t.expected.map((x) => "<li>" + escapeText(x) + "</li>").join("") +
          "</ul>" +
          subset.map(trace).join("") +
          "</details>"
        );
      })
      .join("");
}
all(".filters select").forEach((s) => (s.onchange = render));
one("#reset").onclick = () => {
  all(".filters select").forEach((s) => (s.selectedIndex = 0));
  render();
};
render();
