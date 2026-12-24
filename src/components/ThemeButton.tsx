"use client";
import { useEffect } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

/** Loads the other theme's pictures, so switching never shows an empty sky. */
function warm() {
  const hidden = [...document.querySelectorAll<HTMLImageElement>("img.layer")].filter((i) => !i.offsetParent);
  return Promise.all(hidden.map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); }));
}

export function ThemeButton() {
  useEffect(() => {
    const t = setTimeout(warm, 3500);
    return () => clearTimeout(t);
  }, []);
  return (
    <button className="theme" type="button" aria-label="Switch light or dark theme" onPointerEnter={warm} onClick={async (e) => {
      const root = document.documentElement;
      const apply = () => {
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = next;
        try { localStorage.setItem("theme", next); } catch {}
      };
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
      const r = e.currentTarget.getBoundingClientRect();
      await Promise.race([warm(), new Promise((ok) => setTimeout(ok, 1500))]);
      // The new theme spreads out from the button.
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(() => flushSync(apply)).ready.then(() => {
        root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
          { duration: 750, easing: "cubic-bezier(.3,.7,.2,1)", pseudoElement: "::view-transition-new(root)" });
      }).catch(() => {});
    }}><Moon className="moon" size={19} aria-hidden /><Sun className="sun" size={19} aria-hidden /></button>
  );
}
