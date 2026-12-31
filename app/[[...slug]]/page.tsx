import { createElement } from "react";
import { readFileSync } from "node:fs";
import { notFound } from "next/navigation";
import Link from "next/link";
import content from "@/data/content.json";
import { pages, author, origin } from "@/lib/pages";
import { Chapters } from "@/components/Shell";
import { Reader, Toc } from "@/components/Reader";
import { Orbit } from "@/components/Orbit";
import { Lab } from "@/components/Labs";
import { Journey } from "@/components/Journey";
import { Explorer, PerformanceLab } from "@/components/Deferred";
type Props = { params: Promise<{ slug?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return pages.map((p) => ({ slug: p.route.split("/").filter(Boolean) }));
}
async function getPage({ params }: Props) {
  const path = "/" + ((await params).slug || []).join("/");
  return pages.find((p) => p.route === path) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await getPage(props);
  const title = p.title + " — Orbit" + (p.order ? "" : " by " + author),
    description = p.desc,
    images = ["/social/" + p.order + ".png"];
  return {
    title,
    description,
    alternates: { canonical: p.route },
    openGraph: { title, description, type: "article", url: p.route, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Journal(props: Props) {
  const p = await getPage(props);
  const blocks = content[p.route as keyof typeof content];
  const body = blocks.map(
    ({ tag, cls, href, id, html, caption, note, labels }, i) => {
      if (cls === "hero")
        return (
          <section className="hero" key={i}>
            <link rel="preload" as="image" href="/assets/diagrams/planet.svg" />
            <div dangerouslySetInnerHTML={{ __html: html }} />
            <Orbit svg={readFileSync("data/plate.svg", "utf8")} />
          </section>
        );
      if (cls === "performance") return <PerformanceLab key={id} id={id} />;
      if (cls === "journey") return <Journey key={id} id={id} />;
      if (cls === "filters") return <Explorer key={i} />;
      if (id === "results") return null;
      if (["sim", "budget", "pruning", "cycle"].includes(cls))
        return <Lab key={i} {...{ cls, caption, note, labels }} />;
      if (cls.includes("diagram"))
        return (
          <div key={i} className="contentsBlock">
            <figure
              className={cls}
              dangerouslySetInnerHTML={{
                __html:
                  html +
                  '<button class="zoom" aria-label="Zoom ' +
                  caption +
                  '">Zoom ↗</button>',
              }}
            />
            {caption === "The implemented V1 loop" && (
              <Lab
                cls="execution"
                caption="Step through a tool round trip"
                note="Illustrative sequence with one tool call."
                labels={[]}
              />
            )}
          </div>
        );
      return createElement(tag, {
        key: i,
        className: cls || undefined,
        id:
          id ||
          (p.route === "/benchmarks" && tag === "h2" ? "methods" : undefined),
        href: href || undefined,
        tabIndex: cls === "scroll" ? 0 : undefined,
        dangerouslySetInnerHTML: { __html: html },
      });
    },
  );
  if (!p.group)
    return (
      <main
        id="main"
        className={
          p.order === 0
            ? "home shell"
            : p.route === "/sources"
              ? "sources"
              : "lab shell"
        }
      >
        {body}
      </main>
    );
  return (
    <main id="main" className="layout">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: p.desc,
            url: origin + p.route,
            author: { "@type": "Person", name: author },
            image: origin + "/social/" + p.order + ".png",
          }),
        }}
      />
      <nav className="side" aria-label="Chapters">
        <Link className="kicker" href="/#chapters">
          All chapters
        </Link>
        <Chapters />
      </nav>
      <Toc headings={p.headings} />
      <article>{body}</article>
      <Reader />
    </main>
  );
}
