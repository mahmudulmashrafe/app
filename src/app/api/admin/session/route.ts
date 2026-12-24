import { NextResponse } from "next/server";
import { closeSession, openSession, passwordMatches, sameOrigin } from "@/lib/auth";

// Best effort: each server instance keeps its own count.
const tries = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const now = Date.now();
  if (tries.size > 5000) tries.clear();
  const t = tries.get(ip);
  const count = t && t.until > now ? t.n : 0;
  if (count >= 8) return NextResponse.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  const { password } = await req.json().catch(() => ({}));
  if (!passwordMatches(String(password ?? ""))) {
    tries.set(ip, { n: count + 1, until: now + 9e5 });
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  tries.delete(ip);
  await openSession();
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  await closeSession();
  return NextResponse.json({ ok: true });
}
