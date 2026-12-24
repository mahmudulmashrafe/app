"use client";
import { Moon, Sun } from "lucide-react";
export function ThemeButton() {
  return (
    <button className="theme" type="button" aria-label="Switch light or dark theme" onClick={() => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch {}
    }}><Moon className="moon" size={19} aria-hidden /><Sun className="sun" size={19} aria-hidden /></button>
  );
}
