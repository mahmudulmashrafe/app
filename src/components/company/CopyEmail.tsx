"use client";
import { useState } from "react";
import { EMAIL } from "@/lib/company";

export function CopyEmail() {
  const [said, setSaid] = useState("");
  return (
    <p className="copyemail">
      <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      <button className="btn plain small" type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(EMAIL); setSaid("Copied"); } catch { setSaid("Select the address to copy it"); }
        setTimeout(() => setSaid(""), 2500);
      }}>Copy address</button>
      <span role="status">{said}</span>
    </p>
  );
}
