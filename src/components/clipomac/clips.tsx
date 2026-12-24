import { Code, FileText, Hash, Image as Photo, Link2, Lock, Mail } from "lucide-react";

export type Kind = "text" | "link" | "email" | "color" | "number" | "code" | "file" | "image";
export type Clip = { id: number; kind: Kind; text: string; pinned?: boolean };

// Badge colors come from ClipStyle.swift.
const BADGE: Record<Kind, [string, string]> = {
  text: ["#8c5cf5", "#5c4de6"], link: ["#3399ff", "#1a66f2"], email: ["#1ac7b3", "#0d949e"], color: ["", ""],
  number: ["#ff9e33", "#f26b26"], code: ["#4d5261", "#242630"], file: ["#fab833", "#f08c1a"], image: ["#ff618c", "#e63873"],
};
const SYMBOL = { link: Link2, email: Mail, number: Hash, code: Code, file: FileText, image: Photo };

/** Same rules as ClipStyle.swift, shortened. */
export function kindOf(t: string): Kind {
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t)) return "color";
  if (/^(https?:\/\/|www\.)\S+$/.test(t)) return "link";
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t)) return "email";
  if (t.length < 40 && /\d/.test(t) && /^[+-]?[\d\s.,]+%?$/.test(t)) return "number";
  if (["{", "}", "=>", "->", "();", "const ", "let ", "import ", "return ", "</", "print("].filter((m) => t.includes(m)).length >= 2) return "code";
  return "text";
}

/** Stand-in for encrypted bytes: steady for each clip, and nothing like the original. */
export function sealed(seed: number, length = 34) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let n = Math.imul(seed + 1, 2654435761) | 1;
  return Array.from({ length }, () => { n ^= n << 13; n ^= n >>> 17; n ^= n << 5; return abc[(n >>> 8) % 64]; }).join("");
}

export function Badge({ clip, locked }: { clip: Pick<Clip, "kind" | "text">; locked?: boolean }) {
  if (locked) return <span className="mbadge locked"><Lock size={13} strokeWidth={2.6} /></span>;
  const [a, b] = clip.kind === "color" ? [clip.text, clip.text] : BADGE[clip.kind];
  const Icon = SYMBOL[clip.kind as keyof typeof SYMBOL];
  return <span className="mbadge" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>{Icon ? <Icon size={13} strokeWidth={2.6} /> : clip.kind === "text" ? "Aa" : null}</span>;
}
