"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Globe, Mail, Maximize2, Minus, Music, Pause, Play, SkipBack, SkipForward, StickyNote, X } from "lucide-react";

type Kind = "web" | "notes" | "mail" | "music" | "calendar";
type Win = { id: string; title: string; hue: number; minimized?: boolean; filled?: boolean };
type App = { name: string; kind: Kind; color: string; windows: Win[] };
type Card = { app: App; win: Win; n: number };

// Everything here is made up. Apps and their windows are ordered by last use, as in TaboMac.
const START: App[] = [
  { name: "Browser", kind: "web", color: "#2f7cf6", windows: [{ id: "trip", title: "Trip ideas", hue: 200 }, { id: "food", title: "Dinner recipes", hue: 18 }] },
  { name: "Notes", kind: "notes", color: "#e9a400", windows: [{ id: "shop", title: "Shopping list", hue: 45 }] },
  { name: "Mail", kind: "mail", color: "#0a93c9", windows: [{ id: "inbox", title: "Inbox", hue: 210 }, { id: "draft", title: "Reply to Nadia", hue: 210, minimized: true }] },
  { name: "Music", kind: "music", color: "#e5365f", windows: [{ id: "mix", title: "Evening mix", hue: 330 }] },
];
const CALENDAR: App = { name: "Calendar", kind: "calendar", color: "#e2483d", windows: [] };
const DOCK = [...START, CALENDAR];
const ICONS = { web: Globe, notes: StickyNote, mail: Mail, music: Music, calendar: CalendarDays };
const TRACKS = [["Paper Lanterns", "The Quiet Hours"], ["River Road", "Mina Sol"], ["Late Train Home", "North Pier"]];
const DAYS: Record<number, [string, string, string][]> = {
  [-1]: [["10:00", "Dentist", "#2f7cf6"]],
  0: [["09:30", "Team catch-up", "#2f7cf6"], ["13:00", "Lunch with Nadia", "#28a745"], ["18:15", "Football", "#e9a400"]],
  1: [["all day", "Rafi's birthday", "#e5365f"], ["11:00", "Bank", "#2f7cf6"]],
};
const NEAR: Record<number, string> = { [-1]: "Yesterday", 0: "Today", 1: "Tomorrow" };
const dayName = (d: number) => NEAR[d] ?? new Date(Date.now() + d * 864e5).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

function Icon({ app }: { app: App }) {
  const I = ICONS[app.kind];
  return <span className="tbicon" style={{ background: app.color }}><I strokeWidth={2.2} aria-hidden /></span>;
}

/** A small drawing of a window. It scales with the box it is put in. */
function Picture({ app, win }: { app: App; win: Win }) {
  return (
    <span className="tbwin" style={{ "--h": win.hue } as CSSProperties}><span className={`tbart ${app.kind}`}>
      <span className="tbbar"><i /><i /><i /><b>{win.title}</b></span>
      <span className="tbbody">{app.kind === "web" ? <><u /><s /><s /><s /></> : app.kind === "music" ? <><u /><span><s /><s /><s /><s /></span></> : <><s /><s /><s /><s /><s /></>}</span>
    </span></span>
  );
}

