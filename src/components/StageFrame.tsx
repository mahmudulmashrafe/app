"use client";
import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";

/** Artwork that leans toward the pointer. Positions go straight to CSS, so nothing re-renders. */
export function StageFrame({ className, style, children }: { className: string; style: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (x: number, y: number) => {
    ref.current?.style.setProperty("--px", x.toFixed(3));
    ref.current?.style.setProperty("--py", y.toFixed(3));
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = ref.current!.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };
  return <div ref={ref} className={className} style={style} onPointerMove={move} onPointerLeave={() => set(0, 0)}>{children}</div>;
}
