import type { Metadata } from "next";
import { headers } from "next/headers";
import { missingSettings, signedIn } from "@/lib/auth";
import { getCatalog, repoStatus } from "@/lib/github";
import { displayHost, siteUrl } from "@/lib/hosts";
import { ThemeButton } from "@/components/ThemeButton";
import { Admin, Login } from "./Admin";

export const metadata: Metadata = { title: "Manage apps", robots: { index: false } };

const HELP: Record<string, string> = {
  ADMIN_PASSWORD: "the password you will type here, 12 characters or more",
  GITHUB_REPO: "the public repo that stores your files, like mahmudulmashrafe/app-files",
  GITHUB_TOKEN: "a GitHub token that can write to that repo",
};

export default async function Page() {
  const missing = missingSettings();
  const host = (await headers()).get("host");
  let body;
  if (missing.length) {
    body = (
      <div className="lone"><h1>Finish setting up</h1>
        <p>In Vercel, open this project’s Settings, then Environment Variables. Add these, then redeploy:</p>
        <ul>{missing.map((m) => <li key={m}><code>{m}</code>: {HELP[m]}</li>)}</ul>
      </div>
    );
  } else if (!(await signedIn())) {
    body = <Login />;
  } else {
    const { apps } = await getCatalog().catch(() => ({ apps: [] }));
    const links = { sample: displayHost({ slug: "SLUG", name: "" }), base: siteUrl("SLUG", host) };
    body = <Admin initial={apps} links={links} problem={await repoStatus()} />;
  }
  return <><header className="top" data-solid="true"><div className="wrap"><span className="brand">Manage apps</span><nav className="nav"><a href="/">All apps</a><ThemeButton /></nav></div></header><main>{body}</main></>;
}
