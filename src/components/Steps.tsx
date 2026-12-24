"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/** Install steps people can tick off. Their place is kept if they leave to open System Settings. */
export function Steps({ steps, name, slug }: { steps: string[]; name: string; slug: string }) {
  const key = `steps:${slug}`;
  const [done, setDone] = useState(0);
  useEffect(() => { try { setDone(Math.min(steps.length, Number(localStorage.getItem(key)) || 0)); } catch {} }, [key, steps.length]);
  const go = (n: number) => { setDone(n); try { localStorage.setItem(key, String(n)); } catch {} };
  return (
    <>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s} data-state={i < done ? "done" : i === done ? "now" : "next"}>
            <button type="button" aria-pressed={i < done} onClick={() => go(i < done ? i : i + 1)}>
              <span className="num" aria-hidden="true">{i < done ? <Check size={17} strokeWidth={3} /> : i + 1}</span>
              <span>{s}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="stepnote" role="status">
        {done === steps.length ? <>{name} is ready to use. <button type="button" onClick={() => go(0)}>Start over</button></>
          : done ? `${done} of ${steps.length} done` : "Click each step as you finish it."}
      </p>
    </>
  );
}
