import type { CSSProperties } from "react";
import { headers } from "next/headers";
import { ArrowDownToLine } from "lucide-react";
import { CopyLink } from "@/components/CopyLink";
import { AppIcon } from "@/components/AppIcon";
import { Scene } from "@/components/Scene";
import { TopBar } from "@/components/TopBar";
import { ThemeButton } from "@/components/ThemeButton";
import { getCatalog, getVersions } from "@/lib/github";
import { displayHost, siteUrl } from "@/lib/hosts";
import { platform } from "@/lib/format";

// ClipoMac's floating clips: picture, x%, y%, size, depth.
const TILES = [["text", 31, 30, 8, 34], ["link", 66, 20, 6.5, 24], ["image", 72, 48, 9.5, 46], ["code", 85, 32, 7, 40], ["number", 52, 13, 4.5, 16]] as const;

export default async function Home() {
  const host = (await headers()).get("host");
  const visible = (await getCatalog()).apps.filter((a) => !a.hidden);
  const apps = await Promise.all(visible.map(async (app) => ({ app, files: (await getVersions(app))[0]?.files ?? [] })));
  return (
    <>
      <TopBar>
        <a className="brand" href="https://mahmudulmashrafe.com">Mahmudul Mashrafe</a>
        <nav className="nav"><a href="https://github.com/mahmudulmashrafe">GitHub</a><ThemeButton /></nav>
      </TopBar>
      <main>
        {apps.length ? (
          <ul className="worlds">
            {apps.map(({ app, files }, i) => {
              const url = siteUrl(app.slug, host);
              const p = files[0] && platform(files[0]);
              const special = app.slug === "clipomac";
              return (
                <li key={app.slug}>
                  <Scene ground={special ? "clip" : "bare"} tint={special ? undefined : app.color} className="world">
                    <a className="hit" href={url} aria-hidden="true" tabIndex={-1} />
                    {i === 0 && <h1 className="wrap">Apps I make</h1>}
                    {special ? TILES.map(([name, x, y, size, d]) => <img key={name} className="tile" src={`/scene/tile-${name}.webp`} alt="" style={{ left: `${x}%`, top: `${y}%`, "--s": size, "--d": d, "--i": d } as CSSProperties} />)
                      : app.screenshots[0] && <div className="show"><img className="shot" src={app.screenshots[0]} alt="" /></div>}
                    <div className="wrap info">
                      <h2><AppIcon app={app} /><a href={url}>{app.name}</a></h2>
                      <div className="go">
                        {files.length > 0 && <a className="btn big" href={files.length === 1 ? files[0].url : url}><ArrowDownToLine size={19} strokeWidth={2.2} aria-hidden />{files.length === 1 && p ? `Download for ${p}` : "Download"}</a>}
                        <CopyLink url={url} />
                      </div>
                      <p>{app.tagline}</p>
                      <a className="host" href={url}>{displayHost(app)}</a>
                    </div>
                  </Scene>
                </li>
              );
            })}
          </ul>
        ) : <div className="lone"><h1>Apps I make</h1><p>No apps here yet. Check back soon.</p></div>}
      </main>
      <footer className="foot"><div className="wrap"><span>Made by Mahmudul Mashrafe in Dhaka</span></div></footer>
    </>
  );
}
