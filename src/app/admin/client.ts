import { PART_SIZE } from "@/lib/limits";

export async function api(path: string, method: string, body?: unknown): Promise<any> {
  const raw = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method, body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
      headers: raw ? { "Content-Type": "application/octet-stream" } : { "Content-Type": "application/json" },
    });
  } catch { throw Object.assign(new Error("The connection dropped. Check your internet, then try again."), { status: 0 }); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || (res.status === 504 ? "Saving took too long. Try again." : `The server answered with error ${res.status}. Try again.`)), { status: res.status });
  return data;
}

/** Tries again on dropped connections, server hiccups and GitHub slow-downs. */
async function retry<T>(work: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await work(); } catch (e) {
      const s = (e as { status?: number }).status ?? 0;
      if (attempt >= 4 || (s >= 400 && s < 500 && s !== 403 && s !== 429)) throw e;
      await new Promise((r) => setTimeout(r, s === 403 || s === 429 ? 20000 : 1000 * 2 ** attempt));
    }
  }
}

export async function uploadFile(release: number, file: File, progress: (sent: number) => void): Promise<{ name: string; sha256: string }> {
  const key = Math.random().toString(36).slice(2, 10);
  const count = Math.ceil(file.size / PART_SIZE);
  let next = 0, sent = 0, failed = false;
  progress(0);
  const worker = async () => {
    while (next < count && !failed) {
      const n = next++;
      const part = file.slice(n * PART_SIZE, (n + 1) * PART_SIZE);
      try { await retry(() => api(`upload?release=${release}&key=${key}&n=${n}`, "PUT", part)); }
      catch (e) { failed = true; throw e; }
      sent += part.size;
      progress(sent);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return retry(() => api("upload", "POST", { step: "join", release, key, name: file.name, size: file.size }));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("That image didn't open. Use a PNG, JPG or WebP.")); i.src = url; });
}

/** Shrinks big images so pages stay fast. */
export async function prepareImage(file: File, max: number): Promise<{ url: string; blob: Blob }> {
  const src = URL.createObjectURL(file);
  const img = await loadImage(src);
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(src);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.9));
  if (!blob || blob.size > PART_SIZE) throw new Error("That image is too large. Use a smaller one.");
  return { url: URL.createObjectURL(blob), blob };
}

/** The icon's strongest color, or null for black, white and grey icons. */
export async function suggestColor(url: string): Promise<string | null> {
  const img = await loadImage(url);
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0, 32, 32);
  const p = g.getImageData(0, 0, 32, 32).data;
  const bins = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < p.length; i += 4) {
    const [r, gr, b, a] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    const hi = Math.max(r, gr, b), lo = Math.min(r, gr, b);
    if (a < 200 || hi < 60 || hi - lo < 50) continue;
    const k = ((r >> 5) << 6) | ((gr >> 5) << 3) | (b >> 5);
    const v = bins.get(k) ?? [0, 0, 0, 0];
    bins.set(k, [v[0] + r, v[1] + gr, v[2] + b, v[3] + 1]);
  }
  const best = [...bins.values()].sort((a, b) => b[3] - a[3])[0];
  if (!best || best[3] < 20) return null;
  return "#" + best.slice(0, 3).map((v) => Math.round(v / best[3]).toString(16).padStart(2, "0")).join("");
}
