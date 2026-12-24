"use client";
import { useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import type { AppFile } from "@/lib/types";
import { platform } from "@/lib/format";

export function Download({ files, facts, hasSteps }: { files: AppFile[]; facts: string; hasSteps: boolean }) {
  const [started, setStarted] = useState("");
  const labels = files.map(platform);
  return (
    <div className="get">
      <div className="dls">
        {files.map((f, i) => {
          const unique = labels[i] && labels.filter((l) => l === labels[i]).length === 1;
          return (
            <a key={f.url} className={`btn big${i ? " plain" : ""}`} href={f.url} onClick={() => setStarted(f.name)}>
              <ArrowDownToLine size={19} strokeWidth={2.2} aria-hidden />
              {files.length > 1 && !unique ? f.name : labels[i] ? `Download for ${labels[i]}` : "Download"}
            </a>
          );
        })}
      </div>
      {facts && <p className="facts">{facts}</p>}
      <p className="started" role="status">
        {started && <>{started} is downloading. {hasSteps && <a href="#install">See how to install it</a>}</>}
      </p>
    </div>
  );
}
