"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Code, FileText, Hash, Image as Photo, Link2, Lock, Mail, Paperclip, Pin, PinOff, Search, Trash2 } from "lucide-react";

type Kind = "text" | "link" | "email" | "color" | "number" | "code" | "file" | "image";
type Clip = { id: number; kind: Kind; text: string; pinned?: boolean };

// Badge colors come from ClipStyle.swift.
const BADGE: Record<Kind, [string, string]> = {
  text: ["#8c5cf5", "#5c4de6"], link: ["#3399ff", "#1a66f2"], email: ["#1ac7b3", "#0d949e"], color: ["", ""],
  number: ["#ff9e33", "#f26b26"], code: ["#4d5261", "#242630"], file: ["#fab833", "#f08c1a"], image: ["#ff618c", "#e63873"],
};
const SYMBOL = { link: Link2, email: Mail, number: Hash, code: Code, file: FileText, image: Photo };
const CLIPS: Clip[] = [
  { id: 1, kind: "text", text: "Pick up the parcel after 5, gate 2" },
  { id: 2, kind: "link", text: "https://github.com/mahmudulmashrafe/ClipoMac" },
  { id: 3, kind: "email", text: "hello@example.com", pinned: true },
  { id: 4, kind: "image", text: "Image  1440 × 900" },
  { id: 5, kind: "color", text: "#F59E0B" },
  { id: 6, kind: "code", text: "const total = items.map(i => i.price)" },
  { id: 7, kind: "number", text: "12,450.00" },
  { id: 8, kind: "file", text: "Project plan.pdf" },
  { id: 9, kind: "text", text: "Thanks! I’ll send the final version tonight." },
];
const FILTERS = {
  All: () => true,
  Text: (c: Clip) => c.kind !== "image" && c.kind !== "file",
  Images: (c: Clip) => c.kind === "image",
  Files: (c: Clip) => c.kind === "file",
  Pinned: (c: Clip) => Boolean(c.pinned),
};

/** Same rules as ClipStyle.swift, shortened. */
function kindOf(t: string): Kind {
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t)) return "color";
  if (/^(https?:\/\/|www\.)\S+$/.test(t)) return "link";
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t)) return "email";
  if (t.length < 40 && /\d/.test(t) && /^[+-]?[\d\s.,]+%?$/.test(t)) return "number";
  if (["{", "}", "=>", "->", "();", "const ", "import ", "return ", "</", "print("].filter((m) => t.includes(m)).length >= 2) return "code";
  return "text";
}

/** Stand-in for encrypted bytes: steady for each clip, and nothing like the original. */
function sealed(clip: Clip) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let n = Math.imul(clip.id + 1, 2654435761) | 1;
  return Array.from({ length: 34 }, () => {
    n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
    return abc[(n >>> 8) % 64];
  }).join("");
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Badge({ clip }: { clip: Clip }) {
  const [a, b] = clip.kind === "color" ? [clip.text, clip.text] : BADGE[clip.kind];
  const Icon = SYMBOL[clip.kind as keyof typeof SYMBOL];
  return <span className="mbadge" style={{ background: `linear-gradient(135deg, ${a}, ${b})`, overflow: "visible" }}>
    {Icon ? <Icon size={13} strokeWidth={2.6} /> : clip.kind === "text" ? "Aa" : null}</span>;
}

