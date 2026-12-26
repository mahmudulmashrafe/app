import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/github";
import { ROOT } from "@/lib/hosts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const apps = (await getCatalog()).apps.filter((a) => !a.hidden);
  return [
    ...["", "/apps", "/about", "/contact", "/privacy"].map((p) => ({ url: `https://${ROOT}${p}` })),
    ...apps.map((a) => ({ url: `https://${a.slug}.${ROOT}` })),
  ];
}
