"use client";
import { useEffect, useRef, useState, memo } from "react";
import { useMotionValueEvent, useSpring, useReducedMotion } from "motion/react";
import { Pause, Play, X } from "lucide-react";
import Link from "next/link";
import { pages } from "@/lib/pages";

const concepts = [
  ["Harness", 2, 0, 128],
  ["Model", 1, 0, 128],
  ["Evaluation", 7, 1, -176],
  ["Context", 10, 1, -176],
  ["Tools", 6, 3, 155],
  ["Memory · Proposed", 12, 3, 155],
] as const;
const Artwork = memo(function Artwork({ svg }: { svg: string }) {
  return <div dangerouslySetInnerHTML={{ __html: svg }} />;
});
export function Orbit({ svg }: { svg: string }) {
  const plate = useRef<HTMLElement>(null);
  const [selected, pin] = useState<number | null>(null),
    [hover, point] = useState<number | null>(null),
    [paused, pause] = useState(false);
  const active = hover ?? selected;
  const reduced = useReducedMotion();
  const x = useSpring(0, { stiffness: 90, damping: 22 }),
    y = useSpring(0, { stiffness: 90, damping: 22 });
  const drawing = useRef<HTMLDivElement>(null);
  useMotionValueEvent(x, "change", (value) =>
    drawing.current?.style.setProperty("--x", value + "px"),
  );
  useMotionValueEvent(y, "change", (value) =>
    drawing.current?.style.setProperty("--y", value + "px"),
  );
  useEffect(() => {
    const root = plate.current!;
    const rings = root.querySelectorAll<SVGEllipseElement>("ellipse");
    const bodies = concepts.map(([, , ring, period], i) => {
      const dots = Array.from(
        root.querySelectorAll<SVGCircleElement>('[data-sat="' + i + '"]'),
      );
      const button = root.querySelectorAll<HTMLElement>(".node")[i];
      const rx = rings[ring].rx.baseVal.value,
        ry = rings[ring].ry.baseVal.value;
      const angle =
        (rings[ring].transform.baseVal.getItem(0).angle * Math.PI) / 180;
      const start = Math.atan2(
        dots[0].cy.baseVal.value / ry,
        dots[0].cx.baseVal.value / rx,
      );
      return (time: number) => {
        const phase = start + (time * Math.PI * 2) / period;
        const u = rx * Math.cos(phase),
          v = ry * Math.sin(phase);
        for (const dot of dots) {
          dot.setAttribute("cx", String(u));
          dot.setAttribute("cy", String(v));
        }
        const dx = (u * Math.cos(angle) - v * Math.sin(angle)) / 5.6;
        const dy = (u * Math.sin(angle) + v * Math.cos(angle)) / 5.6;
        button.style.transform = "translate3d(" + dx + "cqw," + dy + "cqw,0)";
      };
    });
    let visible = false,
      frame = 0,
      last = 0,
      elapsed = 0;
    function tick(now: number) {
      if (last) elapsed += Math.min(now - last, 50) / 1000;
      last = now;
      bodies.forEach((draw) => draw(elapsed));
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      const playing =
        visible &&
        !document.hidden &&
        !root.matches("[data-still]") &&
        !reduced;
      root.classList.toggle("playing", playing);
      if (playing) frame = requestAnimationFrame(tick);
    }
    bodies.forEach((draw) => draw(0));
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root);
    const changes = new MutationObserver(sync);
    changes.observe(root, {
      attributes: true,
      attributeFilter: ["data-still"],
    });
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      changes.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);
  const info = active === null ? null : concepts[active];
  return (
    <figure
      className="plate"
      ref={plate}
      data-still={paused || active !== null ? "" : undefined}
      data-orbit={info?.[2]}
      data-pinned={selected !== null ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          pin(null);
          point(null);
        }
      }}
      onMouseLeave={() => {
        point(null);
        x.set(0);
        y.set(0);
      }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        x.set(10 * ((e.clientX - rect.left) / rect.width - 0.5));
        y.set(10 * ((e.clientY - rect.top) / rect.height - 0.5));
      }}
    >
      <div className="drawing" ref={drawing}>
        <Artwork svg={svg} />
        {concepts.map(([name], i) => (
          <button
            key={name}
            className="node"
            aria-label={name}
            aria-pressed={selected === i}
            onMouseEnter={() => {
              if (selected === null) point(i);
            }}
            onMouseLeave={() => point(null)}
            onFocus={() => point(i)}
            onBlur={() => point(null)}
            onClick={() => {
              pin(selected === i ? null : i);
              point(null);
            }}
          />
        ))}
      </div>
      <figcaption>
        FIG. 01 &nbsp; / &nbsp; THE ORBIT HARNESS{" "}
        <button
          aria-label={paused ? "Resume orbits" : "Pause orbits"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </figcaption>
      {info && (
        <aside className="annotation" aria-live="polite">
          <button
            aria-label="Dismiss annotation"
            onClick={() => {
              pin(null);
              point(null);
            }}
          >
            <X size={16} />
          </button>
          <div className="kicker">{info[0]}</div>
          <p>{pages[info[1]].desc}</p>
          <Link href={pages[info[1]].route}>Chapter {info[1]} ↗</Link>
        </aside>
      )}
    </figure>
  );
}
