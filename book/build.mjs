import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fig, esc, inline } from "./figures.mjs";
import { plate } from "./art.mjs";
const read = (f) => readFileSync(f, "utf8");
const title = "Building a Coding Agent From Scratch";
const parts = [
  "Foundations",
  "V1 · The first harness",
  "V2 · Retrieval and evaluation",
  "Context engineering",
  "V3 · Proposed work",
];
const pad = (n) => String(n).padStart(2, "0");
const journal = read("book/journal.txt")
  .trim()
  .slice(1)
  .split("\n@")
  .map((s, i) => {
    const [meta, ...lines] = s.trim().split("\n"),
      [path, name, desc] = meta.split("|");
    const n = i + 1,
      p = [1, 4, 7, 11, 13].findIndex((x) => x >= n);
    let toc = [];
    const body = lines
      .map((l) => {
        if (l.startsWith("# ")) {
          const text = l.slice(2),
            id = text
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/-$/, "");
          toc.push({ text, id });
          return `<h2 id="${id}">${text}<button class="anchor" data-anchor="${id}" aria-label="Copy section link">#</button></h2>`;
        }
        if (l.startsWith("!")) return fig(l, n);
        if (l.startsWith("> "))
          return "<blockquote>" + inline(l.slice(2)) + "</blockquote>";
        return l ? "<p>" + inline(l) + "</p>" : "";
      })
      .join("\n");
    return {
      url: path + ".html",
      name,
      n,
      p,
      desc,
      body,
      toc,
      min: Math.ceil(body.replace(/<[^>]*>/g, " ").split(/\s+/).length / 195),
    };
  });
const home = {
  url: "index.html",
  name: title,
  desc: "Rudra Prajapati’s engineering journal about building Orbit, from the first tool loop to a 198,074-token failure.",
};
const explorer = {
  url: "benchmarks/index.html",
  name: "Benchmark explorer",
  desc: "Explore my 72 graded attempts across eight questions. Compare retrieval, cost, latency and errors.",
};
const sources = {
  url: "sources/index.html",
  name: "Sources & methods",
  desc: "The commits, evaluation artifacts and session evidence behind this journal.",
};
const timeline = [
  [
    "16–17 Dec",
    "First tool loop",
    "The Gemini experiment grew into an agent that could call tools across turns.",
    "b3e2878",
    1,
  ],
  [
    "21–23 Dec",
    "V1 benchmark",
    "I built the Anthropic loop and froze the project for 24 scored trials.",
    "7565659",
    3,
  ],
  [
    "24–25 Dec",
    "Context layer",
    "I separated the registry, repository index, context budget and agent state.",
    "61cd636",
    5,
  ],
  [
    "27 Dec",
    "Terminal & evaluation",
    "The Rust UI connected to the Bun agent. I compared two configurations on 48 live trials.",
    "e7b3b26",
    7,
  ],
  [
    "28 Dec",
    "Document reading",
    "I added document extraction after the controlled comparison. V3 is still a proposal.",
    "ea7281f",
    12,
  ],
];
function groups(base, current, full = false) {
  return parts
    .map(
      (part, p) =>
        `<details class="group" ${full || p === current.p ? "open" : ""}><summary>${full ? "<em>PART " + pad(p + 1) + "</em>" : ""}${part}</summary>${journal
          .filter((j) => j.p === p)
          .map(
            (j) =>
              `<a href="${base + j.url}" ${j === current ? 'aria-current="page"' : ""}><span>${pad(j.n)}</span>${j.name}${full ? "<small>" + j.min + " min &nbsp; ↗</small>" : ""}</a>`,
          )
          .join("")}</details>`,
    )
    .join("");
}
const logo =
  '<img width="39" height="39" src="assets/diagrams/mark.svg" alt="">Orbit';
