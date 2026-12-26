import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { cache } from "react";
import { notFound } from "next/navigation";
import { AppIcon } from "@/components/AppIcon";
import { ArrowDownToLine } from "lucide-react";
import { ClipoHero } from "@/components/clipomac/Hero";
import { ClipoInstall } from "@/components/clipomac/Install";
import { ClipoStory } from "@/components/clipomac/Story";
import { Download } from "@/components/Download";
import { Mark } from "@/components/company/Mark";
import { Scene } from "@/components/Scene";
import { TaboDemo } from "@/components/tabomac/Demo";
import { Steps } from "@/components/Steps";
import { TopBar } from "@/components/TopBar";
import { ThemeButton } from "@/components/ThemeButton";
import { getCatalog, getVersions } from "@/lib/github";
import { ROOT } from "@/lib/hosts";
import { date, platform, size } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const app = (await getCatalog()).apps.find((a) => a.slug === slug && !a.hidden);
  return app ? { app, versions: await getVersions(app) } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return { title: "No app here" };
  const { app } = found;
  const url = `https://${app.slug}.${ROOT}`;
  return {
    title: app.tagline ? `${app.name}: ${app.tagline}` : app.name,
    description: app.description || app.tagline,
    alternates: { canonical: url },
    openGraph: { title: app.name, description: app.tagline, url, images: app.screenshots[0] || app.icon || undefined },
    icons: app.icon || undefined,
  };
}

export default async function AppSite({ params }: Props) {
  const found = await load((await params).slug);
  if (!found) notFound();
  const { app, versions } = found;
  const latest = versions[0];
  const hashes = latest?.files.filter((f) => f.sha256) ?? [];
  const facts = latest
    ? [`Version ${latest.version}`, latest.files.length === 1 && size(latest.files[0].size), app.requirements].filter(Boolean).join(", ")
    : "";
  const special = app.slug === "clipomac";
  const tabo = app.slug === "tabomac";
  const shot = app.screenshots[0];
  const gallery = special ? app.screenshots : app.screenshots.slice(1);
  // A short description sits under the download. A long one gets its own section below.
  const short = app.description.length > 0 && app.description.length <= 220;
  const say = (
    <>
      <AppIcon app={app} />
      <h1 style={{ "--len": Math.max(5, app.name.length) } as CSSProperties}>{app.name}</h1>
      {latest
        ? <Download files={latest.files} facts={facts} hasSteps={special || app.steps.length > 0} />
        : <div className="get">{app.releasesRepo
            ? <a className="btn big" href={`https://github.com/${app.releasesRepo}/releases`}>See downloads on GitHub</a>
            : <p className="facts">The first version is on its way.</p>}</div>}
      <p className="tag">{app.tagline}</p>
      {short && <p className="about">{app.description}</p>}
    </>
  );
  return (
    <>
      <TopBar>
        <a className="brand" href="#top"><AppIcon app={app} />{app.name}</a>
        <nav className="nav"><a href={`https://${ROOT}/apps`}>All apps</a><ThemeButton />{special && latest && <a className="btn small topget" href={latest.files[0].url}>Download</a>}</nav>
      </TopBar>
      <main id="top" className={special ? "compact" : undefined}>
        {special ? <><ClipoHero>{say}</ClipoHero><ClipoStory /></> : (
          <Scene tint={tabo ? undefined : app.color} className={`hero generic${tabo ? " tabo" : ""}`}>
            <div className="wrap over"><div className="say">{say}</div>
              {tabo ? <TaboDemo /> : shot && <div className="show"><img className="shot" src={shot} alt={`${app.name} on screen`} /></div>}</div>
          </Scene>
        )}
        <div className="wrap">
          {app.description && !short && <p className="lead">{app.description}</p>}
          {gallery.length > 0 && (
            <section className="sec"><h2>On screen</h2>
              <div className="shots" tabIndex={0} role="region" aria-label="Screenshots">
                {gallery.map((s, i) => <img key={s} src={s} alt={`${app.name} screenshot ${i + 1}`} loading="lazy" />)}
              </div>
            </section>
          )}
          {!special && app.features.length > 0 && (
            <section className="sec"><h2>What you get</h2>
              <ul className="feats">{app.features.map((f) => {
                const at = f.indexOf(": ");
                return <li key={f}>{at > 0 ? <><strong>{f.slice(0, at)}</strong><span>{f.slice(at + 2)}</span></> : <strong>{f}</strong>}</li>;
              })}</ul>
            </section>
          )}
          {special ? <ClipoInstall /> : app.steps.length > 0 && (
            <section className="sec" id="install"><h2>How to install</h2><Steps steps={app.steps} name={app.name} slug={app.slug} /></section>
          )}
          {/* Release notes on GitHub are Markdown, so apps that follow a repo link there instead. */}
          {!app.releasesRepo && versions.length > 0 && (
            <section className="sec vers"><h2>Versions</h2>
              {versions.map((v) => (
                <article key={v.version}>
                  <h3>{v.version}<time dateTime={v.date}>{date(v.date)}</time></h3>
                  <p className="notes">{v.notes}</p>
                  <ul>{v.files.map((f) => <li key={f.url}><a href={f.url}>{f.name}</a> <small>{size(f.size)}</small></li>)}</ul>
                </article>
              ))}
              {hashes.length > 0 && (
                <details><summary>Check your download (SHA-256)</summary>
                  {hashes.map((f) => <p key={f.url}>{f.name}<br /><code>{f.sha256}</code></p>)}
                </details>
              )}
            </section>
          )}
        </div>
        {latest && !special && (
          <Scene ground={tabo ? "tabo" : "bare"} tint={tabo ? undefined : app.color} className="closing night">
            <div className="wrap"><h2>Get {app.name}</h2><a className="btn big" href={latest.files[0].url}><ArrowDownToLine size={19} strokeWidth={2.2} aria-hidden />{platform(latest.files[0]) ? `Download for ${platform(latest.files[0])}` : "Download"}</a></div>
          </Scene>
        )}
      </main>
      <footer className="foot"><div className="wrap"><a className="by" href={`https://${ROOT}`}><Mark className="mark" />Made by App4Arc</a>{app.releasesRepo && <a href={`https://github.com/${app.releasesRepo}/releases`}>All versions</a>}{app.sourceUrl && <a href={app.sourceUrl}>Source code</a>}</div></footer>
    </>
  );
}
