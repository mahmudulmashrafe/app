"use client";
import { useState } from "react";
import { ARCS } from "@/lib/company";
import { Mark } from "./Mark";

const VALUES = [
  ["One job each", "An app should do one thing and do it well. ClipoMac remembers what you copy. That's all it does."],
  ["Your data stays with you", "ClipoMac encrypts your history on your own Mac. Nothing in it sends your clips anywhere."],
  ["Small and quick", "ClipoMac is under 2 MB. It waits in the menu bar and opens with one shortcut."],
  ["Nothing hidden", "ClipoMac's source code is on GitHub, so you can read what it does before you install it."],
];

/** The mark at full size. Pointing at an arc or a line of text picks out the other. */
export function Values() {
  const [on, setOn] = useState<number>();
  return (
    <div className="values" onPointerLeave={() => setOn(undefined)}>
      <Mark className="bigmark" on={on} onPick={setOn} />
      <ul>
        {VALUES.map(([name, text], i) => (
          <li key={name} data-dim={on !== undefined && on !== i} onPointerEnter={(e) => { if (e.pointerType !== "touch") setOn(i); }}>
            <span className="arcdot" style={{ borderColor: ARCS[i] }} aria-hidden="true" />
            <div><h3>{name}</h3><p>{text}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
