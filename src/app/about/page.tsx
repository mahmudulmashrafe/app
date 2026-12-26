import type { Metadata } from "next";
import { Arches } from "@/components/company/Arches";
import { Shell } from "@/components/company/Shell";
import { FOUNDER, SUMMARY } from "@/lib/company";
import { siteUrl } from "@/lib/hosts";

export const metadata: Metadata = { title: "About App4Arc", description: SUMMARY, alternates: { canonical: "/about" } };

export default function About() {
  return (
    <Shell at="/about">
      <div className="wrap page">
        <h1 className="long">We make small tools for the things you do on a computer all day</h1>
        <Arches className="band" />
        <div className="story">
          <div className="prose">
            <p>App4Arc is a software company in Dhaka, Bangladesh, started by <a href={FOUNDER}>Mahmudul Mashrafe</a>.</p>
            <p>We look for small, everyday annoyances and build one app for each. Our first is <a href={siteUrl("clipomac", null)}>ClipoMac</a>. It remembers what you copy on your Mac, so you can find an earlier clip and use it again. <a href={siteUrl("tabomac", null)}>TaboMac</a> came next. It lets you switch between open windows the way Alt+Tab does on Windows, and shows an app's windows when you point at it in the Dock.</p>
            <p>We would rather make a few apps well than many in a hurry. Each one gets its own site, and you can download it without making an account.</p>
          </div>
          <dl>
            <div><dt>Based in</dt><dd>Dhaka, Bangladesh</dd></div>
            <div><dt>Founder</dt><dd>Mahmudul Mashrafe</dd></div>
            <div><dt>First app</dt><dd>ClipoMac, December 2026</dd></div>
          </dl>
        </div>
      </div>
    </Shell>
  );
}
