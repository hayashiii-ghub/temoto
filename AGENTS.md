# AGENTS.md

## Layout and commands

Run installs, builds, tests and dev servers with Docker Compose from the repository root (`dev-environment:0.4.1`: Node 26.13.1, Bun 1.4.5). Bun handles dependencies and script entry points; scripts still run on Node, so do not add `--bun`. Git, gh, AI tools and the cf login stay on the Mac.

| Directory | What | Service | Checks |
| --- | --- | --- | --- |
| `browser/temoto-chrome/` | The product extension | `chrome` | `bun run test`, `bun run build` |
| `browser/shared/` | Panel styles shared by the extension and the website demos | — | Both projects' checks |
| `site/` | Website on Cloudflare Workers | `dev` | `bun run check`, `bun run test`, `bun run cf:check` |

Example: `docker compose run --rm chrome bun run test`. Each directory has its own `bun.lock`; install with `bun install --frozen-lockfile`. Versions come from `site/.node-version`, `site/.bun-version` and each `packageManager`, and CI reads the same files. Do not edit `dist/`, `release/` or `node_modules/`. Add new devDependencies to the `development` group in `.github/dependabot.yml`, because Bun has no dependency-type matching there.

## Website and Cloudflare

- Config lives in `site/cloudflare.config.ts` and `site/vite.config.ts` (Vite+; a small plugin renders `site/index.html` from `src/document.tsx`), with cf 1.1.0 and Vite+ 1.10.0 pinned. `bun run check` is `vp check`, `bun run test` is Vitest. The cf login lives only in the `home` volume.
- `--mode preview` (and the dev server) targets `temoto-site-preview` without a custom domain. `--mode production` targets `temoto-site` and binds `temoto.shigoto.dev`. Unknown modes fail.
- Both modes share one Build Output. Rebuild the intended mode right before any prebuilt command and pass the matching `--mode` and `--worker`. Vite builds `production` when the mode is omitted.
- A production deploy applies the custom domain and can replace DNS records without prompting. Removing `domains` does not detach it.
- `cf:check` and `cf:check:production` validate without uploading. Merging to `main` deploys production through Workers Builds.

## Product rules

- The product is lowercase `temoto`, English only, with exactly Color Picker, Screenshot and Video Speed. Use the T-panel mark, compact neutral controls and browser-following light/dark appearance. Keep errors inline and neutral.
- Every surface is a ruled panel from `browser/shared/temoto-panel.css`: square cells divided by single 1px lines that run edge to edge, with no radius, shadow or gaps. The selected cell inverts.
- The website and its demos match the extension's monochrome look in both themes. The page is one column: the name, one line of copy, the demo and three links (Add to Chrome, GitHub, Privacy), with no header, footer or eyebrow. Keep exactly one Store link. Demos reuse the extension's panel styles and color and speed helpers with sample data, and never change browser settings.
- Captures restore page state, including on failure, and appearance must not alter captured pixels. Confirm clipboard success. Stay quiet about unavailable pages until a requested operation needs feedback.
- Video Speed shows the actual rate, including page-set rates outside the control range. Never apply a previous choice to later or replaced videos. Ignore shortcuts in editable fields or with modifiers, and clean up page scripts and overlays. The opt-in WebMCP bridge exposes only availability and video-speed control for its own tab.

## Assets and release

- `site/public/temoto-mark.svg` is the one source of the mark, with its light and dark colors. `docker compose run --rm chrome bun run build:icons` renders the extension's icons and `favicon-32.png` from it, and a test compares them. Only the 128px icon has padding: the Store asks for 96px artwork. Beside tool icons or the name, use the thinner `mark` in `site/public/tools/icons.svg`; the popup draws the same shape. Keep the `store/assets/` originals, font and icon licenses, and design material outside `site/public/`.
- Store images are three 1280×800 screenshots (one per tool) and a 440×280 promo in `browser/temoto-chrome/store/assets/`; the website's share image is `site/public/og-temoto.png`. `store/artwork/render.mjs` draws all five from the built extension's own screens. Redraw them with `docker compose run --rm chrome bun run store:artwork` (first time: `docker compose run --rm chrome bunx playwright install chromium`). The share image is the popup's tool list, edge to edge. The Store images are one flat color each, and every color code and pixel size printed in them is their own, so keep them PNG. Show only claims in the listing copy and no demo-only text. The JPEGs in that folder are live with 1.2.6; keep them until 1.3.0 is public.
- `bun run package` writes a keyless Store ZIP to `release/`. Never overwrite a submitted ZIP. Version bumps, deploys and Store submission need the owner's approval. Verify package identity and permissions, behavior in real Chrome, the submission receipt and the public status separately.
- `browser/temoto-chrome/PRIVACY.md` stays at its public URL. `store/listing.md` is the authoritative listing, permission and reviewer copy.
- PRs state the change and how it was verified. Stop any preview server afterward. User guidance goes in README.md and agent rules here; ask before adding another document.
