import { headers } from "next/headers";
import { ArrowDownToLine } from "lucide-react";
import { CopyLink } from "@/components/CopyLink";
import { Stage } from "@/components/Stage";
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
      <header className="top"><div className="wrap">
        <a className="brand" href="https://mahmudulmashrafe.com">Mahmudul Mashrafe</a>
        <nav className="nav"><a href="https://github.com/mahmudulmashrafe">GitHub</a><ThemeButton /></nav>
      </div></header>
      <main className="wrap">
        <div className="intro">
          <h1>Apps I make</h1>
          <p>Each one has its own site. Open it to see what the app does, or download it right here.</p>
        </div>
        {apps.length ? (
          <ul className="apps">
            {apps.map(({ app, files }) => {
              const url = siteUrl(app.slug, host);
              const p = files[0] && platform(files[0]);
              return (
                <li key={app.slug}>
                  <a href={url} aria-hidden="true" tabIndex={-1}><Stage app={app} /></a>
                  <div className="info">
                    <h2><a href={url}>{app.name}</a></h2>
                    <p>{app.tagline}</p>
                    <a className="host" href={url}>{displayHost(app)}</a>
                    <div className="go">
                      {files.length > 0 && <a className="btn" href={files.length === 1 ? files[0].url : url}><ArrowDownToLine size={18} strokeWidth={2.2} aria-hidden />{files.length === 1 && p ? `Download for ${p}` : "Download"}</a>}
                      <CopyLink url={url} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="blank">No apps here yet. Check back soon.</p>}
      </main>
      <footer className="foot"><div className="wrap"><span>Made by Mahmudul Mashrafe in Dhaka</span></div></footer>
    </>
  );
}
