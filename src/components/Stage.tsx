import type { CSSProperties, ReactNode } from "react";
import type { App } from "@/lib/types";
import { AppIcon } from "./AppIcon";
import { StageFrame } from "./StageFrame";

/** Wallpaper drawn from the app's color, so every app looks different without extra work. */
export function Dunes() {
  return (
    <svg className="dunes" viewBox="0 0 800 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="d0" d="M0 0h800v560H0z" />
      <path className="d1" d="M0 250C150 170 270 180 400 245S660 300 800 190V560H0z" />
      <path className="d2" d="M0 350c120-20 230-90 370-55s230 110 430 25V560H0z" />
      <path className="d3" d="M0 420c180 60 270-30 430-20s250 80 370 30V560H0z" />
      <path className="d4" d="M0 520c130-60 260-50 390-15s280 20 410-35V560H0z" />
    </svg>
  );
}

export function Stage({ app, children }: { app: App; children?: ReactNode }) {
  const style = { "--app": app.color } as CSSProperties;
  if (children) return <StageFrame className="stage" style={style}><Dunes />{children}</StageFrame>;
  return (
    <StageFrame className="stage art" style={style}><Dunes />
      {app.screenshots[0] ? <img className="shot" src={app.screenshots[0]} alt={`${app.name} on screen`} /> : <AppIcon app={app} />}
    </StageFrame>
  );
}
