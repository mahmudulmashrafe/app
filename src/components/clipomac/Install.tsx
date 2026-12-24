"use client";
import { useRef, useState } from "react";
import { Play } from "lucide-react";

// Start times match public/install/install.mp4.
const STEPS = [
  { at: 2.7, title: "Open the download", text: "Double-click ClipoMac.dmg, then double-click Install ClipoMac." },
  { at: 6.9, title: "If macOS blocks it, click Done", text: "macOS shows this because Apple hasn’t checked ClipoMac yet. If you don’t see it, skip to step 4." },
  { at: 10.5, title: "Click Open Anyway", text: "Open System Settings, then Privacy & Security, and scroll down to Security. Confirm with Touch ID or your password." },
  { at: 18.9, title: "Click Continue", text: "The setup assistant opens and shows what ClipoMac does." },
  { at: 22.6, title: "Click Install", text: "The settings are already chosen for you. Change them here if you like." },
  { at: 31.6, title: "Click Open ClipoMac", text: "The paperclip appears in your menu bar. Press ⇧⌘V to open it any time." },
];

export function ClipoInstall() {
  const video = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(-1);
  const [started, setStarted] = useState(false);
  const play = (at: number, scroll = false) => {
    const v = video.current!;
    const go = () => { v.currentTime = at; v.play().catch(() => {}); };
    if (v.readyState) go(); else { v.addEventListener("loadedmetadata", go, { once: true }); v.load(); }
    setStarted(true);
    if (scroll) v.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section className="sec install" id="install">
      <h2>How to install</h2>
      <div className="film">
        <video ref={video} src="/install/install.mp4" poster="/install/poster.webp" width={1440} height={900} preload="none" muted playsInline controls={started}
          aria-label="Installing ClipoMac in six steps. The same steps are written below."
          onPlay={() => setStarted(true)}
          onTimeUpdate={(e) => { const t = e.currentTarget.currentTime; setNow(t >= 36.3 ? -1 : STEPS.findLastIndex((s) => t >= s.at - 0.05)); }} />
        {!started && <button type="button" className="playbig" onClick={() => play(0)}><span><Play size={30} fill="currentColor" aria-hidden /></span><b>Watch the install, 44 seconds</b></button>}
      </div>
      <ol className="guide">
        {STEPS.map((s, i) => (
          <li key={s.at} data-now={i === now}>
            <button type="button" onClick={() => play(s.at, true)} aria-label={`Play step ${i + 1} in the video`}>
              <img src={`/install/step-${i + 1}.webp`} alt="" width={1200} height={750} loading="lazy" decoding="async" />
              <span className="cue"><Play size={14} fill="currentColor" aria-hidden /> Play this step</span>
            </button>
            <h3><span className="num">{i + 1}</span>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
