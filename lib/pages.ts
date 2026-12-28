import entries from "@/data/pages.json";
export type Page = (typeof entries)[number];
export const pages: Page[] = entries;
export const groups = [...new Set(pages.map((p) => p.group).filter(Boolean))];
export const author = "Rudra Prajapati";
export const origin =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000");
