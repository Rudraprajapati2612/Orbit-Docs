import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
const url = "http://127.0.0.1:3192";
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3192",
  ],
  { stdio: "inherit" },
);
let chrome;
try {
  for (let i = 0; i < 50; i++) {
    if (
      await fetch(url)
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  chrome = await launch({
    chromeFlags: ["--headless", "--disable-gpu"],
    chromePath: process.env.CHROMIUM,
  });
  const { lhr } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
  });
  const scores = Object.fromEntries(
    Object.entries(lhr.categories).map(([k, v]) => [
      k,
      Math.round(v.score * 100),
    ]),
  );
  const metrics = Object.fromEntries(
    [
      "first-contentful-paint",
      "largest-contentful-paint",
      "total-blocking-time",
      "cumulative-layout-shift",
      "speed-index",
    ].map((k) => [k, lhr.audits[k].displayValue]),
  );
  const issues = Object.values(lhr.audits)
    .filter((a) => a.score != null && a.score < 0.9)
    .map((a) => [a.title, a.displayValue]);
  const report = {
    version: lhr.lighthouseVersion,
    agent: lhr.userAgent,
    formFactor: lhr.configSettings.formFactor,
    throttling: lhr.configSettings.throttlingMethod,
    scores,
    metrics,
    issues,
  };
  writeFileSync("docs/lighthouse.json", JSON.stringify(report, null, 2) + "\n");
  console.log(report);
} finally {
  server.kill();
  await chrome?.kill();
}