function landing() {
  return `<main id="main" class="home shell"><section class="hero"><div><div class="kicker"><i></i> An engineering journal</div><h1>Building a Coding<br>Agent <em>From Scratch</em><span>.</span></h1>
 <p>I gave my coding agent one prompt. It made <strong>11 model requests</strong>, ran <strong>49 tool calls</strong>, and consumed <strong>198,074 tokens</strong>. It still couldn’t finish counting the files in my repository.</p>
 <p>How did that happen with a 32,000-token budget?</p>
 <div class="actions"><a class="action" href="${journal[0].url}">Start reading <span>→</span></a><a href="#chapters">View chapters ↓</a></div></div>
 <figure class="plate">${plate()}<figcaption>FIG. 01 &nbsp; / &nbsp; THE ORBIT HARNESS</figcaption></figure></section>
 <div class="byline"><span>By <b>Rudra Prajapati</b></span><span>December 2026</span><span>13 chapters</span><span>${journal.reduce((a, b) => a + b.min, 0)} min read</span></div>
 <div class="contents" id="chapters"><section><h2>Chapters</h2><p>I built Orbit to understand what happens between model calls. I’ll walk through the code, the tests that changed my design, and the evidence I lost along the way.</p>${groups("", home, true)}</section>
 <aside><h2>Version timeline</h2><div class="timeline">${timeline.map(([date, name, text, hash, num], i) => `<details name="milestone" ${i === 0 ? "open" : ""}><summary><span>${date}</span>${name}</summary><p>${text}</p><a href="${journal[num - 1].url}">${hash} ↗</a></details>`).join("")}</div><div class="finding"><div class="kicker">From the benchmark</div><strong>16 → 22 <small>/ 24</small></strong>Correct answers, V1 to V2 Full. Total tokens rose 62.7%.<a href="benchmarks/index.html">Explore the results →</a></div></aside></div></main>`;
}
function chapter(j) {
  const jump = (x, label) =>
    `<a href="../${x.url}"><small>${label}</small>${x.name}</a>`;
  return `<main id="main" class="layout"><nav class="side" aria-label="Chapters"><a href="../index.html#chapters" class="kicker">All chapters</a>${groups("../", j)}</nav>
 <article><div class="kicker">Chapter ${pad(j.n)} &nbsp; / &nbsp; ${parts[j.p]}</div><h1>${j.name}</h1><div class="meta">Rudra Prajapati &nbsp; · &nbsp; ${j.min} min read &nbsp; · &nbsp; ${j.p === 4 ? "Proposal" : "December 2026"}</div><p class="lead">${j.desc}</p>${j.body}
 <a class="ref" href="../sources/index.html#part-${j.p + 1}">View sources for this part ↗</a><nav class="pager">${jump(journal[j.n - 2] || home, "← Previous")}${jump(journal[j.n] || explorer, "Next →")}</nav></article>
 <nav class="toc" aria-label="On this page"><div class="kicker">On this page</div>${j.toc.map((t) => `<a href="#${t.id}">${t.text}</a>`).join("")}<button data-top>↑ Back to top</button></nav></main>`;
}
function lab() {
  return `<main id="main" class="lab shell"><div class="kicker"><i></i> Experiment 01 &nbsp; / &nbsp; December 2026</div><h1>Benchmark explorer</h1><p class="lead">I asked eight questions three times per configuration. Compare all 72 attempts or isolate a single task and follow its tool calls.</p>
 <div class="filters"><label>Version<select id="arm"><option value="">All configurations</option><option value="A">V1 · Historical</option><option value="B">V2 · Retrieval</option><option value="C">V2 · Full</option></select></label><label>Benchmark<select id="suite"><option value="">All original tasks</option><option value="lookup">Direct lookup</option><option value="trace">Source trace</option><option value="broad">Architecture</option><option value="absent">False premise</option><option value="cutoff">Long file</option></select></label><label>Measure<select id="metric"><option value="accuracy">Strict accuracy</option><option value="tokens">Total tokens</option><option value="input">Input tokens</option><option value="output">Output tokens</option><option value="seconds">Time in seconds</option><option value="calls">Tool calls</option><option value="inr">Cost in INR</option></select></label><button id="reset">Reset</button></div>
 <div id="results" aria-live="polite"></div>
 <h2>How I scored the answers</h2><p>I used the original required facts and graded visible answers. A partial answer is a strict miss. A truncated response can pass if it already gives the required facts. All charges include unsuccessful attempts. No infrastructure failures occurred in the scored cohort.</p>
 <p>The December 23 V1 archive and December 27 live trials used the same model identifier, target, limits and questions. The earlier provider conditions may differ. The simulated budget calibration and six planned held-out tasks are excluded. <a href="../v1/benchmarks.html">V1 design</a> · <a href="../v2/evaluation.html">Full comparison</a> · <a href="../sources/index.html">Sources and limitations</a></p></main>`;
}
function evidence() {
  return (
    '<main id="main" class="sources"><div class="kicker">Evidence index</div><h1>Sources &amp; methods</h1>' +
    read("sources.md")
      .split("\n")
      .slice(1)
      .map((l) =>
        l.startsWith("## ")
          ? '<h2 id="part-' + l.slice(3, 4) + '">' + l.slice(3) + "</h2>"
          : l
            ? "<p>" + inline(l) + "</p>"
            : "",
      )
      .join("") +
    '<a class="action" href="../benchmarks/index.html">Explore benchmarks →</a></main>'
  );
}
const site = process.argv[2]?.replace(/\/$/, "");
for (const j of [home, ...journal, explorer, sources]) {
  const base = j === home ? "" : "../";
  const meta = j.name + " — Orbit" + (j === home ? " by Rudra Prajapati" : "");
  const nav = [
    [home, "Journal"],
    [explorer, "Benchmarks"],
    [sources, "Sources"],
  ]
    .map(
      ([x, t]) =>
        `<a ${x === j || (x === home && j.n) ? 'aria-current="page"' : ""} href="${base + x.url}">${t}</a>`,
    )
    .join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${meta}</title><meta name="description" content="${esc(j.desc)}"><meta name="author" content="Rudra Prajapati">
 <meta property="og:type" content="article"><meta property="og:title" content="${meta}"><meta property="og:description" content="${esc(j.desc)}"><meta property="og:image" content="${site ? site + "/" : base}assets/images/social.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${meta}"><meta name="twitter:description" content="${esc(j.desc)}"><meta name="twitter:image" content="${site ? site + "/" : base}assets/images/social.png">${site ? '<meta property="og:url" content="' + site + "/" + j.url + '"><link rel="canonical" href="' + site + "/" + j.url + '">' : ""}
 <link rel="icon" href="${base}assets/diagrams/mark.svg"><link rel="stylesheet" href="${base}assets/css/main.css"><script>try{document.documentElement.dataset.theme=localStorage.orbitTheme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}</script>
 <script defer src="${base}assets/js/main.js"></script>${j === explorer ? '<script defer src="../assets/data/results.js"></script><script defer src="../assets/js/explorer.js"></script>' : ""}</head>
 <body><a href="#main" class="skip">Skip to content</a><header><div class="shell"><a class="brand" href="${base}index.html">${logo.replace("assets/", base + "assets/")}</a><nav aria-label="Site">${nav}</nav><button class="theme" aria-label="Toggle dark mode"></button><button class="menu" aria-label="Open navigation">☰</button></div><div id="progress"></div></header>
 <dialog id="drawer"><button data-close>Close ×</button><nav>${nav}${groups(base, j)}</nav></dialog>
 ${j === home ? landing() : j === explorer ? lab() : j === sources ? evidence() : chapter(j)}
 <footer class="shell"><a href="${base}index.html">Orbit · Rudra Prajapati</a><button data-top>Back to top ↑</button></footer><dialog id="zoom"><button data-close>Close ×</button><div></div></dialog><output id="feedback" role="status"></output></body></html>`;
  mkdirSync(dirname(j.url), { recursive: true });
  writeFileSync(j.url, html);
}
writeFileSync(
  "book/preview.html",
  `<!doctype html><meta charset="utf-8"><link rel="icon" href="../assets/diagrams/mark.svg"><link rel="stylesheet" href="../assets/css/main.css"><div style="width:1200px;height:630px;padding:58px 64px;position:relative;overflow:hidden"><div class="brand">${logo.replace("assets/", "../assets/")}</div><div class="kicker" style="margin-top:86px">An engineering journal</div><h1 style="font-size:76px">Building a Coding<br>Agent <em>From Scratch</em><span>.</span></h1><p style="margin-top:74px">Rudra Prajapati &nbsp; / &nbsp; December 2026</p><div style="width:540px;position:absolute;right:12px;top:78px">${plate()}</div></div>`,
);
