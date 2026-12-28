import { origin, pages } from "@/lib/pages";
export default function sitemap() {
  return pages.map((p) => ({ url: origin + p.route }));
}
