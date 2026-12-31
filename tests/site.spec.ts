import { test, expect } from "@playwright/test";
import pages from "../data/pages.json";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import AxeBuilder from "@axe-core/playwright";
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  page.on("console", (msg) => {
    if (msg.type() === "error")
      errors.push(msg.location().url + " " + msg.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
test("rendered content, local links, images, metadata and legacy redirects", async ({
  request,
}) => {
  const routes = new Map<string, ReturnType<typeof load>>();
  const assets = new Set<string>();
  for (const p of pages) {
    const response = await request.get(p.route);
    expect(response.status()).toBe(200);
    const $ = load(await response.text());
    routes.set(p.route, $);
    expect($("title").text()).toContain(p.title);
    expect($('meta[property="og:image"]').attr("content")).toContain(
      "/social/" + p.order + ".png",
    );
    expect(new URL($("link[rel=canonical]").attr("href")!).pathname).toBe(
      p.route,
    );
    const legacy = await request.get("/" + p.file, { maxRedirects: 0 });
    expect(legacy.status(), p.file).toBe(308);
    expect(legacy.headers().location).toBe(p.route);
    const old = load(readFileSync(p.file, "utf8"));
    old("br").replaceWith(" ");
    const root = p.group ? "article" : "main";
    for (const tag of [
      "p",
      "table",
      "pre code",
      "h1",
      "blockquote",
      "figcaption",
      "h2",
      "img",
      "a",
      "details summary",
      "figure small",
    ]) {
      const extract = (doc: typeof old) =>
        doc(root)
          .find(tag)
          .toArray()
          .map((e) => norm(doc(e).attr("alt") || doc(e).text()));
      const actual = extract($);
      for (const expected of extract(old).filter(Boolean))
        expect(actual, p.route + " " + tag).toContain(expected);
    }
    assets.add("/social/" + p.order + ".png");
    $("img[src]").each((_, el) => {
      assets.add($(el).attr("src")!);
    });
  }
  let count = 0;
  for (const [path, $] of routes) {
    $("a[href]").each((_, el) => {
      const url = new URL($(el).attr("href")!, "http://localhost" + path);
      const target = routes.get(url.pathname);
      expect(target, path + " " + url.pathname).toBeTruthy();
      if (url.hash)
        expect(target!(url.hash).length, url.href).toBeGreaterThan(0);
      count++;
    });
  }
  for (const asset of [
    ...assets,
    "/robots.txt",
    "/sitemap.xml",
    "/search.json",
    "/icon.svg",
    "/assets/diagrams/planet.svg",
    "/assets/diagrams/sky.svg",
    "/book/preview.html",
    "/favicon.ico",
    "/assets/images/social.png",
  ])
    expect((await request.get(asset)).ok(), asset).toBeTruthy();
  expect((await request.get("/missing")).status()).toBe(404);
  console.log(count, "links checked");
});
test("responsive layouts", async ({ page }) => {
  for (const p of pages) {
    await page.goto(p.route);
    await expect(page.locator("main h1")).toBeVisible();
    for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 880 });
      expect
        .soft(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          p.route + width,
        )
        .toBeLessThanOrEqual(0);
    }
  }
});
test("cover, motion, timeline, themes, drawer and search", async ({ page }) => {
  await page.emulateMedia({
    reducedMotion: "no-preference",
    colorScheme: "dark",
  });
  await page.goto("/");
  const dot = page.locator('[data-sat="0"]');
  const initial = await dot.getAttribute("cx");
  await expect.poll(() => dot.getAttribute("cx")).not.toBe(initial);
  await page.getByRole("button", { name: "Pause orbits" }).click();
  await page.locator(".node").first().focus();
  await expect(page.locator(".annotation")).toContainText("Harness");
  await page.keyboard.press("Enter");
  await page.locator(".annotation a").click();
  await expect(page).toHaveURL(/v1\/architecture/);
  await page.goto("/");
  await page.locator(".timeline summary").nth(1).click();
  await expect(page.locator(".timeline p").nth(1)).toBeVisible();
  await page.locator(".theme").click();
  await page.reload();
  await expect(page.locator("#progress")).toHaveAttribute("style", /width/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Control+k");
  await page.locator("#search input").fill("prun");
  await expect(page.locator("#hit-1")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/evaluation#which-experiments-actually-ran/);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.locator(".menu").click();
  await page.locator('#drawer a[href="/benchmarks"]').click();
  await expect(page).toHaveURL(/benchmarks/);
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await expect(page.locator("#search")).not.toBeVisible();
});
test("reader controls", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/v1/architecture");
  await page.locator(".toc a").nth(1).click();
  await expect(page.locator(".toc a").nth(1)).toHaveClass(/active/);
  await expect(page.locator("#progress")).not.toHaveCSS("width", "0px");
  await page.locator(".copy").first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "messages.push",
  );
  await page.locator(".anchor").first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "#what-i-sent-first",
  );
  await page.locator('.execution [aria-label="Next step"]').click();
  await expect(page.locator(".execution .active")).toHaveText("Agent harness");
  await page.locator('.side a[href="/v1/benchmarks"]').click();
  await expect(page).toHaveURL(/v1\/benchmarks/);
  await page.goto("/v2/improvements");
  await page.locator(".zoom").first().click();
  await page.getByLabel("Zoom in").click();
  await expect(page.locator("#zoom")).toContainText("125%");
  await page.keyboard.press("Escape");
  await expect(page.locator("#zoom")).toBeHidden();
});
test("labs and benchmark", async ({ page }) => {
  await page.goto("/context-engineering/context-manager");
  await page.locator(".config input").first().fill("5000");
  await expect(page.locator(".budget .live")).toContainText("leave room");
  await page.locator(".budget button").click();
  await expect(page.locator(".budget .live")).toContainText("26,880");
  await page.getByRole("button", { name: "After", exact: true }).click();
  await expect(page.locator(".selected")).toContainText("omitted");
  for (const [path, expected] of [
    ["token-consumption", "8,000"],
    ["failure-analysis", "executor"],
  ]) {
    await page.goto("/context-engineering/" + path);
    await page.getByLabel("Next step").click();
    await expect(page.locator("article figure").last()).toContainText(expected);
  }
  await page.goto("/benchmarks");
  await page.selectOption("#arm", "A");
  await page.selectOption("#suite", "lookup");
  await page.selectOption("#metric", "requests");
  await expect(page.locator("#results figcaption")).toContainText("6 attempts");
  await page.getByText("Table", { exact: true }).click();
  await expect(page.locator("#results table")).toContainText("Input tokens");
  await page.locator("#results summary").first().click();
  await page.locator("#results details details summary").first().click();
  await expect(page.locator(".trace").first()).toContainText("Request 1");
});
test("screenshots, accessibility and reduced motion", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      for (const [route, slug] of [
        ["/", "home"],
        ["/v1/architecture", "chapter"],
        ["/benchmarks", "benchmarks"],
        ["/context-engineering/context-manager", "budget"],
      ]) {
        await page.goto(route);
        await page.waitForTimeout(300);
        if (slug === "home")
          await expect(page.locator(".plate")).not.toHaveClass(/playing/);
        if (slug === "budget")
          await page
            .locator(".budget")
            .evaluate((e) => e.scrollIntoView({ block: "start" }));
        if (slug === "benchmarks" && width === 390)
          await page
            .locator("#results")
            .evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({
          path:
            "docs/screenshots/" +
            slug +
            "-" +
            width +
            "-" +
            colorScheme +
            ".png",
        });
        const issues = (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations;
        expect
          .soft(
            issues.map((v) => [v.id, v.nodes[0].target.join(" ")]),
            slug + width + colorScheme,
          )
          .toEqual([]);
      }
    }
  }
});
test("mobile chapter contents, orbital tap and diagram controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const node = page.getByRole("button", { name: "Harness" });
  await expect
    .poll(() => node.evaluate((e) => Math.round(e.getBoundingClientRect().x)))
    .toBeLessThan(100);
  await node.click();
  await expect(node).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".annotation a")).toBeVisible();
  await page.locator(".annotation a").click();
  await page.locator(".compact summary").click();
  await page.locator(".compact a").last().click();
  await expect(page).toHaveURL(/#lessons/);
  await page.goto("/v2/improvements");
  await page.locator(".zoom").first().click();
  await page.getByLabel("Toggle fullscreen").click();
  await expect
    .poll(() => page.evaluate(() => !!document.fullscreenElement))
    .toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await page.getByLabel("Close diagram").click();
});