/** TaboMac's switcher and Dock previews, rebuilt for the page from SwitcherView.swift and DockPanelView.swift. */
export function TaboDemo() {
  const [apps, setApps] = useState(START);
  const [view, setView] = useState<"switcher" | Kind | null>("switcher");
  const [at, setAt] = useState(1);
  const [said, setSaid] = useState("");
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [day, setDay] = useState(0);
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cards: Card[] = apps.flatMap((app) => app.windows.map((win, n) => ({ app, win, n })));
  const on = Math.min(at, cards.length - 1);
  const front = cards.find((c) => !c.win.minimized);
  const open = view === "switcher";

  const start = useCallback(() => { setAt(1); setSaid(""); setView("switcher"); }, []);
  const patch = (id: string, change: Partial<Win>) => setApps((list) => list.map((a) => ({ ...a, windows: a.windows.map((w) => (w.id === id ? { ...w, ...change } : w)) })));
  const go = ({ app, win }: Card) => {
    setApps((list) => [{ ...app, windows: [{ ...win, minimized: false }, ...app.windows.filter((w) => w.id !== win.id)] }, ...list.filter((a) => a.name !== app.name)]);
    setView(null);
    setSaid(`You're in ${app.name}, ${win.title}`);
  };
  const close = ({ app, win }: Card) => {
    const last = app.windows.length === 1;
    setApps((list) => list.map((a) => (a.name === app.name ? { ...a, windows: a.windows.filter((w) => w.id !== win.id) } : a)).filter((a) => a.windows.length));
    if (last && view === app.kind) setView(null);
    setSaid(last ? `That was the last window, so ${app.name} quit` : `Closed ${win.title}`);
  };
  const minimize = ({ win }: Card) => { patch(win.id, { minimized: !win.minimized }); setSaid(`${win.title} is ${win.minimized ? "back" : "minimized"}`); };
  const fill = ({ win }: Card) => { patch(win.id, { filled: !win.filled, minimized: false }); setSaid(win.filled ? `${win.title} is back to its old size` : `${win.title} fills the screen`); };
  const reset = () => { setApps(START); start(); };

  const act = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    // The real keys work here too, unless TaboMac or Windows takes them first.
    act.current = (e) => {
      if (e.type === "keyup") { if (e.key === "Alt" && open && cards[on]) go(cards[on]); return; }
      if (e.key === "Escape") return setView(null);
      if (!e.altKey || !cards.length) return;
      const does = { KeyW: close, KeyM: minimize, KeyF: fill }[e.code];
      if (e.key === "Tab") { e.preventDefault(); if (open) setAt((on + (e.shiftKey ? cards.length - 1 : 1)) % cards.length); else start(); }
      else if (does && open) { e.preventDefault(); does(cards[on]); }
    };
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => act.current(e);
    addEventListener("keydown", key); addEventListener("keyup", key);
    return () => { removeEventListener("keydown", key); removeEventListener("keyup", key); clearTimeout(leave.current); };
  }, []);

  // The Dock panel stays while the pointer is on the icon or the panel, and closes soon after.
  const stay = { onPointerEnter: () => clearTimeout(leave.current), onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") leave.current = setTimeout(() => setView((v) => (v === "switcher" ? v : null)), 350); } };
  const buttons = (c: Card) => (
    <span className="tbdots">
      <button type="button" aria-label={`Close ${c.win.title}`} onClick={() => close(c)}><X /></button>
      <button type="button" aria-label={`${c.win.minimized ? "Bring back" : "Minimize"} ${c.win.title}`} onClick={() => minimize(c)}><Minus /></button>
      <button type="button" aria-label={`${c.win.filled ? "Restore" : "Fill the screen with"} ${c.win.title}`} onClick={() => fill(c)}><Maximize2 /></button>
    </span>
  );
  const picture = (c: Card) => <span className="tbpic"><Picture app={c.app} win={c.win} />{c.win.minimized && <span className="tbmin">Minimized</span>}</span>;
  const dock = view && view !== "switcher" ? DOCK.findIndex((a) => a.kind === view) : -1;
  const docked = dock < 0 ? [] : cards.filter((c) => c.app.kind === view);

  return (
    <div className="tb" role="group" aria-label="Try TaboMac">
      <div className="tbdesk">
        {front && <div className="tbfront" key={front.win.id} data-filled={front.win.filled}><Picture app={front.app} win={front.win} /></div>}
        {open && cards.length > 0 && (
          <div className="tbpanel tbcards">
            {cards.map((c, i) => (
              <div key={c.win.id} className="tbcard" data-on={i === on} onPointerEnter={(e) => { if (e.pointerType === "mouse") setAt(i); }}>
                <button type="button" className="tbgo" aria-label={`Switch to ${c.app.name}, ${c.win.title}`} onFocus={() => setAt(i)} onClick={() => go(c)}>
                  <span className="tbhead"><Icon app={c.app} /><span><strong>{c.app.name}{c.app.windows.length > 1 && <em>{c.n + 1} of {c.app.windows.length}</em>}</strong><small>{c.win.title}</small></span></span>
                  {picture(c)}
                </button>
                {i === on && buttons(c)}
              </div>
            ))}
          </div>
        )}
        {dock >= 0 && (
          <div className="tbpanel tbdockpanel" key={view} style={{ "--at": dock, "--wide": docked.length > 1 ? "25rem" : "16rem" } as CSSProperties} {...stay}>
            <strong>{DOCK[dock].name}</strong>
            {view === "music" && (
              <div className="tbrow tbmusic">
                <span className="tbcover" /><span><b>{TRACKS[track][0]}</b><small>{TRACKS[track][1]}</small></span>
                <button type="button" aria-label="Previous track" onClick={() => setTrack((track + TRACKS.length - 1) % TRACKS.length)}><SkipBack /></button>
                <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</button>
                <button type="button" aria-label="Next track" onClick={() => setTrack((track + 1) % TRACKS.length)}><SkipForward /></button>
              </div>
            )}
            {view === "calendar" && (
              <div className="tbday">
                <div className="tbrow">
                  <button type="button" aria-label="Previous day" onClick={() => setDay(day - 1)}><ChevronLeft /></button>
                  <b aria-live="polite">{dayName(day)}</b>
                  <button type="button" aria-label="Next day" onClick={() => setDay(day + 1)}><ChevronRight /></button>
                </div>
                <ul>{(DAYS[day] ?? []).map(([time, name, color]) => <li key={name}><time>{time}</time><i style={{ background: color }} />{name}</li>)}</ul>
                {!DAYS[day] && <p>No events</p>}
              </div>
            )}
            {docked.length > 0 && (
              <div className="tbtiles">{docked.map((c) => (
                <div key={c.win.id} className="tbtile">
                  <button type="button" className="tbgo" aria-label={`Switch to ${c.win.title}`} onClick={() => go(c)}><small>{c.win.title}</small>{picture(c)}</button>
                  {buttons(c)}
                </div>
              ))}</div>
            )}
          </div>
        )}
      </div>
      <div className="tbdock" role="group" aria-label="Dock">
        {DOCK.map((app) => {
          const running = app.kind === "calendar" || apps.some((a) => a.kind === app.kind);
          return (
            <button key={app.name} type="button" disabled={!running} aria-label={`Show ${app.name}`} aria-expanded={view === app.kind} {...stay}
              onPointerEnter={(e) => { clearTimeout(leave.current); if (e.pointerType === "mouse") { setSaid(""); setView(app.kind); } }}
              onClick={() => { clearTimeout(leave.current); setSaid(""); setView(app.kind); }}><Icon app={app} />{running && <i />}</button>
          );
        })}
      </div>
      <div className="tbkeys">
        {!cards.length ? <button type="button" onClick={reset}>Open the windows again</button>
          : open ? <>
            <button type="button" onClick={() => setAt((on + 1) % cards.length)}><kbd>Tab</kbd>Next window</button>
            <button type="button" onClick={() => go(cards[on])}><kbd>⌥</kbd>Let go to switch</button>
          </> : <button type="button" onClick={start}><kbd>⌥</kbd><kbd>Tab</kbd>Open the switcher</button>}
      </div>
      <p className="tbsaid" role="status">{said || <>Or <span className="tbpoint">point at</span><span className="tbtap">tap</span> an app in the Dock</>}</p>
    </div>
  );
}
