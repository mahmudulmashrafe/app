"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Scene } from "@/components/Scene";

function Pair({ name, className = "", folder = "arcs" }: { name: string; className?: string; folder?: "arcs" | "scene" }) {
  return (["day", "night"] as const).map((t) => (
    <img key={t} className={`layer only-${t} ${className}`} alt="" decoding="async" loading="lazy"
      src={`/${folder}/${name}-${t}.webp`} srcSet={`/${folder}/${name}-${t}-s.webp 1000w, /${folder}/${name}-${t}.webp ${folder === "arcs" ? 2000 : 1500}w`}
      sizes="(max-width: 60rem) 200vw, 110vw" />
  ));
}

/** Where each arch meets the sand, as a share of the picture's height. Outside to inside. */
const BASE = [83, 84, 86, 87.5];

/** Four arches in the desert. They rise out of the sand once, when their pictures are ready. */
export function Arches({ className = "", children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const shown = [...ref.current!.querySelectorAll<HTMLImageElement>("img")].filter((i) => getComputedStyle(i).display !== "none");
    let live = true;
    Promise.race([Promise.all(shown.map((i) => i.decode().catch(() => {}))), new Promise((ok) => setTimeout(ok, 3000))]).then(() => live && setUp(true));
    return () => { live = false; };
  }, []);
  return (
    <Scene className={`arches ${className}`} land={
      <div className="view" ref={ref} data-up={up}>
        <div className="slide" style={{ "--d": 5 } as CSSProperties}><Pair name="far" folder="scene" /></div>
        <div className="slide" style={{ "--d": 16 } as CSSProperties}><Pair name="bare" /><Pair name="ground" className="shade" /></div>
        {BASE.map((base, i) => (
          <div key={i} className="slide" style={{ "--d": 14 + i * 2, "--i": i, clipPath: `inset(0 0 ${100 - base}% 0)` } as CSSProperties}><Pair name={`arc${i}`} className="arch" /></div>
        ))}
      </div>
    }>{children}</Scene>
  );
}
