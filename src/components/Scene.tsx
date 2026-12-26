"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

function Layer({ name, depth, sizes = "(max-aspect-ratio: 16/9) 178vh, 100vw" }: { name: string; depth: number; sizes?: string }) {
  return (["day", "night"] as const).map((t) => (
    <img key={t} className={`layer only-${t}`} style={{ "--d": depth } as CSSProperties} alt="" loading="lazy" decoding="async"
      src={`/scene/${name}-${t}.webp`} srcSet={`/scene/${name}-${t}-s.webp 1000w, /scene/${name}-${t}.webp 1500w`} sizes={sizes} />
  ));
}

/** `icon` and `tabo` are ClipoMac's and TaboMac's icons standing in the sand. */
export type Ground = "clip" | "icon" | "tabo" | "bare";

/**
 * The desert behind every app. It is a sky layer and a ground layer that move apart as the pointer moves,
 * by day in the light theme and by night in the dark one. `tint` washes it in an app's own color.
 * `land` puts other pictures in place of the two layers.
 */
export function Scene({ ground = "bare", tint, className = "", sizes, land, children }: { ground?: Ground; tint?: string; className?: string; sizes?: string; land?: ReactNode; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    };
    let queued = false;
    const scroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) el.style.setProperty("--sy", (-r.top / innerHeight).toFixed(3));
      });
    };
    scroll();
    el.addEventListener("pointermove", move);
    addEventListener("scroll", scroll, { passive: true });
    return () => { el.removeEventListener("pointermove", move); removeEventListener("scroll", scroll); };
  }, []);
  return (
    <div ref={ref} className={`scene ${className}`}>
      <div className="land" aria-hidden="true">
        {land ?? <><Layer name="far" depth={5} sizes={sizes} /><Layer name={ground} depth={16} sizes={sizes} /></>}
        {tint && <div className="tint" style={{ background: tint }} />}
      </div>
      {children}
    </div>
  );
}
