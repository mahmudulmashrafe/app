import { revalidateTag } from "next/cache";
import { adminOnly } from "@/lib/auth";
import { changeCatalog, checkReleases, TAG } from "@/lib/github";
import { cleanDetails, cleanSlug, cleanVersion, InputError } from "@/lib/clean";

const refresh = () => revalidateTag(TAG, { expire: 0 });

// Create or edit an app.
export const POST = adminOnly(async (req) => {
  const body = await req.json();
  const slug = cleanSlug(body.slug);
  const details = cleanDetails(body);
  if (details.releasesRepo) {
    const n = await checkReleases(details.releasesRepo).catch(() => {
      throw new InputError(`Couldn't open github.com/${details.releasesRepo}. Check the name, and that the repo is public.`);
    });
    if (!n && !body.allowEmpty) throw new InputError(`${details.releasesRepo} has no published release with a file yet. Publish one on GitHub first.`);
  }
  const catalog = await changeCatalog(`${body.isNew ? "Add" : "Update"} ${details.name}`, (c) => {
    const at = c.apps.findIndex((a) => a.slug === slug);
    if (body.isNew) {
      if (at >= 0) throw new InputError(`You already have an app at "${slug}". Pick another link name.`);
      c.apps.unshift({ slug, ...details, versions: [], createdAt: new Date().toISOString() });
    } else {
      if (at < 0) throw new InputError("That app no longer exists.");
      c.apps[at] = { ...c.apps[at], ...details };
    }
  });
  refresh();
  return catalog;
});

// Remove an app's site, or take one version off it. Files stay in GitHub Releases.
export const DELETE = adminOnly(async (req) => {
  const body = await req.json();
  const slug = cleanSlug(body.slug);
  const version = body.version ? cleanVersion(body.version) : null;
  const catalog = await changeCatalog(version ? `Remove ${slug} ${version}` : `Remove ${slug}`, (c) => {
    if (!version) c.apps = c.apps.filter((a) => a.slug !== slug);
    else for (const a of c.apps) if (a.slug === slug) a.versions = a.versions.filter((v) => v.version !== version);
  });
  refresh();
  return catalog;
});
