"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<"" | "Copied" | "Couldn’t copy">("");
  return (
    <button type="button" className="btn plain" onClick={async () => {
      try { await navigator.clipboard.writeText(new URL(url, location.href).href); setState("Copied"); }
      catch { setState("Couldn’t copy"); }
      setTimeout(() => setState(""), 1800);
    }}>{state === "Copied" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}<span role="status">{state || "Copy link"}</span></button>
  );
}
