import { NextResponse, type NextRequest } from "next/server";
import { slugFromHost } from "@/lib/hosts";

// Sends clipomac.app.mahmudulmashrafe.com to that app's own site.
export function proxy(req: NextRequest) {
  const slug = slugFromHost(req.headers.get("host"));
  if (!slug) return NextResponse.next();
  const url = req.nextUrl.clone();
  if (url.pathname === "/") url.pathname = `/s/${slug}`;
  else if (url.pathname === "/download") url.pathname = `/s/${slug}/download`;
  else url.pathname = "/not-found"; // no admin or API on app sites
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/", "/download", "/admin/:path*", "/api/:path*", "/s/:path*"] };
