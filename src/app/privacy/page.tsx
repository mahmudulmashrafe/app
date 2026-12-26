import type { Metadata } from "next";
import { Shell } from "@/components/company/Shell";
import { EMAIL } from "@/lib/company";

export const metadata: Metadata = { title: "Privacy at App4Arc", description: "What this website and App4Arc's apps do with your information.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <Shell>
      <div className="wrap page">
        <h1>Privacy</h1>
        <p className="intro">Last updated 27 December 2026</p>
        <div className="prose legal">
          <h2>This website</h2>
          <p>You don't need an account to use this site or download an app. We don't use advertising or analytics, and we don't set cookies for visitors.</p>
          <p>Your browser remembers two things for you: whether you chose the light or dark theme, and which install steps you ticked off. Both stay in your browser.</p>
          <p>The site is hosted by Vercel. Like any web host, it receives technical details such as your IP address when your browser asks for a page.</p>
          <h2>Downloads</h2>
          <p>App downloads come from GitHub, which receives your IP address when you download a file. <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a> explains how it uses that.</p>
          <h2>ClipoMac</h2>
          <p>ClipoMac stores your clipboard history on your Mac, encrypted, with the key in your macOS Keychain. It has no code that sends your history to us or to anyone else.</p>
          <h2>TaboMac</h2>
          <p>TaboMac has no network code, so nothing it sees leaves your Mac. It takes window previews only while the switcher or a Dock panel is open, keeps them in memory, and drops them 30 seconds after the last panel closes. It never stores the keys you press. The only thing it saves is your settings.</p>
          <p>Two features ask for extra permission, and only when you click Allow. With Automation, TaboMac reads and controls what is playing in Spotify or Apple Music while that app's panel is open. With Calendars, it reads your events only while they are shown. It doesn't store or change them.</p>
          <h2>When you email us</h2>
          <p>We use your message and address to reply to you. To have them deleted, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
        </div>
      </div>
    </Shell>
  );
}
