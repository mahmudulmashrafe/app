"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { Paperclip, Pin, PinOff, Search, Trash2, X } from "lucide-react";
import { Scene } from "@/components/Scene";
import { Badge, kindOf, type Clip, type Kind } from "./clips";

const CLIPS: Clip[] = [
  { id: 1, kind: "text", text: "Pick up the parcel after 5, gate 2" },
  { id: 2, kind: "link", text: "https://github.com/mahmudulmashrafe/ClipoMac" },
  { id: 3, kind: "email", text: "hello@example.com", pinned: true },
  { id: 4, kind: "file", text: "Project plan.pdf" },
  { id: 5, kind: "text", text: "Office Wi-Fi is on the back of the door" },
];
// Floating in the sky. x and y are percentages of the picture.
const TILES: { kind: Kind; img: string; label: string; text: string; x: number; y: number; size: number; depth: number }[] = [
  { kind: "text", img: "text", label: "Text", text: "Thanks! I’ll send the final version tonight.", x: 33.5, y: 46, size: 8.2, depth: 34 },
  { kind: "link", img: "link", label: "Link", text: "https://mahmudulmashrafe.com", x: 60.5, y: 14, size: 6.6, depth: 24 },
  { kind: "image", img: "image", label: "Image", text: "Image  1440 × 900", x: 63, y: 60, size: 8.8, depth: 44 },
  { kind: "code", img: "code", label: "Code", text: "const total = items.map(i => i.price)", x: 34, y: 71, size: 7.6, depth: 40 },
  { kind: "number", img: "number", label: "Number", text: "12,450.00", x: 49, y: 11, size: 4.8, depth: 18 },
  { kind: "color", img: "color", label: "Color", text: "#F59E0B", x: 48.5, y: 82, size: 6, depth: 52 },
];
const FILTERS = {
  All: () => true,
  Text: (c: Clip) => c.kind !== "image" && c.kind !== "file",
  Images: (c: Clip) => c.kind === "image",
  Files: (c: Clip) => c.kind === "file",
  Pinned: (c: Clip) => Boolean(c.pinned),
};
const SPOTS = [[27, 55], [45, 45], [37, 84], [53, 70], [41, 62], [55, 30]];
type Card = { key: number; clip: Clip; x: number; y: number; r: number };

/** Moves an element with the pointer. Calls `tap` instead when it was only pressed. */
function useDrag(tap?: (el: HTMLElement) => void, drop?: (el: HTMLElement) => void) {
  return {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => {
      if (e.button || (e.target as Element).closest("[data-nodrag]")) return;
      const el = e.currentTarget;
      const ox = Number(el.dataset.x || 0), oy = Number(el.dataset.y || 0), sx = e.clientX, sy = e.clientY;
      let moved = false;
      el.setPointerCapture(e.pointerId);
      const move = (m: PointerEvent) => {
        const x = m.clientX - sx, y = m.clientY - sy;
        if (!moved && Math.hypot(x, y) < 6) return;
        moved = true;
        el.dataset.drag = "true";
        el.dataset.x = String(ox + x); el.dataset.y = String(oy + y);
        el.style.translate = `${ox + x}px ${oy + y}px`;
      };
      const end = (u: PointerEvent) => {
        el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end);
        delete el.dataset.drag;
        if (u.type === "pointerup") (moved ? drop : tap)?.(el);
      };
      el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    },
  };
}

