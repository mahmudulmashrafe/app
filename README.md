# App sites

Upload an app once and it gets its own website and link.

| Address | What it is |
| --- | --- |
| `app4arc.mahmudulmashrafe.com` | App4Arc's company site: Home, Apps, About, Contact and Privacy |
| `clipomac.app4arc.mahmudulmashrafe.com` | ClipoMac's own site |
| `clipomac.app4arc.mahmudulmashrafe.com/download` | Always downloads the newest file |
| `app4arc.mahmudulmashrafe.com/admin` | Where you add, update and remove apps |

Files are stored in GitHub Releases. The app list and images are stored in the same GitHub repo, so there is no database.

Keep `app-files` separate from this repo. Otherwise every app you add would redeploy the whole site.

## Set it up (once, about 10 minutes)

**1. Make a repo for the files.** On GitHub, create a **public** repo called `app-files` and tick "Add a README".

**2. Make a GitHub token.** GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token.
Repository access: only `app-files`. Permissions: **Contents: Read and write**. Copy the token.
Note the expiry date. When it expires, make a new one and replace `GITHUB_TOKEN` in Vercel.

**3. Deploy.** In Vercel, choose Add New → Project and import this repo, `app`. Before you deploy, add these environment variables:

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD` | A password you choose, 12 characters or more |
| `GITHUB_REPO` | `mahmudulmashrafe/app-files` |
| `GITHUB_TOKEN` | The token from step 2 |
| `ROOT_DOMAIN` | `app4arc.mahmudulmashrafe.com` |

**4. Add the addresses.** In the Vercel project, open Settings → Domains and add both:

- `app4arc.mahmudulmashrafe.com`
- `*.app4arc.mahmudulmashrafe.com`

The site used to be at `app.mahmudulmashrafe.com`. Keep that domain and `*.app.mahmudulmashrafe.com` in Vercel too, so old links are sent on to the new address.

The second one covers every app you add later. It works without extra DNS records because the domain already uses Vercel's nameservers. Use the same Vercel account that holds the domain.

## Add an app

Open `/admin`, sign in and choose **Add an app**. There are two ways to supply the download:

- **Upload files here**: up to 400 MB each. Good for any app.
- **From a GitHub repo**: the site follows that repo's Releases. ClipoMac is set up this way, so a new release there appears on its site within about 5 minutes.

A Mac `.app` is really a folder, so upload a `.dmg` or `.zip` of it.

Removing an app takes its site down. Its files stay in GitHub Releases until you delete them there.

## The company pages

The company's name, email and links are in `src/lib/company.ts`. The bar, footer, logo and arches are in `src/components/company/`, and each page's words are in its own folder in `src/app/`. The arches' pictures are in `public/arcs/`, one per arch, so they can rise and move separately. If a new app collects or sends any data, update `src/app/privacy/page.tsx` before you release it.

## The pictures

Every app opens on the same desert, tinted in the app's color: day in the light theme, night in the dark one. The first screenshot you add floats in it, or the icon if there is none.

ClipoMac has its own page parts in `src/components/clipomac/`, with made-up clips. Its features are shown there as pictures, so the Features and Install steps boxes in `/admin` don't change that page. The install film and step pictures are in `public/install/`, and their words are in `Install.tsx`.

The pictures in `public/scene/` were made for this site in Blender.

## Try it on your computer

```bash
npm install
npm run demo
```

This uses a pretend GitHub, so nothing real changes. Open http://localhost:3000/admin and sign in with `demo-password-123`. App sites open at addresses like http://clipomac.localhost:3000 (use Chrome or Firefox).
