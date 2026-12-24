import "server-only";
import { createHash } from "node:crypto";
import http from "node:http";
import https from "node:https";
import type { App, AppFile, Catalog, Version } from "./types";
import { seed } from "./seed";

const API = process.env.GITHUB_API_URL || "https://api.github.com";
export const REPO = process.env.GITHUB_REPO || "";
const TOKEN = process.env.GITHUB_TOKEN || "";
export const TAG = "catalog";
export const PART = "zz-part-";

export class GitHubError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function headers(extra: Record<string, string> = {}) {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "app-sites",
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    ...extra,
  };
}

function explain(status: number, message: string) {
  if (status === 401) return "GitHub rejected the token. It may have expired: make a new one and update GITHUB_TOKEN.";
  if (status === 429 || /rate limit/i.test(message)) return "GitHub is asking us to slow down. Wait a minute, then try again.";
  if (status === 403) return "The GitHub token can't write to this repo. Give it Contents: read and write.";
  if (status === 404) return "GitHub couldn't find that. Check the repo name and that the token can open it.";
  return `GitHub said: ${message}`;
}

async function fail(res: Response): Promise<never> {
  const body = await res.json().catch(() => ({}));
  throw new GitHubError(res.status, explain(res.status, body.message || `error ${res.status}`));
}

async function gh(path: string, init: RequestInit = {}) {
  const res = await fetch(API + path, { cache: "no-store", ...init, headers: headers(init.headers as Record<string, string>) });
  if (!res.ok) await fail(res);
  return res.status === 204 ? null : res.json();
}

