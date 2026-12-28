import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const pages = JSON.parse(readFileSync("data/pages.json"));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(resolve("book/preview.html")).href);
await page.evaluate(() => {
  document.documentElement.dataset.theme = "dark";
  const h = document.querySelector("h1");
  h.style.cssText = "font-size:65px;width:600px;margin-top:26px";
  document.querySelector("p").style.cssText = "position:absolute;bottom:50px";
});
for (const p of pages) {
  await page.evaluate((p) => {
    if (p.order) document.querySelector("h1").textContent = p.title;
    document.querySelector(".kicker").textContent =
      p.group || "An engineering journal";
  }, p);
  await page.screenshot({ path: "public/social/" + p.order + ".png" });
}
await browser.close();
