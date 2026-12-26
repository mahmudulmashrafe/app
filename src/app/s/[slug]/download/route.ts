import { NextResponse } from "next/server";
import { getCatalog, getVersions } from "@/lib/github";

// clipomac.app4arc.mahmudulmashrafe.com/download always gives the newest file.
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = (await getCatalog()).apps.find((a) => a.slug === slug && !a.hidden);
  if (!app) return new NextResponse("No app here", { status: 404 });
  const file = (await getVersions(app))[0]?.files[0];
  if (file) return NextResponse.redirect(file.url, 302);
  if (app.releasesRepo) return NextResponse.redirect(`https://github.com/${app.releasesRepo}/releases`, 302);
  return new NextResponse("No version published yet", { status: 404 });
}