const json = (method: string, body: unknown): RequestInit =>
  ({ method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

/* ---------- App list ---------- */

export async function getCatalog(): Promise<Catalog> {
  if (!REPO) return seed;
  const res = await fetch(`${API}/repos/${REPO}/contents/apps.json`, {
    headers: headers({ Accept: "application/vnd.github.raw+json" }),
    next: { revalidate: 300, tags: [TAG] },
  });
  if (res.status === 404) return seed;
  if (!res.ok) await fail(res);
  return res.json();
}

/** Reads the newest list, applies one change and commits it. Tries again if another save got in first. */
export async function changeCatalog(message: string, change: (c: Catalog) => void): Promise<Catalog> {
  for (let attempt = 0; ; attempt++) {
    let sha: string | undefined;
    let catalog: Catalog;
    try {
      const f = await gh(`/repos/${REPO}/contents/apps.json`);
      sha = f.sha;
      catalog = JSON.parse(Buffer.from(f.content, "base64").toString("utf8"));
    } catch (e) {
      if (!(e instanceof GitHubError && e.status === 404)) throw e;
      catalog = structuredClone(seed);
    }
    change(catalog);
    try {
      await gh(`/repos/${REPO}/contents/apps.json`, json("PUT", {
        message, sha, content: Buffer.from(JSON.stringify(catalog, null, 2)).toString("base64"),
      }));
      return catalog;
    } catch (e) {
      const clash = e instanceof GitHubError && (e.status === 409 || e.status === 422);
      if (!clash || attempt >= 3) throw e;
    }
  }
}

export async function putImage(path: string, data: Buffer): Promise<string> {
  const r = await gh(`/repos/${REPO}/contents/${path}`, json("PUT", { message: `Add ${path}`, content: data.toString("base64") }));
  return r.content.download_url;
}

export async function repoStatus(): Promise<string | null> {
  try {
    const r = await gh(`/repos/${REPO}`);
    if (r.private) return `${REPO} is private, so visitors can't download from it. Make it public in GitHub, under Settings.`;
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/* ---------- Downloads ---------- */

type Asset = { id: number; name: string; size: number; browser_download_url: string; digest?: string | null };
type Release = { id: number; tag_name: string; draft: boolean; prerelease: boolean; body: string | null; published_at: string; created_at: string; assets: Asset[]; upload_url: string };

const toFile = (a: Asset): AppFile => ({
  name: a.name, size: a.size, url: a.browser_download_url,
  ...(a.digest?.startsWith("sha256:") ? { sha256: a.digest.slice(7) } : {}),
});

/** Newest first. Comes from the app's own repo when one is linked. */
export async function getVersions(app: App): Promise<Version[]> {
  if (!app.releasesRepo) return app.versions;
  try {
    const res = await fetch(`${API}/repos/${app.releasesRepo}/releases?per_page=20`, {
      headers: headers(), next: { revalidate: 300, tags: [TAG] },
    });
    // A token limited to one repo can still read public repos.
    if (!res.ok) return [];
    const list: Release[] = await res.json();
    return list.filter((r) => !r.draft && !r.prerelease).map((r) => ({
      version: r.tag_name.replace(/^v(?=\d)/i, ""),
      date: r.published_at,
      // Leave out the changelog link that GitHub adds by itself.
      notes: (r.body || "").replace(/^\s*\*\*Full Changelog\*\*:.*$/gim, "").trim(),
      files: r.assets.filter((a) => !/\.(sha\d+|sig|asc|blockmap|ya?ml|json|txt)$/i.test(a.name)).map(toFile),
    })).filter((v) => v.files.length);
  } catch {
    return [];
  }
}

/* ---------- Uploads ----------
 * A web request to Vercel is limited to 4.5 MB, so the browser sends a file in 4 MB parts.
 * Parts wait in a draft (invisible) GitHub release. joinParts() streams them back together
 * into the real file, then removes them.
 */

export async function startRelease(slug: string, version: string): Promise<number> {
  const tag = `${slug}-v${version}`;
  const taken = await gh(`/repos/${REPO}/releases/tags/${tag}`).catch((e) => {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  });
  if (taken) throw new GitHubError(409, `Version ${version} already exists in GitHub Releases. Use a higher number.`);
  const r = await gh(`/repos/${REPO}/releases`, json("POST", { tag_name: tag, name: tag, draft: true, make_latest: "false" }));
  return r.id;
}

const getRelease = (id: number): Promise<Release> => gh(`/repos/${REPO}/releases/${id}`);

async function draft(id: number) {
  const r = await getRelease(id);
  if (!r.draft) throw new GitHubError(409, "That version is already published.");
  return r;
}

async function listAssets(id: number): Promise<Asset[]> {
  const all: Asset[] = [];
  for (let page = 1; ; page++) {
    const batch: Asset[] = await gh(`/repos/${REPO}/releases/${id}/assets?per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

const deleteAsset = (id: number) => gh(`/repos/${REPO}/releases/assets/${id}`, { method: "DELETE" });

/** Sends bytes with a known length, which GitHub requires for release files. */
function send(uploadUrl: string, name: string, length: number, body: Buffer | AsyncIterable<Buffer>): Promise<Asset> {
  const url = new URL(uploadUrl.replace(/\{.*\}$/, ""));
  url.searchParams.set("name", name);
  return new Promise((resolve, reject) => {
    const req = (url.protocol === "http:" ? http : https).request(url, {
      method: "POST",
      headers: headers({ "Content-Type": "application/octet-stream", "Content-Length": String(length) }),
    }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c) => chunks.push(c));
      res.on("error", reject);
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString();
        const status = res.statusCode || 500;
        let data: any = {};
        try { data = JSON.parse(text); } catch {}
        if (status === 201) resolve(data);
        else reject(new GitHubError(status, explain(status, data.errors?.[0]?.code || data.message || `error ${status}`)));
      });
    });
    req.on("error", reject);
    (async () => {
      if (Buffer.isBuffer(body)) req.write(body);
      else for await (const chunk of body) if (!req.write(chunk)) await new Promise<void>((r) => req.once("drain", r));
      req.end();
    })().catch((e) => { req.destroy(); reject(e); });
  });
}

export const partName = (key: string, n: number) => `${PART}${key}-${String(n).padStart(4, "0")}`;

export async function putPart(releaseId: number, key: string, n: number, data: Buffer) {
  const rel = await draft(releaseId);
  const name = partName(key, n);
  try {
    await send(rel.upload_url, name, data.length, data);
  } catch (e) {
    if (!(e instanceof GitHubError && e.status === 422)) throw e;
    // The part got through on an earlier try whose answer was lost. Replace it.
    const old = (await listAssets(releaseId)).find((a) => a.name === name);
    if (!old) throw e;
    await deleteAsset(old.id);
    await send(rel.upload_url, name, data.length, data);
  }
}

async function readAsset(id: number): Promise<Buffer> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${API}/repos/${REPO}/releases/assets/${id}`, {
        headers: headers({ Accept: "application/octet-stream" }), cache: "no-store",
      });
      if (!res.ok) await fail(res);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 2) throw e;
    }
  }
}

export async function joinParts(releaseId: number, key: string, name: string, total: number): Promise<{ name: string; sha256: string }> {
  const rel = await draft(releaseId);
  const assets = await listAssets(releaseId);
  const parts = assets.filter((a) => a.name.startsWith(`${PART}${key}-`)).sort((a, b) => a.name.localeCompare(b.name));
  const complete = parts.every((p, i) => p.name === partName(key, i)) && parts.reduce((s, p) => s + p.size, 0) === total;
  if (!parts.length || !complete) throw new GitHubError(400, "Part of the file didn't arrive. Upload it again.");

  // Left over from a join that was cut off.
  const old = assets.find((a) => a.name === name);
  if (old) await deleteAsset(old.id);

  const hash = createHash("sha256");
  async function* bytes() {
    const ahead: Promise<Buffer>[] = [];
    let next = 0;
    for (let i = 0; i < parts.length; i++) {
      while (next < parts.length && next < i + 4) {
        const p = readAsset(parts[next++].id);
        p.catch(() => {}); // reported when it is awaited below
        ahead.push(p);
      }
      const chunk = await ahead.shift()!;
      hash.update(chunk);
      yield chunk;
    }
  }
  const saved = await send(rel.upload_url, name, total, bytes());
  return { name: saved.name, sha256: hash.digest("hex") };
}

export async function publishRelease(releaseId: number, slug: string, version: string, notes: string, hashes: Record<string, string>): Promise<Version> {
  await draft(releaseId);
  const assets = await listAssets(releaseId);
  for (const a of assets.filter((a) => a.name.startsWith(PART))) await deleteAsset(a.id);
  if (!assets.some((a) => !a.name.startsWith(PART))) throw new GitHubError(400, "Add at least one file.");
  const tag = `${slug}-v${version}`;
  const r: Release = await gh(`/repos/${REPO}/releases/${releaseId}`, json("PATCH", {
    tag_name: tag, name: tag, body: notes, draft: false, make_latest: "false",
  }));
  // Read again: file links only become public once the release is published.
  const files = (await listAssets(releaseId)).map(toFile).map((f) => (hashes[f.name] ? { ...f, sha256: hashes[f.name] } : f));
  return { version, date: r.published_at, notes, files };
}

export async function discardRelease(releaseId: number) {
  await draft(releaseId);
  await gh(`/repos/${REPO}/releases/${releaseId}`, { method: "DELETE" });
}

export async function checkReleases(repo: string): Promise<number> {
  const list: Release[] = await gh(`/repos/${repo}/releases?per_page=20`);
  return list.filter((r) => !r.draft && !r.prerelease && r.assets.length).length;
}