export function ClipoHero({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const [clips, setClips] = useState(CLIPS);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<keyof typeof FILTERS>("All");
  const [on, setOn] = useState(1);
  const [cards, setCards] = useState<Card[]>([]);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef(100);
  const list = clips.filter(FILTERS[filter]).filter((c) => c.text.toLowerCase().includes(query.trim().toLowerCase()));

  const add = useCallback((text: string, kind: Kind, from: string) => {
    const id = next.current++;
    // As in the app: copying the same thing again moves it up, it isn't added twice.
    setClips((c) => [{ id, text, kind, pinned: c.find((x) => x.text === text)?.pinned }, ...c.filter((x) => x.text !== text)].slice(0, 30));
    setOn(id); setQuery(""); setFilter("All"); setOpen(true); setNote(from);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // What a visitor copies on this page goes into the panel. It never leaves their browser.
    const copied = () => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
      const text = (getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
      if (!text) return;
      add(text, kindOf(text), "Copied from this page");
      if ((panel.current?.getBoundingClientRect().bottom ?? 0) < 120) { setToast(true); clearTimeout(timer); timer = setTimeout(() => setToast(false), 5000); }
    };
    const shortcut = (e: globalThis.KeyboardEvent) => {
      if (e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v" && scrollY < innerHeight * 0.6) { e.preventDefault(); setOpen((o) => !o); }
    };
    document.addEventListener("copy", copied);
    addEventListener("keydown", shortcut);
    return () => { document.removeEventListener("copy", copied); removeEventListener("keydown", shortcut); clearTimeout(timer); };
  }, [add]);

  /** The tile flies into the panel, then grows back in the sky. */
  const collect = async (el: HTMLElement) => {
    const t = TILES[Number(el.dataset.i)];
    if (el.dataset.busy) return;
    el.dataset.busy = "true";
    const target = panel.current;
    if (target && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
      const dx = b.left + 30 - (a.left + a.width / 2), dy = b.top + 100 - (a.top + a.height / 2);
      await el.animate([{ transform: "none" }, { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 70}px) scale(1.12) rotate(-8deg)`, offset: 0.4 }, { transform: `translate(${dx}px, ${dy}px) scale(.16) rotate(12deg)`, opacity: 0.6 }],
        { duration: 620, easing: "cubic-bezier(.45,0,.3,1)" }).finished.catch(() => {});
      delete el.dataset.x; delete el.dataset.y; el.style.translate = "";
      el.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 600, delay: 250, fill: "backwards", easing: "cubic-bezier(.2,1.5,.4,1)" });
    }
    add(t.text, t.kind, `${t.label} copied`);
    delete el.dataset.busy;
  };
  const tile = useDrag(collect, (el) => {
    const a = el.getBoundingClientRect(), b = panel.current?.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
    if (b && x > b.left && x < b.right && y > b.top && y < b.bottom) collect(el);
  });
  const cardDrag = useDrag();

  const paste = (clip: Clip) => {
    const key = next.current++;
    setCards((c) => [...c, { key, clip, x: SPOTS[key % 6][0], y: SPOTS[key % 6][1], r: ((key * 29) % 13) - 6 }].slice(-6));
    setClips((c) => [clip, ...c.filter((x) => x.id !== clip.id)]);
    setOn(clip.id); setNote("Pasted. Drag it anywhere");
  };
  const keys = (e: KeyboardEvent) => {
    const at = list.findIndex((c) => c.id === on);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const to = list[Math.max(0, Math.min(list.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))];
      if (to) setOn(to.id);
    } else if (e.key === "Enter") { e.preventDefault(); const c = list[at] ?? list[0]; if (c) paste(c); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <Scene ground="clip" className="hero clipo">
      <div className="sky">
        {TILES.map((t, i) => (
          <button key={t.kind} type="button" className="tile" data-i={i} aria-label={`Copy the ${t.label.toLowerCase()} tile`} {...tile}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); collect(e.currentTarget); } }}
            style={{ left: `${t.x}%`, top: `${t.y}%`, "--s": t.size, "--d": t.depth, "--i": i } as CSSProperties}>
            <img src={`/scene/tile-${t.img}.webp`} alt="" draggable={false} width={460} height={460} />
          </button>
        ))}
        {cards.map((c) => (
          <div key={c.key} className="card" {...cardDrag} style={{ left: `${c.x}%`, top: `${c.y}%`, "--r": `${c.r}deg` } as CSSProperties}>
            {c.clip.kind === "image" ? <i className="mpic" /> : <span>{c.clip.kind === "color" && <i className="dot" style={{ background: c.clip.text }} />}{c.clip.text}</span>}
            <button type="button" data-nodrag aria-label="Remove" onClick={() => setCards((x) => x.filter((y) => y.key !== c.key))}><X size={14} /></button>
          </div>
        ))}
      </div>
      <div className="wrap over">
        <div className="say">{children}</div>
        <div className="mac">
          <button type="button" className="mtoggle" aria-expanded={open} onClick={() => setOpen(!open)}><Paperclip size={16} strokeWidth={2.4} aria-hidden />{open ? "Close" : "Open"} ClipoMac</button>
          {open && (
            <div className="mpanel" role="group" aria-label="ClipoMac demo" ref={panel}>
              <div className="mhead"><label className="msearch"><Search size={13} strokeWidth={2.2} aria-hidden />
                <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={keys} placeholder="Search clipboard history" aria-label="Search clipboard history" /></label></div>
              <div className="mchips">{(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((f) =>
                <button type="button" key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}</div>
              <div className="mlist">
                {list.map((c, i) => (
                  <div className={`mrow${c.id >= 100 ? " fresh" : ""}`} key={c.id} data-on={c.id === on} onMouseEnter={() => setOn(c.id)}>
                    <button type="button" className="main" onClick={() => paste(c)} onFocus={() => setOn(c.id)}><Badge clip={c} /><span>{c.text}</span></button>
                    <button type="button" className="act" aria-label={c.pinned ? "Unpin" : "Pin"} onClick={() => setClips(clips.map((x) => (x.id === c.id ? { ...x, pinned: !x.pinned } : x)))}>{c.pinned ? <PinOff size={13} /> : <Pin size={13} />}</button>
                    <button type="button" className="act" aria-label="Delete" onClick={() => setClips(clips.filter((x) => x.id !== c.id))}><Trash2 size={13} /></button>
                    {c.pinned && <span className="pinned"><Pin size={12} fill="currentColor" /></span>}
                    {i < 9 && <span className="mkey">⌘{i + 1}</span>}
                  </div>
                ))}
                {!list.length && <p className="mempty">{query ? "No results" : clips.length ? `No ${filter.toLowerCase()} clips` : "Nothing copied yet"}</p>}
              </div>
              <div className="mfoot"><span role="status">{note || `${clips.length} clips, encrypted`}</span><span className="mkey">↩</span><span>paste</span></div>
            </div>
          )}
        </div>
      </div>
      <p className="hint2"><span>Click a floating clip to copy it. Click one in the list to paste it.</span></p>
      {toast && <a className="toast" href="#top" onClick={() => setToast(false)}>ClipoMac caught that. See it in the panel</a>}
    </Scene>
  );
}
