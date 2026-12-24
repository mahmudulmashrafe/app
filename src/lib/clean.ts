import type { App } from "./types";

export class InputError extends Error {}
const RESERVED = new Set(["admin", "api", "www", "app", "s", "mail"]);

export function cleanSlug(v: unknown): string {
  const s = String(v ?? "").toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(s)) throw new InputError("The link name can use letters, numbers and hyphens.");
  if (RESERVED.has(s)) throw new InputError(`"${s}" is reserved. Pick another link name.`);
  return s;
}

export function cleanVersion(v: unknown): string {
  const s = String(v ?? "").trim().replace(/^v(?=\d)/i, "");
  if (!/^\d[0-9A-Za-z.-]{0,30}$/.test(s) || /\.\.|\.$|\.lock$/.test(s)) throw new InputError("Write the version as numbers, like 1.0.0.");
  return s;
}

/** GitHub replaces odd characters itself, so do it first and keep names predictable. */
export function cleanFileName(v: unknown): string {
  const s = String(v ?? "").normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, ".").replace(/\.{2,}/g, ".").replace(/^\.+|\.+$/g, "").slice(-120);
  if (!s || s.startsWith("zz-part-")) throw new InputError("Rename the file, then choose it again.");
  return s;
}

export function cleanRepo(v: unknown): string {
  const s = String(v ?? "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/(\.git|\/releases.*|\/)$/i, "");
  if (!s) return "";
  if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(s) || /\/\.+$/.test(s)) throw new InputError("Write the GitHub repo as owner/name.");
  return s;
}

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const lines = (v: unknown) => (Array.isArray(v) ? v : []).map((x) => text(x, 400)).filter(Boolean).slice(0, 20);
function link(v: unknown): string {
  const s = text(v, 500);
  if (!s) return "";
  if (!/^(https:\/\/|http:\/\/localhost:)/i.test(s) || !URL.canParse(s)) throw new InputError("Links must start with https://");
  return s;
}
const image = (v: unknown) => (/^\/seed\/[\w.-]+$/.test(String(v)) ? String(v) : link(v));

export function cleanDetails(b: any): Omit<App, "slug" | "versions" | "createdAt"> {
  const name = text(b.name, 60);
  if (!name) throw new InputError("Give the app a name.");
  return {
    name,
    tagline: text(b.tagline, 140),
    description: text(b.description, 2000),
    requirements: text(b.requirements, 120),
    features: lines(b.features),
    steps: lines(b.steps),
    color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#F59E0B",
    icon: image(b.icon),
    screenshots: (Array.isArray(b.screenshots) ? b.screenshots : []).slice(0, 8).map(image).filter(Boolean),
    releasesRepo: cleanRepo(b.releasesRepo),
    sourceUrl: link(b.sourceUrl),
    hidden: Boolean(b.hidden),
  };
}
