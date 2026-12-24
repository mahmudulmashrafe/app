"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { App } from "@/lib/types";
import { AppIcon } from "@/components/AppIcon";
import { size } from "@/lib/format";
import { api, prepareImage, suggestColor, uploadFile } from "./client";
import { MAX_FILE } from "@/lib/limits";

type Links = { sample: string; base: string };

export function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("session", "POST", { password: new FormData(e.currentTarget).get("password") });
      location.reload();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <form className="lone" onSubmit={submit}>
      <h1>Manage your apps</h1>
      <div className="fld" style={{ width: "min(100%, 24rem)" }}>
        <label htmlFor="pw">Password</label>
        <input id="pw" name="password" type="password" autoComplete="current-password" required autoFocus />
      </div>
      {error && <p className="msg bad" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>Sign in</button>
    </form>
  );
}

export function Admin({ initial, links, problem }: { initial: App[]; links: Links; problem: string | null }) {
  const [apps, setApps] = useState(initial);
  const [editing, setEditing] = useState<App | "new" | null>(null);
  const [notice, setNotice] = useState<{ text: string; url?: string; bad?: boolean } | null>(null);
  const [copied, setCopied] = useState("");
  const url = (slug: string) => links.base.replace("SLUG", slug);
  const label = (a: App) => links.sample.replace("SLUG", a.name.toLowerCase() === a.slug ? a.name : a.slug);

  async function remove(a: App) {
    if (!confirm(`Take ${a.name}'s site offline?\n\nIts page and link stop working. The files stay in GitHub Releases.`)) return;
    try {
      setApps((await api("apps", "DELETE", { slug: a.slug })).apps);
      setNotice({ text: `${a.name}'s site is offline.` });
    } catch (e) { setNotice({ text: (e as Error).message, bad: true }); }
  }

  if (editing) {
    return <Editor key={editing === "new" ? "new" : editing.slug} app={editing === "new" ? null : editing} links={links}
      onSaved={setApps}
      onDone={(saved) => {
        setEditing(null);
        if (saved) setNotice({ text: `${saved.name} is live at`, url: url(saved.slug) });
        window.scrollTo(0, 0);
      }} />;
  }
  return (
    <div className="adm">
      <div className="head"><h1>Your apps</h1><button className="btn" onClick={() => { setNotice(null); setEditing("new"); }}>Add an app</button></div>
      {problem && <p className="msg bad" role="alert" style={{ marginBottom: "1.5rem" }}>{problem}</p>}
      {notice && <p className={`msg ${notice.bad ? "bad" : "good"}`} role="status" style={{ marginBottom: "1.5rem" }}>
        {notice.text} {notice.url && <a href={notice.url} target="_blank" rel="noreferrer">{new URL(notice.url, location.href).host + (notice.url.startsWith("/") ? notice.url : "")}</a>}</p>}
      {!apps.length && <p className="hint">Nothing here yet. Add your first app and it gets its own link.</p>}
      <ul className="rows">
        {apps.map((a) => (
          <li key={a.slug}>
            <AppIcon app={a} />
            <div>
              <h2>{a.name}<small>{a.hidden ? "Hidden" : a.releasesRepo ? "Files from GitHub repo" : a.versions[0] ? `Version ${a.versions[0].version}` : "No file yet"}</small></h2>
              <a className="url" href={url(a.slug)} target="_blank" rel="noreferrer">{label(a)}</a>
            </div>
            <div className="acts">
              <button className="txt" onClick={async () => {
                try { await navigator.clipboard.writeText(new URL(url(a.slug), location.href).href); setCopied(a.slug); setTimeout(() => setCopied(""), 1800); }
                catch { setNotice({ text: "Your browser blocked copying. Select the link and copy it.", bad: true }); }
              }}>{copied === a.slug ? "Copied" : "Copy link"}</button>
              <button className="txt" onClick={() => { setNotice(null); setEditing(a); }}>Edit or update</button>
              <button className="txt bad" onClick={() => remove(a)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: "2rem" }}><button className="txt" onClick={async () => { await api("session", "DELETE").catch(() => {}); location.reload(); }}>Sign out</button></p>
    </div>
  );
}

function Editor({ app, links, onSaved, onDone }: { app: App | null; links: Links; onSaved: (a: App[]) => void; onDone: (saved: App | null) => void }) {
  const [name, setName] = useState(app?.name ?? "");
  const [slug, setSlug] = useState(app?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(app));
  const [color, setColor] = useState(app?.color ?? "#F59E0B");
  const [icon, setIcon] = useState<{ url: string; blob?: Blob }>({ url: app?.icon ?? "" });
  const [shots, setShots] = useState<{ url: string; blob?: Blob }[]>((app?.screenshots ?? []).map((url) => ({ url })));
  const [from, setFrom] = useState<"upload" | "repo">(app?.releasesRepo ? "repo" : "upload");
  const [files, setFiles] = useState<File[]>([]);
  const [versions, setVersions] = useState(app?.versions ?? []);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [work, setWork] = useState<{ text: string; done?: number } | null>(null);
  // After a new app's details are saved, a retry must update it, not add it twice.
  const created = useRef(Boolean(app));

  useEffect(() => {
    if (!work) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", stop);
    return () => removeEventListener("beforeunload", stop);
  }, [work]);

  function addFiles(list: FileList | null) {
    const add = [...(list ?? [])];
    const big = add.find((f) => f.size > MAX_FILE);
    if (big) return setError(`${big.name} is over ${size(MAX_FILE)}. Publish it as a Release in a GitHub repo, then choose “From a GitHub repo”.`);
    if (add.some((f) => !f.size)) return setError("That looks like a folder or an empty file. A Mac .app is a folder: zip it or make a .dmg first.");
    setError("");
    setFiles((f) => [...f.filter((x) => !add.some((y) => y.name === x.name)), ...add]);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const lines = (k: string) => String(d.get(k) ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    const version = String(d.get("version") ?? "").trim();
    setError("");
    if (from === "upload" && files.length && !version) return setError("Add a version number for the new files, like 1.0.0.");
    let release = 0;
    try {
      const images = async (x: { url: string; blob?: Blob }) => {
        if (!x.blob) return x.url;
        const r = await api(`image?slug=${encodeURIComponent(slug)}`, "POST", x.blob);
        x.url = r.url; delete x.blob; // keep it if a later step fails and you retry
        return r.url as string;
      };
      setWork({ text: "Saving images" });
      const iconUrl = await images(icon);
      const shotUrls: string[] = [];
      for (const s of shots) shotUrls.push(await images(s));
      setWork({ text: "Saving details" });
      let catalog = await api("apps", "POST", {
        isNew: !created.current, allowEmpty: created.current, slug, name, color, icon: iconUrl, screenshots: shotUrls,
        tagline: d.get("tagline"), description: d.get("description"), requirements: d.get("requirements"),
        features: lines("features"), steps: lines("steps"), sourceUrl: d.get("sourceUrl"), hidden: d.get("hidden") === "on",
        releasesRepo: from === "repo" ? d.get("releasesRepo") : "",
      });
      created.current = true;
      onSaved(catalog.apps);
      if (from === "upload" && files.length) {
        setWork({ text: "Starting upload", done: 0 });
        release = (await api("upload", "POST", { step: "start", slug, version })).release;
        const total = files.reduce((s, f) => s + f.size, 0);
        const hashes: Record<string, string> = {};
        let before = 0;
        for (const f of files) {
          const saved = await uploadFile(release, f, (sent) =>
            setWork(sent < f.size ? { text: `Uploading ${f.name}`, done: (before + sent) / total } : { text: `Saving ${f.name} to GitHub` }));
          hashes[saved.name] = saved.sha256;
          before += f.size;
        }
        setWork({ text: "Publishing" });
        catalog = await api("upload", "POST", { step: "publish", release, slug, version, notes: d.get("notes"), hashes });
        onSaved(catalog.apps);
      }
      onDone(catalog.apps.find((a: App) => a.slug === slug) ?? null);
    } catch (err) {
      if (release) api("upload", "POST", { step: "discard", release }).catch(() => {});
      setError((err as Error).message);
      setWork(null);
    }
  }

  return (
    <div className="adm">
      <div className="head"><h1>{app ? app.name : "Add an app"}</h1><button className="btn plain" disabled={!!work} onClick={() => onDone(null)}>Back to your apps</button></div>
      <form className="form" onSubmit={submit}>
        <fieldset disabled={!!work}>
          <div className="two">
            <label className="fld"><span>App name</span>
              <input value={name} required maxLength={60} onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(e.target.value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50));
              }} /></label>
            <label className="fld"><span>Link name</span>
              <input value={slug} required readOnly={created.current} autoCapitalize="none" spellCheck={false}
                onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase()); }} /></label>
          </div>
          <p className="hint">{slug ? <>Its site will be <strong>{links.sample.replace("SLUG", slug)}</strong></> : "The link is made from the app name."}{app && ". The link can't change, so old links keep working."}</p>
          <label className="fld"><span>One-line summary</span><input name="tagline" maxLength={140} defaultValue={app?.tagline} /></label>
        </fieldset>

        <fieldset disabled={!!work}>
          <legend>The download</legend>
          <div className="tabs" role="radiogroup" aria-label="Where the files come from">
            <label><input type="radio" name="from" checked={from === "upload"} onChange={() => setFrom("upload")} />Upload files here</label>
            <label><input type="radio" name="from" checked={from === "repo"} onChange={() => setFrom("repo")} />From a GitHub repo</label>
          </div>
          {from === "repo" ? (
            <label className="fld"><span>GitHub repo</span><input name="releasesRepo" required placeholder="mahmudulmashrafe/ClipoMac" defaultValue={app?.releasesRepo} />
              <small>The site shows the files in that repo’s Releases. Publish a new Release there and the site updates within a few minutes.</small></label>
          ) : (
            <>
              <div className={`drop${over ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); if (!work) addFiles(e.dataTransfer.files); }}>
                <label className="btn plain" style={{ position: "relative" }}>Choose files<input className="hide" type="file" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} /></label>
                <span className="hint">or drop them here. DMG, EXE, APK, ZIP or any other file, up to {size(MAX_FILE)} each.</span>
              </div>
              {files.length > 0 && <ul className="files">{files.map((f) => <li key={f.name}><span>{f.name} <span className="hint">{size(f.size)}</span></span>
                <button type="button" className="txt" onClick={() => setFiles(files.filter((x) => x !== f))}>Remove</button></li>)}</ul>}
              {files.length > 0 && <>
                <label className="fld"><span>Version</span><input name="version" placeholder={versions[0] ? `Now ${versions[0].version}` : "1.0.0"} /></label>
                <label className="fld"><span>What’s new in this version</span><textarea name="notes" /></label>
              </>}
              {versions.length > 0 && <div className="fld"><span>Published versions</span><ul className="files">{versions.map((v) => <li key={v.version}><span>{v.version} <span className="hint">{v.files.map((f) => f.name).join(", ")}</span></span>
                <button type="button" className="txt bad" onClick={async () => {
                  if (!confirm(`Take version ${v.version} off the site? The file stays in GitHub Releases.`)) return;
                  try { const c = await api("apps", "DELETE", { slug, version: v.version }); onSaved(c.apps); setVersions(versions.filter((x) => x !== v)); }
                  catch (e) { setError((e as Error).message); }
                }}>Take off site</button></li>)}</ul></div>}
            </>
          )}
          <label className="fld"><span>What it needs</span><input name="requirements" placeholder="macOS 13 or later" defaultValue={app?.requirements} /></label>
        </fieldset>

        <fieldset disabled={!!work}>
          <legend>How it looks</legend>
          <div className="two">
            <div className="fld"><span>Icon</span><div className="pick"><AppIcon app={{ name: name || "A", icon: icon.url }} />
              <label className="btn plain" style={{ position: "relative" }}>Choose icon<input className="hide" type="file" accept="image/png,image/jpeg,image/webp" onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = "";
                if (!f) return;
                try { const x = await prepareImage(f, 512); setIcon(x); const c = await suggestColor(x.url); if (c) setColor(c); setError(""); }
                catch (err) { setError((err as Error).message); }
              }} /></label></div></div>
            <label className="fld"><span>Artwork color</span><div className="pick"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} /><small>Colors the artwork behind the app.</small></div></label>
          </div>
          <div className="fld"><span>Screenshots</span>
            <small>The first one appears at the top of the app’s site. Without one, the icon is shown.</small>
            {shots.length > 0 && <div className="thumbs">{shots.map((s, i) => <div key={s.url}><img src={s.url} alt={`Screenshot ${i + 1}`} /><button type="button" className="txt" onClick={() => setShots(shots.filter((x) => x !== s))}>Remove</button></div>)}</div>}
            <div><label className="btn plain" style={{ position: "relative" }}>Add screenshots<input className="hide" type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={async (e) => {
              const list = [...(e.target.files ?? [])]; e.target.value = "";
              try { const add = await Promise.all(list.map((f) => prepareImage(f, 1800))); setShots((s) => [...s, ...add].slice(0, 8)); setError(""); }
              catch (err) { setError((err as Error).message); }
            }} /></label></div></div>
        </fieldset>

        <fieldset disabled={!!work}>
          <legend>About the app</legend>
          <label className="fld"><span>What it does</span><textarea name="description" maxLength={2000} defaultValue={app?.description} /></label>
          <label className="fld"><span>Features</span><textarea name="features" rows={5} placeholder="Search: Find any clip in a second." defaultValue={app?.features.join("\n")} /><small>One per line. Text before a colon becomes the title.</small></label>
          <label className="fld"><span>Install steps</span><textarea name="steps" rows={4} defaultValue={app?.steps.join("\n")} /><small>One per line. They are numbered for you.</small></label>
          <label className="fld"><span>Source code link</span><input name="sourceUrl" type="url" placeholder="https://github.com/…" defaultValue={app?.sourceUrl} /></label>
          <div className="tabs"><label><input type="checkbox" name="hidden" defaultChecked={app?.hidden} />Hide this app for now</label></div>
        </fieldset>

        {error && <p className="msg bad" role="alert">{error}</p>}
        {work && <div role="status"><p style={{ marginBottom: ".5rem" }}>{work.text}{work.done !== undefined && ` (${Math.round(work.done * 100)}%)`}. Keep this page open.</p><progress value={work.done} /></div>}
        <div><button className="btn" disabled={!!work}>{app ? "Save changes" : "Publish app"}</button></div>
      </form>
    </div>
  );
}
