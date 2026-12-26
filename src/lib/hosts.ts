export const ROOT = (process.env.ROOT_DOMAIN || "app4arc.mahmudulmashrafe.com").toLowerCase();

/** The address used before the move. Links to it are sent on to ROOT. */
const OLD_ROOT = "app.mahmudulmashrafe.com";

/** "clipomac.<old root>" gives "clipomac.<ROOT>". A host that hasn't moved gives null. */
export function movedHost(host: string | null): string | null {
  const name = (host || "").toLowerCase().split(":")[0];
  if (ROOT === OLD_ROOT) return null;
  if (name === OLD_ROOT) return ROOT;
  return name.endsWith("." + OLD_ROOT) ? name.slice(0, -OLD_ROOT.length) + ROOT : null;
}

/** "clipomac.app4arc.mahmudulmashrafe.com" gives "clipomac". Any other host gives null. */
export function slugFromHost(host: string | null): string | null {
  const name = (host || "").toLowerCase().split(":")[0];
  for (const root of [ROOT, "localhost"]) {
    if (name.endsWith("." + root)) {
      const sub = name.slice(0, -root.length - 1);
      if (!sub.includes(".")) return sub;
    }
  }
  return null;
}

/** The address of an app's site, for the place this page is being viewed from. */
export function siteUrl(slug: string, host: string | null): string {
  const [name, port] = (host || "").toLowerCase().split(":");
  if (name === "localhost" || name.endsWith(".localhost")) return `http://${slug}.localhost${port ? ":" + port : ""}`;
  // On a *.vercel.app address there are no app subdomains, so use a path.
  if (name.endsWith(".vercel.app")) return `/s/${slug}`;
  return `https://${slug}.${ROOT}`;
}

/** Address as people read it. Capitals are kept: browsers treat them the same. */
export function displayHost(app: { slug: string; name: string }): string {
  return `${app.name.toLowerCase() === app.slug ? app.name : app.slug}.${ROOT}`;
}
