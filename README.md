# Our Story 2027

A Vite site built with browser-native JavaScript. The three scrapbook sections, cassette player, animations, and phone-number login remain in place. Photographs are served as static project assets from `public/images/memories/`.

## Add or remove photographs

1. Put image files (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, or `.gif`) in `public/images/memories/`.
2. Remove files from that folder when you want to remove them from the slideshow.
3. Commit the photo changes and deploy to Vercel.

The build and local preview regenerate `manifest.json` from that folder, so you do not need to edit slideshow code or maintain a list. Vercel serves these image files publicly, so anyone with a deployed image URL can open it even though the GitHub repository is private and the site has a login screen.

## Edit the words

- Shayaris: `src/content/shayaris.js`
- Letter: `src/content/letter.js`

## Environment variables

The login API and session proxy need these server-side values in `.env.local` for local preview and in Vercel Project Settings for deployed environments:

| Variable | Purpose |
| --- | --- |
| `ALLOWED_PHONE_NUMBERS` | Comma-separated 10-digit login allowlist. |
| `SESSION_SECRET` | At least 32 random bytes used to sign seven-day session cookies. |

Create a secret with `openssl rand -base64 32`. Do not use `VITE_` prefixes or commit local environment files. Phone-number matching alone does not verify a person's identity.

## Local preview

```sh
pnpm install
pnpm dev:local
```

Open `http://127.0.0.1:4173/login.html`. The local preview uses the same login and session handlers as Vercel and reads `.env.local`.

## Deploy to Vercel

Set `ALLOWED_PHONE_NUMBERS` and `SESSION_SECRET` in the project's Development, Preview, and Production environment settings. The current photo collection is about 111 MB, above Vercel Hobby's 100 MB CLI source-upload limit, so connect the private GitHub repository to Vercel and deploy from Git. [Vercel documents its static source upload limits here](https://vercel.com/docs/limits#static-file-uploads).

After connecting the repository, push your changes to trigger a deployment. If you use the CLI instead, reduce the photo asset size below your plan's upload limit first.
No external storage service or photo API credentials are required.

## Deploy to GitHub Pages

The repository includes `.github/workflows/deploy-pages.yml`. In GitHub, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Push to `main` to build with pnpm 11.25.0 on Ubuntu and publish `dist/`. The workflow checks the generated asset paths and confirms that every source photo is copied into the Pages artifact.

GitHub Pages only serves static files. It does not run the phone-number login API or session handlers in `api/`, so the login page cannot authenticate on Pages. Use the Vercel deployment when server-side login protection is required.
