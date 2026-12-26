// Runs the whole site on your computer with a pretend GitHub, so you can try everything safely.
// npm run demo, then open http://localhost:3000/admin (password: demo-password-123)
import http from "node:http";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";

const PORT = 4010, base = `http://localhost:${PORT}`;
const files = new Map(), releases = new Map(), blobs = new Map();
let id = 100;
const clipo = { id: 1, tag_name: "v1.0.0", draft: false, prerelease: false, body: "First release.", published_at: "2026-12-24T17:00:00Z",
  assets: [{ id: 2, name: "ClipoMac.dmg", size: 2400000, browser_download_url: "https://github.com/mahmudulmashrafe/ClipoMac/releases/download/v1.0.0/ClipoMac.dmg" }] };
const tabo = { ...clipo, id: 3, tag_name: "v1.1.0", assets: [{ id: 4, name: "TaboMac.dmg", size: 1300000, browser_download_url: "https://github.com/mahmudulmashrafe/TaboMac/releases/download/v1.1.0/TaboMac.dmg" }] };

http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks), url = new URL(req.url, base), p = url.pathname, m = req.method;
  const out = (s, d) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(d === undefined ? "" : JSON.stringify(d)); };
  let x;
  if (m === "GET" && (x = p.match(/^\/(raw|dl)\/(.+)$/))) {
    const b = x[1] === "raw" ? files.get(x[2]) : blobs.get(Number(x[2].split("/")[0]));
    if (!b) return out(404, {});
    res.writeHead(200, x[1] === "dl" ? { "Content-Disposition": "attachment" } : {}); return res.end(b);
  }
  if (p === "/repos/mahmudulmashrafe/ClipoMac/releases") return out(200, [clipo]);
  if (p === "/repos/mahmudulmashrafe/TaboMac/releases") return out(200, [tabo]);
  if (!p.startsWith("/repos/demo/files")) return out(404, { message: "Not Found" });
  if (req.headers.authorization !== "Bearer demo") return out(401, { message: "Bad credentials" });
  const q = p.slice("/repos/demo/files".length);
  if (!q) return out(200, { private: false });
  const show = (r) => ({ ...r, upload_url: `${base}/repos/demo/files/up/${r.id}{?name,label}`, assets: r.assets });
  if ((x = q.match(/^\/contents\/(.+)$/))) {
    const old = files.get(x[1]), sha = old && createHash("sha1").update(old).digest("hex");
    if (m === "GET") {
      if (!old) return out(404, { message: "Not Found" });
      if (req.headers.accept.includes("raw")) { res.writeHead(200); return res.end(old); }
      return out(200, { sha, content: old.toString("base64") });
    }
    const b = JSON.parse(body);
    if (b.sha !== sha) return out(409, { message: "sha mismatch" });
    files.set(x[1], Buffer.from(b.content, "base64"));
    return out(201, { content: { download_url: `${base}/raw/${x[1]}` } });
  }
  if ((x = q.match(/^\/releases\/tags\/(.+)$/))) {
    const r = [...releases.values()].find((r) => !r.draft && r.tag_name === x[1]);
    return r ? out(200, show(r)) : out(404, { message: "Not Found" });
  }
  if (q === "/releases" && m === "POST") { const r = { ...JSON.parse(body), id: ++id, assets: [] }; releases.set(r.id, r); return out(201, show(r)); }
  if ((x = q.match(/^\/up\/(\d+)$/))) {
    const r = releases.get(+x[1]), name = url.searchParams.get("name");
    if (!req.headers["content-length"] || body.length !== +req.headers["content-length"]) return out(400, { message: "Bad Content-Length" });
    if (r.assets.some((a) => a.name === name)) return out(422, { message: "Validation Failed", errors: [{ code: "already_exists" }] });
    const a = { id: ++id, name, size: body.length, browser_download_url: "" };
    a.browser_download_url = `${base}/dl/${a.id}/${name}`;
    blobs.set(a.id, body); r.assets.push(a); return out(201, a);
  }
  if ((x = q.match(/^\/releases\/assets\/(\d+)$/))) {
    if (m === "GET") { res.writeHead(200); return res.end(blobs.get(+x[1])); }
    for (const r of releases.values()) r.assets = r.assets.filter((a) => a.id !== +x[1]);
    blobs.delete(+x[1]); return out(204);
  }
  if ((x = q.match(/^\/releases\/(\d+)(\/assets)?$/))) {
    const r = releases.get(+x[1]); if (!r) return out(404, { message: "Not Found" });
    if (x[2]) { const n = +url.searchParams.get("page") || 1; return out(200, r.assets.slice((n - 1) * 100, n * 100)); }
    if (m === "DELETE") { releases.delete(r.id); return out(204); }
    if (m === "PATCH") Object.assign(r, JSON.parse(body), { published_at: new Date().toISOString() });
    return out(200, show(r));
  }
  out(404, { message: "Not Found" });
}).listen(PORT, () => {
  const env = { ...process.env, GITHUB_API_URL: base, GITHUB_REPO: "demo/files", GITHUB_TOKEN: "demo", ADMIN_PASSWORD: "demo-password-123" };
  const site = spawn("npx", ["next", process.argv[2] === "start" ? "start" : "dev", "-p", "3000"], { env, stdio: "inherit" });
  site.on("exit", (c) => process.exit(c ?? 0));
  process.on("SIGTERM", () => site.kill());
});
