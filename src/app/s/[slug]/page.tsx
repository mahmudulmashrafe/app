import type { Metadata } from "next";
import type { ComponentType, CSSProperties } from "react";
import { cache } from "react";
import { notFound } from "next/navigation";
import { AppIcon } from "@/components/AppIcon";
import { ClipoDemo } from "@/components/ClipoDemo";
import { Download } from "@/components/Download";
import { Stage } from "@/components/Stage";
import { ThemeButton } from "@/components/ThemeButton";
import { getCatalog, getVersions } from "@/lib/github";
import { ROOT } from "@/lib/hosts";
import { date, size } from "@/lib/format";

// Apps with a working demo at the top of their page. Other apps show their first screenshot, or their icon.
const DEMOS: Record<string, { View: ComponentType; hint: string }> = {
  clipomac: { View: ClipoDemo, hint: "Try it here: click a clip to paste it." },
};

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
  const Demo = DEMOS[app.slug];
  const gallery = Demo ? app.screenshots : app.screenshots.slice(1);
  return (
    <>
      <header className="top"><div className="wrap">
        <a className="brand" href="#top"><AppIcon app={app} />{app.name}</a>
        <nav className="nav"><a href={`https://${ROOT}`}>All apps</a><ThemeButton /></nav>
      </div></header>
      <main className="wrap" id="top">
        <div className="hero" style={{ "--len": Math.max(5, app.name.length) } as CSSProperties}>
          <div>
            <h1>{app.name}</h1>
            <p className="tag">{app.tagline}</p>
            {latest
              ? <Download files={latest.files} facts={facts} hasSteps={app.steps.length > 0} />
              : <div className="get">{app.releasesRepo
                  ? <a className="btn big" href={`https://github.com/${app.releasesRepo}/releases`}>See downloads on GitHub</a>
                  : <p className="facts">The first version is on its way.</p>}</div>}
          </div>
          {Demo ? <div><Stage app={app}><Demo.View /></Stage><p className="tryit">{Demo.hint}</p></div> : <Stage app={app} />}
        </div>

        {app.description && <p className="lead">{app.description}</p>}
        {gallery.length > 0 && (
          <section className="sec"><h2>On screen</h2>
            <div className="shots" tabIndex={0} role="region" aria-label="Screenshots">
              {gallery.map((s, i) => <img key={s} src={s} alt={`${app.name} screenshot ${i + 1}`} />)}
            </div>
          </section>
        )}
        {app.features.length > 0 && (
          <section className="sec"><h2>What you get</h2>
            <ul className="feats">{app.features.map((f) => {
              const at = f.indexOf(": ");
              return <li key={f}>{at > 0 ? <><strong>{f.slice(0, at)}</strong><span>{f.slice(at + 2)}</span></> : <strong>{f}</strong>}</li>;
            })}</ul>
          </section>
        )}
        {app.steps.length > 0 && (
          <section className="sec" id="install"><h2>How to install</h2><ol className="steps">{app.steps.map((s) => <li key={s}>{s}</li>)}</ol></section>
        )}
        {versions.length > 0 && (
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
      </main>
      <footer className="foot"><div className="wrap"><a href="https://mahmudulmashrafe.com">Made by Mahmudul Mashrafe</a>{app.sourceUrl && <a href={app.sourceUrl}>Source code</a>}</div></footer>
    </>
  );
}
