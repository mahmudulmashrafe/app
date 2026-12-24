"use client";
import { useState, type KeyboardEvent } from "react";
import { Code, FileText, Hash, Image as Photo, Link2, Mail, Paperclip, Pin, PinOff, Search, Trash2 } from "lucide-react";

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

  const paste = (clip: Clip) => {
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
    <div className="mac">
      <div className="mbar">
        <div className="menus"><b>Notes</b><span>File</span><span>Edit</span><span>View</span></div>
        <div style={{ marginLeft: "auto" }}>
          <button type="button" aria-label="ClipoMac clipboard history" aria-expanded={open} onClick={() => setOpen(!open)}><Paperclip size={15} strokeWidth={2.2} /></button>
          <span>Fri 10:09</span>
        </div>
      </div>
      <div className="mnote">
        <div className="mdots"><i /><i /><i /></div>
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
              <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={keys} placeholder="Search clipboard history" aria-label="Search clipboard history" /></label>
          </div>
          <div className="mchips">{(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((f) =>
            <button type="button" key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}</div>
          <div className="mlist">
            {list.map((c, i) => (
              <div className="mrow" key={c.id} data-on={c.id === on} onMouseEnter={() => setOn(c.id)}>
                <button type="button" className="main" onClick={() => paste(c)} onFocus={() => setOn(c.id)}><Badge clip={c} /><span>{c.text}</span></button>
                <button type="button" className="act" aria-label={c.pinned ? "Unpin" : "Pin"} onClick={() => setClips(clips.map((x) => (x.id === c.id ? { ...x, pinned: !x.pinned } : x)))}>{c.pinned ? <PinOff size={13} /> : <Pin size={13} />}</button>
                <button type="button" className="act" aria-label="Delete" onClick={() => setClips(clips.filter((x) => x.id !== c.id))}><Trash2 size={13} /></button>
                {c.pinned && <span className="pinned"><Pin size={12} fill="currentColor" /></span>}
                {i < 9 && <span className="mkey">⌘{i + 1}</span>}
              </div>
            ))}
            {!list.length && <p className="mempty">{query ? "No results" : clips.length ? `No ${filter.toLowerCase()} clips` : "Nothing copied yet"}</p>}
          </div>
          <div className="mfoot"><span role="status">{last ? `Pasted: ${last.clip.text}` : `${clips.length} clips, encrypted`}</span>
            <span className="mkey">↩</span><span>paste</span></div>
        </div>
      )}
    </div>
  );
}