test("all 72 archived execution traces and aggregate table match the legacy explorer", async ({
  page,
}) => {
  const { pathToFileURL } = await import("node:url");
  const { resolve } = await import("node:path");
  await page.goto(pathToFileURL(resolve("benchmarks/index.html")).href);
  const extract = async (selector: string) =>
    (await page.locator(selector).allTextContents()).map(norm);
  const legacy = await extract("#results details details");
  const metrics = await extract("#results table tr");
  const questions = await extract("#results details ul");
  expect(legacy).toHaveLength(72);
  await page.goto("/benchmarks");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(page.locator("#results table tr")).toHaveCount(metrics.length);
  expect(await extract("#results table tr")).toEqual(metrics);
  await page
    .locator("#results details")
    .evaluateAll((list) => list.forEach((el) => el.setAttribute("open", "")));
  await expect(page.locator(".trace")).toHaveCount(72);
  expect(await extract("#results details ul")).toEqual(questions);
  expect(await extract("#results details details")).toEqual(legacy);
});

test("follow the audit, inspect the evidence and check the source", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/v3/audit");
  const lab = page.locator(".journey");
  await lab.getByRole("slider").press("End");
  await expect(lab).toContainText("614,947 input");
  await page.locator(".walk summary").click();
  await page.locator(".walk .copy").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "result.reason",
  );
  await page.goto("/v3/evidence");
  await lab.getByText(/Check r1 again/).click();
  await expect(lab).toContainText("r1 invalid");
  await lab.getByText("Reset").click();
  await expect(lab).toContainText("Awaiting batch");
  await page.goto("/v3/overflow");
  await lab.getByRole("checkbox").check();
  await expect(lab).toContainText("1,741 over");
  await page.goto("/v3/telemetry");
  await lab.locator("select").selectOption("new1");
  await lab.getByRole("slider").press("End");
  await expect(lab).toContainText("thinking 6,092");
});
test("implementation labs, keyboard controls and terminal sample", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ colorScheme: "dark" });
  const lab = page.locator(".journey");
  for (const p of pages.filter((p) => p.order >= 14 && p.group)) {
    await page.goto(p.route);
    await expect(lab).toBeVisible();
    await page.locator(".walk summary").click();
    await page.setViewportSize({ width: 320, height: 780 });
    if (await lab.locator(".steps button").count())
      await lab.locator(".steps button").last().click();
    for (const slider of await lab.getByRole("slider").all())
      await slider.press("ArrowRight");
    await expect(page.locator(".walk code")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      p.route,
    ).toBeLessThanOrEqual(0);
  }
  await page.goto("/v3/terminal");
  await lab.locator("select").selectOption("compact");
  await lab.getByRole("searchbox").fill("expires");
  await expect(lab.locator("mark")).toHaveText("expires");
  await lab.getByText("Line numbers").click();
  await lab.getByText("auth.ts:12").click();
  await expect(lab).toContainText("function valid");
  await lab.getByText("Copy sample Markdown").click();
  await expect(lab.locator("output")).toHaveText("Copied");
  await page.goto("/v3/architecture");
  await lab.getByText(/Engineering/).click();
  await lab.getByText("Evidence store", { exact: true }).click();
  await expect(lab).toContainText("memory/evidence.ts");
});

