import { NextResponse, type NextRequest } from "next/server";
import { movedHost, slugFromHost } from "@/lib/hosts";

// Sends clipomac.app4arc.mahmudulmashrafe.com to that app's own site.
export function proxy(req: NextRequest) {
  const host = req.headers.get("host");
  const moved = movedHost(host);
  if (moved) return NextResponse.redirect(`https://${moved}${req.nextUrl.pathname}${req.nextUrl.search}`, 307);
  const slug = slugFromHost(host);
  if (!slug) return NextResponse.next();
  const url = req.nextUrl.clone();
  if (url.pathname === "/") url.pathname = `/s/${slug}`;
  else if (url.pathname === "/download") url.pathname = `/s/${slug}/download`;
  else url.pathname = "/not-found"; // no admin, API or company pages on app sites
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/", "/download", "/admin/:path*", "/api/:path*", "/s/:path*", "/apps", "/about", "/contact", "/privacy", "/sitemap.xml"] };
