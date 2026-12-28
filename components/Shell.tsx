"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { Menu, Moon, Sun, Search, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { pages, groups } from "@/lib/pages";

function SiteLinks() {
  const path = usePathname();
  return [
    ["/", "Journal"],
    ["/benchmarks", "Benchmarks"],
    ["/sources", "Sources"],
  ].map(([href, text]) => (
    <Link
      key={href}
      prefetch={false}
      href={href}
      aria-current={
        path === href ||
        (href === "/" && pages.find((p) => p.route === path)?.group)
          ? "page"
          : undefined
      }
    >
      {text}
    </Link>
  ));
}
export function Chapters() {
  const path = usePathname();
  return groups.map((g) => {
    const list = pages.filter((p) => p.group === g);
    return (
      <details
        className="group"
        key={g}
        open={list.some((p) => p.route === path)}
        onToggle={(e) => {
          try {
            sessionStorage.setItem(g, String(e.currentTarget.open));
          } catch {}
        }}
        ref={(el) => {
          try {
            if (el && sessionStorage.getItem(g) === "true") el.open = true;
          } catch {}
        }}
      >
        <summary>{g}</summary>
        {list.map((p) => (
          <Link
            key={p.route}
            prefetch={false}
            href={p.route}
            aria-current={path === p.route ? "page" : undefined}
          >
            <span>{String(p.order).padStart(2, "0")}</span>
            {p.title}
          </Link>
        ))}
      </details>
    );
  });
}
type Entry = { url: string; title: string; heading: string; body: string };
function Header() {
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter(),
    path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null),
    search = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState<Entry[]>([]),
    [error, fail] = useState(false),
    [query, setQuery] = useState(""),
    [active, select] = useState(0);
  function openSearch() {
    drawer.current?.close();
    search.current?.showModal();
    field.current?.focus();
    if (!index.length) {
      fail(false);
      fetch("/search.json")
        .then((r) => r.json())
        .then(setIndex)
        .catch(() => fail(true));
    }
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  useEffect(() => {
    const progress = document.getElementById("progress")!;
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(".toc a"),
    );
    function update() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      progress.style.width =
        (distance > 0 ? Math.min(100, (scrollY * 100) / distance) : 0) + "%";
      const current =
        links
          .filter(
            (a) =>
              (document.getElementById(a.hash.slice(1))?.getBoundingClientRect()
                .top ?? Infinity) < 155,
          )
          .at(-1) || links[0];
      for (const a of links) a.classList.toggle("active", a === current);
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    const timeline = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("seen");
      }),
    );
    document
      .querySelectorAll(".timeline details")
      .forEach((x) => timeline.observe(x));
    return () => {
      observer.disconnect();
      timeline.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [path]);
  const q = query.toLowerCase().trim();
  const hits = index
    .filter((e) =>
      q
        ? [e.heading, e.title, e.body].some((x) => x.toLowerCase().includes(q))
        : !e.heading,
    )
    .slice(0, 30);
  useEffect(() => {
    document
      .getElementById("hit-" + active)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, query]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="shell">
          <Link className="brand" href="/">
            <Image
              src="/assets/diagrams/mark.svg"
              width={39}
              height={39}
              alt=""
            />
            Orbit
          </Link>
          <nav aria-label="Site">
            <SiteLinks />
          </nav>
          <button
            className="searchButton"
            aria-label="Search journal"
            onClick={openSearch}
          >
            <Search size={18} />
            <span>Search</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            className="theme"
            aria-label="Toggle dark mode"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Sun size={20} />
            <Moon size={20} />
          </button>
          <button
            className="menu"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
        </div>
        <div id="progress" />
      </header>
      <dialog
        id="drawer"
        ref={drawer}
        aria-label="Navigation"
        onClick={(e) => {
          if (
            (e.target as Element).closest("a,button") ||
            e.target === drawer.current
          )
            drawer.current?.close();
        }}
      >
        <button data-close="">Close ×</button>
        <nav>
          <SiteLinks />
          <Chapters />
        </nav>
      </dialog>
      <dialog
        id="search"
        ref={search}
        aria-label="Search the journal"
        onClick={(e) => {
          if (e.target === search.current) search.current?.close();
        }}
      >
        <div className="flex items-center gap-3">
          <Search size={20} />
          <input
            type="search"
            aria-label="Search chapters and benchmarks"
            ref={field}
            placeholder="Search the journal…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              select(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                search.current?.close();
                return;
              }
              if (!hits.length) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                select(
                  (active + (e.key === "ArrowUp" ? -1 : 1) + hits.length) %
                    hits.length,
                );
              }
              if (e.key === "Enter") {
                e.preventDefault();
                search.current?.close();
                router.push(hits[active].url);
              }
            }}
          />
          <button
            aria-label="Close search"
            onClick={() => search.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="hits">
          {error ? (
            <button onClick={openSearch}>Search unavailable. Retry</button>
          ) : !index.length ? (
            "Loading chapters…"
          ) : !hits.length ? (
            "No matches. Try a chapter title or a shorter phrase."
          ) : (
            hits.map((e, i) => {
              const start = Math.max(0, e.body.toLowerCase().indexOf(q) - 45);
              return (
                <Link
                  key={e.url}
                  id={"hit-" + i}
                  href={e.url}
                  prefetch={false}
                  onClick={() => search.current?.close()}
                  aria-current={active === i}
                >
                  <strong>{e.title}</strong> {e.heading && " / " + e.heading}
                  <small>
                    {start ? "…" : ""}
                    {e.body.slice(start, start + 130)}…
                  </small>
                </Link>
              );
            })
          )}
        </div>
        <div className="sr-only" aria-live="polite">
          {hits[active]?.title} {hits[active]?.heading}
        </div>
      </dialog>
    </>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="data-theme"
      storageKey="orbitTheme"
      defaultTheme="system"
      disableTransitionOnChange
    >
      <Header />
      {children}
      <footer className="shell">
        <Link href="/">Orbit · Rudra Prajapati</Link>
        <button onClick={() => window.scrollTo(0, 0)}>Back to top ↑</button>
      </footer>
    </ThemeProvider>
  );
}
