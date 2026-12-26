"use client";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Globe, Mail, Music, StickyNote } from "lucide-react";

type Kind = "web" | "notes" | "mail" | "music";
type Win = { id: string; title: string; hue: number; minimized?: boolean };
type App = { name: string; kind: Kind; color: string; windows: Win[] };

// Made-up windows. Each list is ordered by last use, as in the app.
const START: App[] = [
  { name: "Browser", kind: "web", color: "#2f7cf6", windows: [{ id: "trip", title: "Trip ideas", hue: 200 }, { id: "food", title: "Dinner recipes", hue: 18, minimized: true }, { id: "bike", title: "Used bikes", hue: 140 }] },
  { name: "Notes", kind: "notes", color: "#e9a400", windows: [{ id: "shop", title: "Shopping list", hue: 45 }] },
  { name: "Mail", kind: "mail", color: "#0a93c9", windows: [{ id: "inbox", title: "Inbox", hue: 210 }, { id: "draft", title: "Reply to Nadia", hue: 210 }] },
  { name: "Music", kind: "music", color: "#e5365f", windows: [{ id: "mix", title: "Evening mix", hue: 330 }] },
];
const ICONS = { web: Globe, notes: StickyNote, mail: Mail, music: Music };

function Icon({ app }: { app: App }) {
  const I = ICONS[app.kind];
  return <span className="tbicon" style={{ background: app.color }}><I strokeWidth={2.2} /></span>;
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

/** TaboMac's switcher, rebuilt for the page from SwitcherView.swift. */
export function TaboDemo() {
  const [apps, setApps] = useState(START);
  const [open, setOpen] = useState(true);
  const [at, setAt] = useState<[number, number]>([1, 0]);
  const front = apps[0];

  const start = useCallback(() => { setAt([1, 0]); setOpen(true); }, []);
  const nextApp = useCallback((by = 1) => setAt(([a]) => [(a + by + apps.length) % apps.length, 0]), [apps.length]);
  const nextWindow = () => setAt(([a, w]) => [a, (w + 1) % apps[a].windows.length]);
  const go = useCallback((a: number, w: number) => {
    setApps((list) => {
      const app = list[a], win = { ...app.windows[w], minimized: false };
      return [{ ...app, windows: [win, ...app.windows.filter((x) => x.id !== win.id)] }, ...list.filter((x) => x !== app)];
    });
    setOpen(false);
  }, []);

  useEffect(() => {
    // The real shortcut works here too, unless TaboMac or Windows takes it first.
    const down = (e: KeyboardEvent) => {
      if (e.key === "Tab" && e.altKey) { e.preventDefault(); if (open) nextApp(e.shiftKey ? -1 : 1); else start(); }
      else if (e.key === "Escape" && open) setOpen(false);
    };
    const up = (e: KeyboardEvent) => { if (e.key === "Alt" && open) go(...at); };
    addEventListener("keydown", down); addEventListener("keyup", up);
    return () => { removeEventListener("keydown", down); removeEventListener("keyup", up); };
  }, [open, at, start, nextApp, go]);

  const chosen = apps[at[0]];
  return (
    <div className="tb" role="group" aria-label="Try TaboMac's window switcher">
      <div className="tbdesk">
        <div className="tbfront" key={front.windows[0].id}><Picture app={front} win={front.windows[0]} /></div>
        {open && (
          <div className="tbpanel">
            <div className="tbcards">
              {apps.map((app, a) => {
                const on = a === at[0], several = app.windows.length > 1, shown = app.windows[on ? at[1] : 0];
                return (
                  <div key={app.name} className="tbcard" data-on={on} data-one={!several}>
                    <div className="tbhead"><Icon app={app} /><span><strong>{app.name}{several && <em>{app.windows.length} windows</em>}</strong><small>{shown.title}</small></span></div>
                    <div className="tbwins">
                      {app.windows.map((win, w) => (
                        <button key={win.id} type="button" data-on={on && several && w === at[1]} aria-label={`Switch to ${app.name}, ${win.title}`}
                          onPointerEnter={(e) => { if (e.pointerType === "mouse") setAt([a, w]); }} onFocus={() => setAt([a, w])} onClick={() => go(a, w)}>
                          <Picture app={app} win={win} />
                          {on && several && <kbd>{w + 1}</kbd>}
                          {win.minimized && <span className="tbmin">{w ? "–" : "Minimized"}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="tbkeys">
        {open ? <>
          <button type="button" onClick={() => nextApp()}><kbd>Tab</kbd>Next app</button>
          <button type="button" onClick={nextWindow} disabled={chosen.windows.length < 2}><kbd>↓</kbd>Next window</button>
          <button type="button" onClick={() => go(...at)}><kbd>⌥</kbd>Let go to switch</button>
        </> : <button type="button" onClick={start}><kbd>⌥</kbd><kbd>Tab</kbd>Open the switcher</button>}
      </div>
      <p className="tbsaid" role="status">{open ? "" : `You're in ${front.name}, ${front.windows[0].title}`}</p>
    </div>
  );
}
