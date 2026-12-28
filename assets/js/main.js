const one = (s, el = document) => el.querySelector(s),
  all = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement,
  theme = one(".theme");
function paint() {
  const dark = html.dataset.theme === "dark";
  theme.setAttribute("aria-pressed", String(dark));
  theme.innerHTML =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>'
      : '<path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z"/>') +
    "</svg>";
}
paint();
theme.onclick = () => {
  html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
  paint();
  try {
    localStorage.orbitTheme = html.dataset.theme;
  } catch {}
};
one(".menu").onclick = () => one("#drawer").showModal();
all("[data-close]").forEach(
  (b) => (b.onclick = () => b.closest("dialog").close()),
);
all("dialog").forEach(
  (d) =>
    (d.onclick = (e) => {
      if (e.target === d) d.close();
    }),
);
all("[data-top]").forEach((b) => (b.onclick = () => window.scrollTo(0, 0)));
const toc = all(".toc a");
function progress() {
  one("#progress").style.width =
    Math.min(
      100,
      (scrollY / Math.max(1, html.scrollHeight - innerHeight)) * 100,
    ) + "%";
  const active =
    toc
      .filter(
        (a) =>
          document.getElementById(a.hash.slice(1)).getBoundingClientRect().top <
          150,
      )
      .at(-1) || toc[0];
  toc.forEach((a) => a.classList.toggle("active", a === active));
}
addEventListener("scroll", progress, { passive: true });
addEventListener("resize", progress);
progress();
let timer;
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    document.body.append(field);
    field.select();
    const done = document.execCommand("copy");
    field.remove();
    if (!done) {
      prompt("Copy this text", text);
      return;
    }
  }
  one("#feedback").textContent = "Copied";
  clearTimeout(timer);
  timer = setTimeout(() => (one("#feedback").textContent = ""), 1700);
}
all("[data-anchor]").forEach(
  (b) =>
    (b.onclick = () =>
      copy(location.href.split("#")[0] + "#" + b.dataset.anchor)),
);
all("[data-code]").forEach(
  (b) => (b.onclick = () => copy(one("code", b.parentNode).textContent)),
);
all(".diagram").forEach((f) => {
  const b = document.createElement("button");
  b.className = "zoom";
  b.textContent = "Zoom ↗";
  b.setAttribute("aria-label", "Zoom " + one("figcaption", f).textContent);
  b.onclick = () => {
    const clone = f.cloneNode(true);
    one("button", clone).remove();
    one("#zoom div").replaceChildren(clone);
    one("#zoom").showModal();
  };
  f.append(b);
});
const fmt = (x) => x.toLocaleString("en-US");
function steps(el, count, label, show) {
  if (!el) return;
  let idx = 0;
  const buttons = all("button", el);
  function render() {
    buttons[0].disabled = !idx;
    buttons[1].disabled = idx === count - 1;
    one("output", el).textContent = label + " " + (idx + 1) + " / " + count;
    show(idx, el);
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        idx += Number(b.dataset.move);
        render();
      }),
  );
  render();
}
function stack(list, total) {
  return (
    '<div class="stack" aria-hidden="true">' +
    list
      .map((n) => '<span style="width:' + (100 * n) / total + '%"></span>')
      .join("") +
    "</div>"
  );
}
steps(one(".sim"), 8, "Request", (i, el) => {
  const results = i ? 2500 : 0,
    history = i ? 500 + (i - 1) * 3000 : 0,
    input = 2000 + results + history,
    output = 500;
  const cumulative = (i + 1) * (2500 + i * 1500);
  one(".live", el).innerHTML =
    stack([2000, history, results, output], 32000) +
    "Fixed 2,000 · Previous history " +
    fmt(history) +
    " · New results " +
    fmt(results) +
    "<br>Input " +
    fmt(input) +
    " + output 500 · " +
    ((input + output) / 320).toFixed(1) +
    "% occupied<hr><strong>" +
    fmt(cumulative) +
    "</strong> cumulative tokens";
});
const budget = one(".budget");
if (budget) {
  const slider = one("input", budget);
  slider.oninput = () => {
    const raw = +slider.value,
      prune = raw > 26880 ? 6000 : 0,
      compact = raw - prune > 26880 ? 8000 : 0,
      final = raw - prune - compact;
    one(".live", budget).innerHTML =
      "<strong>" +
      fmt(raw) +
      "</strong> raw tokens" +
      stack(
        [Math.min(26880, final), 26880 - Math.min(26880, final), 4096, 1024],
        32000,
      ) +
      "Input " +
      fmt(Math.min(26880, final)) +
      " of 26,880 · Output reserve 4,096 · Safety 1,024<hr>Pruned " +
      fmt(prune) +
      " · Compacted " +
      fmt(compact) +
      " · Remaining " +
      fmt(final) +
      "<br><b>" +
      (final > 26880
        ? "Stop · cannot fit"
        : compact
          ? "Send after compaction"
          : prune
            ? "Send after pruning"
            : "Send unchanged") +
      "</b>";
  };
  slider.oninput();
}
const cycleText = [
  "I need a fact from a file.",
  "The executor returns the text and source.",
  "Later turns carry that evidence again.",
  "Under pressure an older result can become a reference.",
  "The path survives, but the specific fact may be gone.",
  "The model can ask for the same range again.",
  "That result enters a later request and counts toward input.",
  "The larger transcript can trigger another round of pruning.",
];
steps(one(".cycle"), 8, "Stage", (i, el) => {
  all("li", el).forEach((li, j) => li.classList.toggle("active", i === j));
  one("p", el).textContent = cycleText[i];
});
if (one(".pruning")) {
  const btns = all("[data-prune]");
  btns.forEach(
    (b, i) =>
      (b.onclick = () => {
        btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        const result = i
          ? { omitted: true }
          : { content: '… "dev": "next dev --port 3000", …' };
        result.metadata = {
          source: "apps/web/package.json",
          offset: 0,
          totalChars: 636,
          retrievable: true,
          truncated: false,
        };
        one(".pruning pre").textContent = JSON.stringify(result, null, 2);
      }),
  );
  btns[0].click();
}
