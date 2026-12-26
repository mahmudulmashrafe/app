import type { MetadataRoute } from "next";
import { ROOT } from "@/lib/hosts";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `https://${ROOT}/sitemap.xml` };
}
