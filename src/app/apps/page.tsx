import type { Metadata } from "next";
import { AppList } from "@/components/AppList";
import { Shell } from "@/components/company/Shell";

export const metadata: Metadata = {
  title: "Apps by App4Arc",
  description: "Download the apps App4Arc makes.",
  alternates: { canonical: "/apps" },
};

export default function Apps() {
  return (
    <Shell at="/apps">
      <div className="wrap page"><h1>Apps</h1><p className="intro">Every app has its own site with a download, an install guide and what it needs to run.</p><AppList /></div>
    </Shell>
  );
}
