import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { GitHubError } from "./github";
import { InputError } from "./clean";

const COOKIE = "admin_session";
const DAYS = 14;
const password = () => process.env.ADMIN_PASSWORD || "";

export function missingSettings(): string[] {
  const out: string[] = [];
  if (password().length < 12) out.push("ADMIN_PASSWORD");
  if (!/^[^/\s]+\/[^/\s]+$/.test(process.env.GITHUB_REPO || "")) out.push("GITHUB_REPO");
  if (!process.env.GITHUB_TOKEN) out.push("GITHUB_TOKEN");
  return out;
}

const digest = (s: string) => createHash("sha256").update(s).digest();
const sign = (v: string) => createHmac("sha256", digest("app-sites:" + password())).update(v).digest("base64url");

export function passwordMatches(given: string) {
  return password().length >= 12 && timingSafeEqual(digest(given), digest(password()));
}

export async function openSession() {
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" && !(await isLocal()), path: "/", maxAge: DAYS * 86400,
  });
}
export async function closeSession() { (await cookies()).delete(COOKIE); }

async function isLocal() { return /^localhost(:|$)/.test((await headers()).get("host") || ""); }

export async function signedIn(): Promise<boolean> {
  if (missingSettings().length) return false;
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value || "").split(".");
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return timingSafeEqual(digest(sig), digest(sign(exp)));
}

/** Requests that change something must come from our own page. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return Boolean(origin && URL.canParse(origin) && new URL(origin).host === req.headers.get("host"));
}

type Handler = (req: Request) => Promise<unknown>;
export function adminOnly(handler: Handler) {
  return async (req: Request) => {
    if (!(await signedIn())) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
    if (req.method !== "GET" && !sameOrigin(req)) return NextResponse.json({ error: "Request blocked." }, { status: 403 });
    try {
      return NextResponse.json((await handler(req)) ?? { ok: true });
    } catch (e) {
      if (e instanceof InputError) return NextResponse.json({ error: e.message }, { status: 400 });
      if (e instanceof GitHubError) return NextResponse.json({ error: e.message }, { status: e.status === 401 ? 502 : e.status });
      console.error(e);
      return NextResponse.json({ error: "Something failed on the server. Try again." }, { status: 500 });
    }
  };
}
