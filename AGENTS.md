# AGENTS.md

## Layout and commands

Run installs, builds, tests and dev servers with Docker Compose from the repository root (`dev-environment:0.4.1`: Node 26.13.1, Bun 1.4.5). Bun handles dependencies and script entry points; scripts still run on Node, so do not add `--bun`. Git, gh, AI tools and the cf login stay on the Mac.

| Directory | What | Service | Checks |
| --- | --- | --- | --- |
| `browser/temoto-chrome/` | The product extension | `chrome` | `bun run test`, `bun run build` |
| `browser/shared/` | Popup tokens | — | Chrome extension checks |
| `site/` | Website on Cloudflare Workers | `dev` | `bun run check`, `bun run test`, `bun run cf:check` |

Example: `docker compose run --rm chrome bun run test`. Each directory has its own `bun.lock`; install with `bun install --frozen-lockfile`. Versions come from `site/.node-version`, `site/.bun-version` and each `packageManager`, and CI reads the same files. Do not edit `dist/`, `release/` or `node_modules/`. Add new devDependencies to the `development` group in `.github/dependabot.yml`, because Bun has no dependency-type matching there.

## Website and Cloudflare

- Config lives in `site/cloudflare.config.ts` and `site/vite.config.ts` (Vite+; a small plugin renders `site/index.html` from `src/document.tsx`), with cf 1.0.0-rc.6 and Vite+ 1.8.0 pinned. `bun run check` is `vp check`, `bun run test` is Vitest. The cf login lives only in the `home` volume.
- `--mode preview` (and the dev server) targets `temoto-site-preview` without a custom domain. `--mode production` targets `temoto-site` and binds `temoto.shigoto.dev`. Unknown modes fail.
- Both modes share one Build Output. Rebuild the intended mode right before any prebuilt command and pass the matching `--mode` and `--worker`. Vite builds `production` when the mode is omitted.
- A production deploy applies the custom domain and can replace DNS records without prompting. Removing `domains` does not detach it.
- `cf:check` and `cf:check:production` validate without uploading. Merging to `main` deploys production through Workers Builds.

## Product rules

- The product is lowercase `temoto`, English only, with exactly Color Picker, Screenshot, CSS, Video Speed and Proxy. Use the T-panel mark, compact neutral controls, thin outlines and browser-following light/dark appearance. Keep errors inline and neutral.
- The website and its demos match the extension's monochrome look in both themes. The page is one column: the name, one line of copy, the demo and three links (Add to Chrome, GitHub, Privacy), with no header, footer or eyebrow. Keep exactly one Store link. Demos use sample data and in-memory Proxy profiles and never change browser settings.
- Captures restore page state, including on failure, and appearance must not alter captured pixels. CSS shows computed declarations. Confirm clipboard success. Stay quiet about unavailable pages until a requested operation needs feedback.
- Video Speed shows the actual rate, including page-set rates outside the control range. Never apply a previous choice to later or replaced videos. Ignore shortcuts in editable fields or with modifiers, and clean up page scripts and overlays. The opt-in WebMCP bridge exposes only availability and video-speed control for its own tab.
- Proxy in the product keeps the `proxy` permission, `regular_only` and an Off that clears its override. Saving inactive profiles or drafts must not activate routing; edits to the active profile use Save & reapply. Do not add authentication, diagnostics, routing rules, import/export, incognito or extra host/webRequest access. Drafts exclude passwords and clear on Save, Cancel and Delete.

## Assets and release

- `site/public/temoto-mark.svg` and `favicon-32.png` follow `browser/temoto-chrome/icons/panel.svg` (white fill, `#202124` outline on the website); a test checks the mark. Keep the `store/assets/` originals, font and icon licenses, and design material outside `site/public/`.
- Store images are five 1280×800 screenshots (one per tool) and a 440×280 promo in `browser/temoto-chrome/store/assets/`, made from the website's tool demos in light mode by `store/artwork/render.mjs`. Regenerate with `docker compose run --rm chrome bun run store:artwork` (first time: `docker compose run --rm chrome bunx playwright install chromium`); it captures the live site (`TEMOTO_SITE_URL` overrides it) and overwrites those images. Show only claims in the listing copy and no demo-only text. The OG image comes from `site/scripts/og.html` and `render-og.sh`.
- `bun run package` writes a keyless Store ZIP to `release/`. Never overwrite a submitted ZIP. Version bumps, deploys and Store submission need the owner's approval. Verify package identity and permissions, behavior in real Chrome, the submission receipt and the public status separately.
- `browser/temoto-chrome/PRIVACY.md` stays at its public URL. `store/listing.md` is the authoritative listing, permission and reviewer copy.
- PRs state the change and how it was verified. Stop any preview server afterward. User guidance goes in README.md and agent rules here; ask before adding another document.