export function ClipoDemo() {
  const [open, setOpen] = useState(true);
  const [clips, setClips] = useState(CLIPS);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<keyof typeof FILTERS>("All");
  const [on, setOn] = useState(1);
  const [pasted, setPasted] = useState<{ key: number; clip: Clip }[]>([]);
  const list = clips.filter(FILTERS[filter]).filter((c) => c.text.toLowerCase().includes(query.trim().toLowerCase()));
  const current = list.find((c) => c.id === on);
  const last = pasted.at(-1);
  const [note, setNote] = useState("");
  const [disk, setDisk] = useState(false);
  const [toast, setToast] = useState(false);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const root = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  const nextId = useRef(100);

  const add = (text: string) => {
    const id = nextId.current++;
    // As in the app: copying the same thing again moves it up, it isn't added twice.
    setClips((c) => {
      const old = c.find((x) => x.text === text);
      return [{ id, text, kind: kindOf(text), pinned: old?.pinned }, ...c.filter((x) => x.text !== text)].slice(0, 30);
    });
    setOn(id); setQuery(""); setFilter("All"); setDisk(false); setOpen(true);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // What a visitor copies on this page goes into the panel. It never leaves their browser.
    const copied = () => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
      const text = (getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
      if (!text) return;
      run.current++;
      add(text);
      setNote("Copied from this page");
      const r = root.current?.parentElement?.getBoundingClientRect();
      if (r && r.bottom < 200) { setToast(true); clearTimeout(timer); timer = setTimeout(() => setToast(false), 5000); }
    };
    const shortcut = (e: globalThis.KeyboardEvent) => {
      if (e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") { e.preventDefault(); setOpen((o) => !o); }
    };
    document.addEventListener("copy", copied);
    addEventListener("keydown", shortcut);
    return () => { document.removeEventListener("copy", copied); removeEventListener("keydown", shortcut); clearTimeout(timer); };
  }, []);

  const show = {
    "Search": async () => {
      setDisk(false); setFilter("All"); setOpen(true); setNote("");
      const mine = ++run.current;
      for (const n of [0, 1, 2, 3, 4]) { if (run.current !== mine) return; setQuery("plan".slice(0, n)); await wait(170); }
      await wait(2200);
      if (run.current === mine) setQuery("");
    },
    "Copy a password": () => { run.current++; setDisk(false); setQuery(""); setOpen(true); setNote("Password copied. ClipoMac did not save it."); },
    [disk ? "Unlock" : "See what’s on disk"]: () => { run.current++; setQuery(""); setFilter("All"); setOpen(true); setDisk(!disk); setNote(disk ? "" : "On disk, every clip looks like this"); },
  };

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, win = el.parentElement!, stage = root.current!.parentElement!;
    const w = win.getBoundingClientRect(), s = stage.getBoundingClientRect();
    const from = { x: e.clientX - drag.x, y: e.clientY - drag.y };
    const min = { x: drag.x + s.left - w.left, y: drag.y + s.top + 30 - w.top };
    const max = { x: drag.x + s.right - w.right, y: drag.y + s.bottom - w.bottom };
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (m) => setDrag({ x: Math.max(min.x, Math.min(max.x, m.clientX - from.x)), y: Math.max(min.y, Math.min(max.y, m.clientY - from.y)) });
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  };

  const paste = (clip: Clip) => {
    run.current++; setNote(""); setDisk(false);
    setPasted((p) => [...p, { key: Date.now() + p.length, clip }].slice(-8));
    // As in the app: a clip you use again moves to the top.
    setClips((c) => [clip, ...c.filter((x) => x.id !== clip.id)]);
    setOn(clip.id);
  };
  const keys = (e: KeyboardEvent) => {
    const at = list.findIndex((c) => c.id === on);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = list[Math.max(0, Math.min(list.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))];
      if (next) setOn(next.id);
    } else if (e.key === "Enter") { e.preventDefault(); const c = current ?? list[0]; if (c) paste(c); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <><div className="mac" ref={root}>
      <div className="mbar">
        <div className="menus"><b>Notes</b><span>File</span><span>Edit</span><span>View</span></div>
        <div style={{ marginLeft: "auto" }}>
          <button type="button" aria-label="ClipoMac clipboard history" aria-expanded={open} onClick={() => setOpen(!open)}><Paperclip size={15} strokeWidth={2.2} /></button>
          <span>Fri 10:09</span>
        </div>
      </div>
      <div className="mnote" style={{ translate: `${drag.x}px ${drag.y}px` }}>
        <div className="mdots" onPointerDown={grab}><i /><i /><i /></div>
        <div className="mtext">
          <strong>Friday</strong>
          {pasted.map(({ key, clip }) => <p key={key} className="new">{clip.kind === "image" ? <i className="mpic" role="img" aria-label="Pasted image" /> : clip.text}</p>)}
          <p><span className="caret" /></p>
        </div>
      </div>
      {open && (
        <div className="mpanel" role="group" aria-label="ClipoMac demo">
          <div className="mhead">
            <label className="msearch"><Search size={13} strokeWidth={2.2} aria-hidden />
              <input value={query} onChange={(e) => { run.current++; setQuery(e.target.value); }} onKeyDown={keys} placeholder="Search clipboard history" aria-label="Search clipboard history" /></label>
          </div>
          <div className="mchips">{(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((f) =>
            <button type="button" key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}</div>
          <div className="mlist">
            {list.map((c, i) => (
              <div className={`mrow${c.id >= 100 ? " fresh" : ""}`} key={c.id} data-on={c.id === on} onMouseEnter={() => setOn(c.id)}>
                <button type="button" className="main" onClick={() => paste(c)} onFocus={() => setOn(c.id)}>{disk ? <span className="mbadge locked"><Lock size={13} strokeWidth={2.6} /></span> : <Badge clip={c} />}{disk ? <span className="sealed">{sealed(c)}</span> : <span>{c.text}</span>}</button>
                <button type="button" className="act" aria-label={c.pinned ? "Unpin" : "Pin"} onClick={() => setClips(clips.map((x) => (x.id === c.id ? { ...x, pinned: !x.pinned } : x)))}>{c.pinned ? <PinOff size={13} /> : <Pin size={13} />}</button>
                <button type="button" className="act" aria-label="Delete" onClick={() => setClips(clips.filter((x) => x.id !== c.id))}><Trash2 size={13} /></button>
                {c.pinned && <span className="pinned"><Pin size={12} fill="currentColor" /></span>}
                {i < 9 && <span className="mkey">⌘{i + 1}</span>}
              </div>
            ))}
            {!list.length && <p className="mempty">{query ? "No results" : clips.length ? `No ${filter.toLowerCase()} clips` : "Nothing copied yet"}</p>}
          </div>
          <div className="mfoot"><span role="status">{note || (last ? `Pasted: ${last.clip.text}` : `${clips.length} clips, encrypted`)}</span>
            <span className="mkey">↩</span><span>paste</span></div>
        </div>
      )}
    </div>
    <Below>
      <div className="tryit">
        <p>Copy any text on this page and it appears in ClipoMac.</p>
        <div className="shows">{Object.entries(show).map(([label, go]) => <button type="button" className="btn plain small" key={label} onClick={go}>{label}</button>)}</div>
      </div>
      {toast && <a className="toast" href="#top" onClick={() => setToast(false)}>ClipoMac caught that. See it in the panel</a>}
    </Below>
    </>
  );
}

/** Puts the controls under the artwork instead of on it. */
function Below({ children }: { children: React.ReactNode }) {
  const [spot, setSpot] = useState<Element | null>(null);
  useEffect(() => setSpot(document.getElementById("below-stage")), []);
  return spot ? createPortal(children, spot) : null;
}
