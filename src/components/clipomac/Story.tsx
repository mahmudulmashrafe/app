"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pin } from "lucide-react";
import { Badge, kindOf, sealed, type Clip, type Kind } from "./clips";

const Pic = ({ name, show = true, alt = "" }: { name: string; show?: boolean; alt?: string }) =>
  <img className="pic" data-show={show} src={`/scene/${name}.webp`} alt={alt} loading="lazy" decoding="async" width={1200} height={900} />;

const Row = ({ clip, locked, gone, end }: { clip: Omit<Clip, "id">; locked?: string; gone?: boolean; end?: ReactNode }) =>
  <div className="grow" data-gone={gone}><Badge clip={clip} locked={Boolean(locked)} /><span className={locked ? "sealed" : ""}>{locked || clip.text}</span>{end}</div>;

const SECRETS: Omit<Clip, "id">[] = [
  { kind: "text", text: "Flight BG 147, seat 12A" }, { kind: "email", text: "rent@example.com" }, { kind: "number", text: "4,500.00" },
];
function Vault() {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  // Letters settle from left to right when the lock changes.
  useEffect(() => {
    setTick(0);
    const t = setInterval(() => setTick((n) => (n >= 12 ? (clearInterval(t), n) : n + 1)), 34);
    return () => clearInterval(t);
  }, [open]);
  const text = (real: string, i: number) => {
    const code = sealed(i + 7, 28), at = Math.round((tick / 12) * 28);
    return open ? (tick >= 12 ? "" : real.slice(0, at) + code.slice(at)) : code.slice(0, at) + sealed(i + tick * 31, 28).slice(at);
  };
  return (
    <figure className="act-lock wide">
      <button type="button" className="frame" aria-pressed={open} onClick={() => setOpen(!open)} aria-label={open ? "Lock the history" : "Unlock the history"}>
        <Pic name="lock-shut" alt="A black padlock standing in a desert at dusk" /><Pic name="lock-open" show={open} />
        <span className="glass">{SECRETS.map((c, i) => <Row key={c.text} clip={c} locked={text(c.text, i)} />)}</span>
        <span className="cue">{open ? "Lock it" : "Unlock it"}</span>
      </button>
      <figcaption><h3>Locked until you open it</h3><p>Every clip is sealed with AES-256-GCM. The key stays in your macOS Keychain, so the files on disk are unreadable.</p></figcaption>
    </figure>
  );
}

function Keys() {
  const [down, setDown] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const press = () => { setDown(true); setOpen((o) => !o); setTimeout(() => setDown(false), 260); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") || e.repeat) return;
      const r = box.current!.getBoundingClientRect();
      if (r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2) { e.preventDefault(); press(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <figure className="act-keys" ref={box}>
      <button type="button" className="frame" onClick={press} aria-label="Press Shift, Command, V">
        <Pic name="keys-up" alt="Three keyboard keys in the sand: Shift, Command and V" /><Pic name="keys-down" show={down} />
        <span className="glass menu" data-open={open}><Row clip={{ kind: "text", text: "Your last copy" }} end={<kbd>⌘1</kbd>} /><Row clip={{ kind: "link", text: "The one before" }} end={<kbd>⌘2</kbd>} /></span>
        <span className="cue">Press ⇧⌘V</span>
      </button>
      <figcaption><h3>Three keys away</h3><p>Open it from any app, move with the arrows and pick with Return. No mouse needed.</p></figcaption>
    </figure>
  );
}

function Pinned() {
  const [cleared, setCleared] = useState(false);
  return (
    <figure className="act-pin">
      <button type="button" className="frame" aria-pressed={cleared} onClick={() => setCleared(!cleared)}>
        <Pic name="pin" alt="A red pin holding a stack of paper notes" />
        <span className="glass">
          <Row gone={cleared} clip={{ kind: "text", text: "Lunch at 1?" }} />
          <Row clip={{ kind: "text", text: "Office address" }} end={<Pin size={13} fill="currentColor" className="orange" />} />
          <Row gone={cleared} clip={{ kind: "number", text: "4417" }} />
        </span>
        <span className="cue">{cleared ? "Bring them back" : "Clear old clips"}</span>
      </button>
      <figcaption><h3>Pin what you reuse</h3><p>Old clips clear out after 1, 7, 30 or 90 days. Pinned ones always stay.</p></figcaption>
    </figure>
  );
}

function Secret() {
  const [run, setRun] = useState(0);
  return (
    <figure className="act-dots wide">
      <button type="button" className="frame" onClick={() => setRun(run + 1)}>
        <Pic name="dots" alt="Five black glass spheres in a row, like a hidden password" />
        <span className="glass"><Row clip={{ kind: "text", text: "Notes for Sunday" }} />{run > 0 && <span className="bounce" key={run}><Row clip={{ kind: "text", text: "•••••••••••" }} /></span>}<small role="status">{run ? "Password copied. Not saved." : "1 clip saved"}</small></span>
        <span className="cue">Copy a password</span>
      </button>
      <figcaption><h3>Passwords never get in</h3><p>Items your password manager marks as concealed are skipped. You can also pause ClipoMac at any time.</p></figcaption>
    </figure>
  );
}

const KINDS: { kind: Kind; img: string; label: string; try: string }[] = [
  { kind: "text", img: "text", label: "Text", try: "See you at the station" }, { kind: "link", img: "link", label: "Link", try: "https://github.com" },
  { kind: "email", img: "mail", label: "Email", try: "hello@example.com" }, { kind: "number", img: "number", label: "Number", try: "1,250.75" },
  { kind: "code", img: "code", label: "Code", try: "const x = () => { return 1 }" }, { kind: "color", img: "color", label: "Color", try: "#7C3AED" },
];
function Guess() {
  const [value, setValue] = useState("");
  const kind = value.trim() ? kindOf(value.trim()) : null;
  return (
    <section className="guess">
      <h2>It knows what you copied</h2>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Type or paste anything" aria-label="Type or paste anything" spellCheck={false} autoComplete="off" />
      <div className="kinds" data-any={Boolean(kind)}>{KINDS.map((k) => (
        <button type="button" key={k.kind} data-on={k.kind === kind} onClick={() => setValue(k.try)}><img src={`/scene/tile-${k.img}.webp`} alt="" loading="lazy" width={460} height={460} /><span>{k.label}</span></button>
      ))}</div>
      <p className="sr" role="status">{kind && `That is ${KINDS.find((k) => k.kind === kind)!.label.toLowerCase()}`}</p>
    </section>
  );
}

export function ClipoStory() {
  return <div className="wrap"><Guess /><div className="bento"><Vault /><Keys /><Pinned /><Secret /></div></div>;
}