test("V4 outcomes, task separation, cache and architecture", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/v4/results");
  const lab = page.locator("#lab-results");
  await expect(lab).toContainText("6 attempts");
  await lab
    .getByLabel("Task", { exact: false })
    .first()
    .selectOption("Definition check");
  await expect(lab).toContainText("2 attempts");
  await lab.getByLabel("First request").selectOption("Cold");
  await expect(lab).toContainText("Not recorded");
  await page.goto("/v4/cache");
  await page.getByRole("button", { name: "Send 2" }).click();
  await page.getByLabel("Simulate a changed").check();
  await expect(page.locator(".performance")).toContainText(
    "9198 tokens outside",
  );
  await page.goto("/v4/architecture");
  await page.getByRole("button", { name: "execution", exact: true }).click();
  await page.getByRole("button", { name: /4 · Send 4/ }).click();
  await expect(page.locator(".performance")).toContainText("budget pressure");
  await page.goto("/v3/experiments");
  await page.locator(".pager a").last().click();
  await expect(page).toHaveURL(/v4\/output/);
});

test("V4 charts remain accessible in both themes", async ({ page }) => {
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({
      width: colorScheme === "dark" ? 390 : 1440,
      height: 940,
    });
    await page.goto("/v4/results");
    const lab = page.locator(".performance");
    await lab.scrollIntoViewIfNeeded();
    await lab.getByLabel("Compare").selectOption("Cache hit %");
    await expect(lab).toContainText("80.445");
    await lab.locator("summary").filter({ hasText: "V4 · v1" }).click();
    await expect(lab).toContainText("Session allowance before send 9");
    await lab.locator("summary").filter({ hasText: "V4 · v1" }).click();
    await lab.evaluate((node) => node.scrollIntoView({ block: "start" }));
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: "docs/screenshots/v4-" + colorScheme + ".png",
    });
    const audit = await new AxeBuilder({ page })
      .include(".performance")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(audit.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
  }
});
