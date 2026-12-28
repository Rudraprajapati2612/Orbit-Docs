"use client";
import { useRef, useState, useEffect } from "react";
import { Minus, Plus, X, Maximize } from "lucide-react";
import type { Page } from "@/lib/pages";
export function Toc({ headings }: { headings: Page["headings"] }) {
  const links = headings.map((h) => (
    <a href={"#" + h.id} key={h.id}>
      {h.text}
    </a>
  ));
  return (
    <>
      <details className="compact">
        <summary>On this page</summary>
        {links}
      </details>
      <nav className="toc" aria-label="On this page">
        <div className="kicker">On this page</div>
        {links}
        <button onClick={() => window.scrollTo(0, 0)}>↑ Back to top</button>
      </nav>
    </>
  );
}
export function Reader() {
  const dialog = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [scale, zoom] = useState(1),
    [message, notify] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    async function click(e: MouseEvent) {
      const btn = (e.target as Element).closest("button");
      if (!btn) return;
      if (btn.matches(".zoom")) {
        const clone = btn.closest("figure")!.cloneNode(true) as HTMLElement;
        clone.querySelector("button")?.remove();
        stage.current!.replaceChildren(clone);
        zoom(1);
        dialog.current?.showModal();
      }
      if (btn.matches("[data-code],[data-anchor]")) {
        const text = btn.dataset.anchor
          ? location.href.split("#")[0] + "#" + btn.dataset.anchor
          : btn.parentElement!.querySelector("code")!.textContent!;
        try {
          await navigator.clipboard.writeText(text);
          notify("Copied");
          clearTimeout(timer);
          timer = setTimeout(() => notify(""), 1700);
        } catch {
          prompt("Copy this text", text);
        }
      }
    }
    document.addEventListener("click", click);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", click);
    };
  }, []);
  return (
    <>
      <output id="feedback" role="status">
        {message}
      </output>
      <dialog
        ref={dialog}
        id="zoom"
        aria-label="Diagram viewer"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="flex items-center justify-end gap-3">
          <button
            aria-label="Zoom out"
            disabled={scale <= 0.5}
            onClick={() => zoom(scale - 0.25)}
          >
            <Minus />
          </button>
          <button onClick={() => zoom(1)}>{scale * 100}%</button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 4}
            onClick={() => zoom(scale + 0.25)}
          >
            <Plus />
          </button>
          <button
            aria-label="Toggle fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : stage.current?.parentElement?.requestFullscreen?.()
            }
          >
            <Maximize />
          </button>
          <button
            aria-label="Close diagram"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div
          className="viewport"
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" && e.buttons)
              e.currentTarget.scrollBy(-e.movementX, -e.movementY);
          }}
        >
          <div ref={stage} style={{ zoom: scale }} />
        </div>
      </dialog>
    </>
  );
}
