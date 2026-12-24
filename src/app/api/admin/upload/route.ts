import { revalidateTag } from "next/cache";
import { adminOnly } from "@/lib/auth";
import { changeCatalog, discardRelease, joinParts, publishRelease, putPart, startRelease, TAG } from "@/lib/github";
import { cleanFileName, cleanSlug, cleanVersion, InputError } from "@/lib/clean";
import { getCatalog } from "@/lib/github";
import { MAX_FILE, PART_SIZE } from "@/lib/limits";

export const maxDuration = 300;

const id = (v: unknown) => {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n <= 0) throw new InputError("Start the upload again.");
  return n;
};
const key = (v: unknown) => {
  if (!/^[a-z0-9]{1,12}$/.test(String(v))) throw new InputError("Start the upload again.");
  return String(v);
};

// One part of a file.
export const PUT = adminOnly(async (req) => {
  const q = new URL(req.url).searchParams;
  const n = Number(q.get("n"));
  if (!Number.isInteger(n) || n < 0 || n >= MAX_FILE / PART_SIZE) throw new InputError("The file is too large.");
  const data = Buffer.from(await req.arrayBuffer());
  if (!data.length || data.length > PART_SIZE) throw new InputError("Start the upload again.");
  await putPart(id(q.get("release")), key(q.get("key")), n, data);
});

export const POST = adminOnly(async (req) => {
  const b = await req.json();
  switch (b.step) {
    case "start": {
      const slug = cleanSlug(b.slug), version = cleanVersion(b.version);
      const app = (await getCatalog()).apps.find((a) => a.slug === slug);
      if (app?.versions.some((v) => v.version === version)) throw new InputError(`Version ${version} is already published. Use a higher number.`);
      return { release: await startRelease(slug, version) };
    }
    case "join": {
      const total = Number(b.size);
      if (!Number.isSafeInteger(total) || total <= 0 || total > MAX_FILE) throw new InputError("The file is too large.");
      return joinParts(id(b.release), key(b.key), cleanFileName(b.name), total);
    }
    case "publish": {
      const slug = cleanSlug(b.slug), version = cleanVersion(b.version);
      const v = await publishRelease(id(b.release), slug, version, String(b.notes ?? "").trim().slice(0, 5000), b.hashes ?? {});
      const catalog = await changeCatalog(`Publish ${slug} ${version}`, (c) => {
        const app = c.apps.find((a) => a.slug === slug);
        if (!app) throw new InputError("That app no longer exists.");
        app.versions = [v, ...app.versions.filter((x) => x.version !== version)];
      });
      revalidateTag(TAG, { expire: 0 });
      return catalog;
    }
    case "discard":
      return void (await discardRelease(id(b.release)));
    default:
      throw new InputError("Unknown step.");
  }
});
