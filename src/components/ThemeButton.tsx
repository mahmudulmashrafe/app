"use client";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

export function ThemeButton() {
  return (
    <button className="theme" type="button" aria-label="Switch light or dark theme" onClick={(e) => {
      const root = document.documentElement;
      const apply = () => {
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = next;
        try { localStorage.setItem("theme", next); } catch {}
      };
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
      // The new theme spreads out from the button.
      const r = e.currentTarget.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(() => flushSync(apply)).ready.then(() => {
        root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
          { duration: 480, easing: "cubic-bezier(.3,.7,.2,1)", pseudoElement: "::view-transition-new(root)" });
      }).catch(() => {});
    }}><Moon className="moon" size={19} aria-hidden /><Sun className="sun" size={19} aria-hidden /></button>
  );
}
