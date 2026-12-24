"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Clear over the picture, solid once the page scrolls past it. */
export function TopBar({ children }: { children: ReactNode }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(scrollY > 60);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return <header className="top" data-solid={solid}><div className="wrap">{children}</div></header>;
}
