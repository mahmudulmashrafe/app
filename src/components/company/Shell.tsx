import type { ReactNode } from "react";
import { ThemeButton } from "@/components/ThemeButton";
import { TopBar } from "@/components/TopBar";
import { COMPANY, EMAIL, FOUNDER, GITHUB } from "@/lib/company";
import { Mark } from "./Mark";

const PAGES = [["/apps", "Apps"], ["/about", "About"], ["/contact", "Contact"]] as const;

/** The bar and footer around every company page. */
export function Shell({ at, children }: { at?: string; children: ReactNode }) {
  return (
    <>
      <TopBar>
        <a className="brand" href="/"><Mark className="mark" />{COMPANY}</a>
        <nav className="nav" aria-label="Main">
          {PAGES.map(([href, name]) => <a key={href} href={href} aria-current={at === href ? "page" : undefined}>{name}</a>)}
          <ThemeButton />
        </nav>
      </TopBar>
      <main>{children}</main>
      <footer className="foot cofoot">
        <div className="wrap">
          <div><a className="brand" href="/"><Mark className="mark" />{COMPANY}</a><p>Made in Dhaka, Bangladesh</p></div>
          <nav aria-label="Footer">
            <ul>{PAGES.map(([href, name]) => <li key={href}><a href={href}>{name}</a></li>)}<li><a href="/privacy">Privacy</a></li></ul>
            <ul>
              <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
              <li><a href={GITHUB}>GitHub</a></li>
              <li><a href={FOUNDER}>Mahmudul Mashrafe</a></li>
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
}
