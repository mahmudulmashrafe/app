import type { Catalog } from "./types";

// Shown until you save your first change in /admin. After that, apps.json in GITHUB_REPO is used.
export const seed: Catalog = {
  apps: [{
    slug: "clipomac",
    name: "ClipoMac",
    tagline: "Clipboard history for your Mac, encrypted on disk.",
    description: "ClipoMac lives in the menu bar and remembers what you copy. Press ⇧⌘V in any app to find an earlier clip and use it again.",
    requirements: "macOS 13 Ventura or later",
    features: [
      "Encrypted storage: Every clip is sealed with AES-256-GCM. The key stays in your macOS Keychain.",
      "Text, images and files: Search them all, and see which app each clip came from.",
      "Pinned clips: Pin the ones you reuse and they are never deleted automatically.",
      "Keyboard control: Open, search, pick and pin without touching the mouse.",
      "Passwords skipped: Items that password managers mark as concealed are not saved.",
      "Your limits: Keep 50 to 1000 clips, and clear old ones after 1, 7, 30 or 90 days.",
    ],
    steps: [
      "Open ClipoMac.dmg, then double-click Install ClipoMac.",
      "If macOS says it was not opened, click Done. Go to System Settings, then Privacy & Security, and click Open Anyway.",
      "Follow the setup assistant, then click Open ClipoMac.",
      "Press ⇧⌘V, or click the paperclip in the menu bar.",
    ],
    color: "#F59E0B",
    icon: "/seed/clipomac.png",
    screenshots: [],
    releasesRepo: "mahmudulmashrafe/ClipoMac",
    sourceUrl: "https://github.com/mahmudulmashrafe/ClipoMac",
    hidden: false,
    versions: [],
    createdAt: "2026-12-25T00:00:00.000Z",
  }],
};
