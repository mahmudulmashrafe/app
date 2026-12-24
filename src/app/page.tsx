import { headers } from "next/headers";
import { ArrowDownToLine } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { Scene } from "@/components/Scene";
import { TopBar } from "@/components/TopBar";
import { ThemeButton } from "@/components/ThemeButton";
import { getCatalog, getVersions } from "@/lib/github";
import { displayHost, siteUrl } from "@/lib/hosts";
import { platform } from "@/lib/format";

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
      <main className="wrap">
        <h1 className="listtitle">Apps I make</h1>
        {apps.length ? (
          <ul className="apps">
            {apps.map(({ app, files }) => {
              const url = siteUrl(app.slug, host);
              const p = files[0] && platform(files[0]);
              const special = app.slug === "clipomac";
              return (
                <li key={app.slug}>
                  <a className="photo" href={url} aria-hidden="true" tabIndex={-1}>
                    <Scene ground={special ? "icon" : "bare"} tint={special ? undefined : app.color} sizes="(max-width: 46rem) 190vw, 75rem">
                      {!special && <div className="stand"><AppIcon app={app} /></div>}
                    </Scene>
                  </a>
                  <div>
                    <h2><a href={url}>{app.name}</a></h2>
                    <p>{app.tagline}</p>
                    <a className="host" href={url}>{displayHost(app)}</a>
                    {files.length > 0 && <a className="btn big" href={files.length === 1 ? files[0].url : url}><ArrowDownToLine size={19} strokeWidth={2.2} aria-hidden />{files.length === 1 && p ? `Download for ${p}` : "Download"}</a>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="hint">No apps here yet. Check back soon.</p>}
      </main>
      <footer className="foot"><div className="wrap"><span>Made by Mahmudul Mashrafe in Dhaka</span></div></footer>
    </>
  );
}
