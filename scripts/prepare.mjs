import { readFileSync, writeFileSync } from "node:fs";
import { load } from "cheerio";
import { codeToHtml } from "shiki";
const read = (f) => readFileSync(f, "utf8");
const save = (file, data) => writeFileSync(file, JSON.stringify(data));
const bench = JSON.parse(
  read("assets/data/results.js")
    .split("window.orbitResults=")[1]
    .trim()
    .slice(0, -1),
);
save("data/results.json", bench);
const home = load(read("index.html"));
const clean = (url) =>
  new URL(url, "https://orbit.local/").pathname.replace(
    /(\/index)?\.html$/,
    "",
  ) || "/";
const chapters = home(".contents .group a")
  .map((_, a) => home(a).attr("href"))
  .get();
const files = [
  "index.html",
  ...chapters,
  "benchmarks/index.html",
  "sources/index.html",
];
const pages = [],
  content = {},
  search = [];
const normalize = (x) => x.replace(/\s+/g, " ").trim();
for (const [order, file] of files.entries()) {
  const $ = load(read(file)),
    route = clean(file),
    chapter = !!$("article").length;
  const root = chapter ? $("article") : $("main");
  const title = $("title").text().split(" — Orbit")[0] || $("h1").text();
  const group = $(".side details[open] summary").text();
  const desc = $("[name=description]").attr("content");
  root
    .find("a[href]")
    .each((_, a) =>
      $(a).attr(
        "href",
        clean($(a).attr("href")) + ($(a).attr("href").match(/#.*/)?.[0] || ""),
      ),
    );
  root.find("img").each((_, a) => $(a).attr("src", clean($(a).attr("src"))));
  const headings = [];
  root.find("h2").each((_, h) => {
    const id = $(h).attr("id") || "lessons";
    if (chapter || route === "/sources") {
      $(h).attr("id", id);
      headings.push({
        id,
        text: $(h).clone().children("button").remove().end().text(),
      });
    }
  });
  const page = {
    route,
    title,
    desc,
    order,
    file,
    group,
    headings,
    status:
      $("article").attr("data-status") ||
      (group.includes("V3") ? "Proposed" : group ? "Documented" : "Reference"),
    previous: order ? clean(files[order - 1]) : null,
    next: files[order + 1] ? clean(files[order + 1]) : null,
    assets: root
      .find("img")
      .map((_, img) => $(img).attr("src"))
      .get(),
    figures: root
      .find("figure")
      .map((_, f) => $(f).attr("class") || "bars")
      .get(),
  };
  pages.push(page);
  if (!order) {
    const plate = $(".plate svg");
    plate.attr("role", "group");
    // A mask retains the exact star positions and opacities in either theme.
    const sky = plate.children("g").first();
    writeFileSync(
      "public/assets/diagrams/sky.svg",
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 450">' +
        $.html(sky) +
        "</svg>",
    );
    sky.remove();

    // The immutable engraving can be cached independently of the moving nodes.
    const globe = plate.find("g[clip-path]");
    writeFileSync(
      "public/assets/diagrams/planet.svg",
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-107 -107 214 214"><defs>' +
        $.html(plate.find("#globe")) +
        '</defs><g clip-path="url(#globe)">' +
        globe.html() +
        "</g></svg>",
    );
    globe.html(
      '<image href="/assets/diagrams/planet.svg" x="-107" y="-107" width="214" height="214"/>',
    );

    plate
      .find('g[transform="translate(280 225)"] > g')
      .filter(
        (_, g) =>
          $(g).find("circle[cx]").length >= 2 &&
          $(g).attr("transform")?.startsWith("rotate"),
      )
      .each((i, g) => {
        $(g)
          .find("circle")
          .each((j, c) =>
            $(c).attr(
              "data-sat",
              i === 1 ? (j === 2 ? 3 : 2) : i === 2 ? 4 + j : j,
            ),
          );
      });
    plate.find("ellipse").each((i, e) => $(e).attr("data-ring", i));
    writeFileSync("data/plate.svg", $.html(plate));
    $(".plate").remove();
  }
  let section = { url: route, title, heading: "", body: "" };
  search.push(section);
  const blocks = [];
  for (const el of root.children()) {
    const node = $(el);
    if (node.hasClass("hero")) {
      const headline = node.find("h1");
      headline.html(
        "<b>" + headline.html().replace("<br>", "</b> <b>") + "</b>",
      );
    }
    if (node.hasClass("contents")) {
      node.find(".timeline details").each((i, item) => {
        const related = [
          [1],
          [3, 4],
          [5, 6, 10],
          [7, 8, 11],
          [12, 13],
          [14, 15],
          [16],
          [21, 19],
          [17, 25, 28],
          [29, 30, 31],
          [32, 41, 42, 43],
        ][i];
        const first = load(read(files[related[0]]));
        $(item).append(
          $('<small class="lesson"></small>').text(
            first(".end p").first().text(),
          ),
        );
        for (const n of related) {
          const target = load(read(files[n]));
          $(item).append(
            $('<a class="related"></a>')
              .attr("href", clean(files[n]))
              .text(
                (n >= 12 && n <= 13 ? "Proposal · " : "") +
                  target("h1").text() +
                  " ↗",
              ),
          );
        }
      });
    }
    if (el.name === "h2" && node.attr("id")) {
      section = {
        url: route + "#" + node.attr("id"),
        title,
        heading: node.text().replace(/#$/, ""),
        body: "",
      };
      search.push(section);
    }
    const searchable = node.clone();
    searchable.find("button").remove();
    searchable
      .find("th,td,p,summary,a,h1,h2,div,li,figcaption")
      .each((_, e) => $(e).after(" "));
    section.body += normalize(searchable.text()) + " ";
    if (node.hasClass("snippet")) {
      const pre = await codeToHtml(node.find("code").text(), {
        lang: node.text().includes("script values") ? "bash" : "ts",
        themes: { light: "github-light", dark: "github-dark" },
      });
      node.find("pre").replaceWith(pre);
    }
    blocks.push({
      href: node.attr("href") || "",
      tag: el.name,
      cls: node.attr("class") || "",
      id: node.attr("id") || "",
      html: node.hasClass("hero") ? node.children("div").html() : node.html(),
      caption: node.find("figcaption").text(),
      note: node.children("small").text(),
      labels: node
        .find("li")
        .map((_, x) => $(x).text())
        .get(),
    });
  }
  content[route] = blocks;
}
for (const task of bench.tasks)
  search.push({
    url: "/benchmarks#" + task.id,
    title: "Benchmark explorer",
    heading: task.id,
    body: task.task + " " + task.expected.join(" "),
  });
save("public/search.json", search);
save("data/pages.json", pages);
save("data/content.json", content);
