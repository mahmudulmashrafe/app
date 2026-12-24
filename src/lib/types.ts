export type AppFile = { name: string; size: number; url: string; sha256?: string };
export type Version = { version: string; date: string; notes: string; files: AppFile[] };
export type App = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  requirements: string;
  features: string[];
  steps: string[];
  color: string;
  icon: string;
  screenshots: string[];
  /** GitHub repo whose Releases supply the downloads. Empty when files are uploaded here. */
  releasesRepo: string;
  sourceUrl: string;
  hidden: boolean;
  versions: Version[];
  createdAt: string;
};
export type Catalog = { apps: App[] };
