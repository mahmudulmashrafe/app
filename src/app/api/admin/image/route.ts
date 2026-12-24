import { adminOnly } from "@/lib/auth";
import { putImage } from "@/lib/github";
import { cleanSlug, InputError } from "@/lib/clean";

function kind(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export const POST = adminOnly(async (req) => {
  const slug = cleanSlug(new URL(req.url).searchParams.get("slug"));
  const data = Buffer.from(await req.arrayBuffer());
  const ext = kind(data);
  if (!ext) throw new InputError("Use a PNG, JPG or WebP image.");
  const name = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  return { url: await putImage(`images/${slug}/${name}`, data) };
});
