# AGENTS.md

## Layout and commands

Run installs, builds, tests and dev servers with Docker Compose from the repository root. Bun handles dependencies and script entry points; scripts still run on Node, so do not add `--bun`. Git, gh and AI tools stay on the Mac.

| Directory | What | Service | Checks |
| --- | --- | --- | --- |
| `browser/temoto-chrome/` | The product extension | `chrome` | `bun run test`, `bun run build` |
| `browser/shared/` | Styles shared by the extension and the website's demo | — | Both projects' checks |
| `site/` | Website on Cloudflare Workers | `dev` | `bun run check`, `bun run test`, `bun run cf:check` |

Example: `docker compose run --rm chrome bun run test`. Each directory has its own `bun.lock`; install with `bun install --frozen-lockfile`. Versions come from `site/.node-version`, `site/.bun-version` and each `packageManager`, and CI reads the same files. Do not edit `dist/`, `release/` or `node_modules/`. Add new devDependencies to the `development` group in `.github/dependabot.yml`, because Bun has no dependency-type matching there.

## Website and Cloudflare

- Config lives in `site/cloudflare.config.ts` and `site/vite.config.ts` (Vite+; a small plugin renders `site/index.html` from `src/document.tsx`); `site/package.json` pins cf and Vite+. `bun run check` is `vp check`, `bun run test` is Vitest. The cf login lives only in the `home` volume.
- `--mode preview` (and the dev server) targets `temoto-site-preview` without a custom domain. `--mode production` targets `temoto-site` and binds `temoto.shigoto.dev`. Unknown modes fail.
- Both modes share one Build Output. Rebuild the intended mode right before any prebuilt command and pass the matching `--mode` and `--worker`. Vite builds `production` when the mode is omitted.
- A production deploy applies the custom domain and can replace DNS records without prompting. Removing `domains` does not detach it.
- `cf:check` and `cf:check:production` validate without uploading. Merging to `main` deploys production through Workers Builds.

## Product rules

- The product is lowercase `temoto`, English only, with exactly Color Picker, Screenshot and Video Speed. Use the T-panel mark, compact neutral controls and browser-following light/dark appearance. Keep errors inline and neutral.
- Every extension surface is a board of 4 × 4 square cells with 1px lines between them, styled in `browser/shared/temoto-panel.css`. Every screen has the same size and every control or readout fills whole cells; an error lies over the name, in the same cells. The capture preview puts the same cells in one bar, and the video badge is one small cell. Background and text have the grays of Chrome's settings page (measured in Chrome 159), the icons are Material Symbols Rounded (24px, or 32px in the Screenshot tiles), and the font is Geist. Unlike on that page, the lines are strong, because the cells have to stay visible; what is chosen turns black or white, because Chrome's blue would look like one more picked color; and icons have the text color, because they are buttons. The badge uses the system font, because a bundled one would have to be exposed to web pages. In the list, a tool's icon does its most common job at once (pick a color, capture the visible area, switch between 1× and 1.5×) and its name opens the tool. Keep each panel to what its tool needs: no color is shown before the first pick, and there is no large color area or row of speeds.
- The website and its demo match the extension's look in both themes. The page is one column: the name, one line of copy, the demo and three links (Add to Chrome, GitHub, Privacy), with no header, footer or eyebrow. Keep exactly one Store link. The demo opens the popup below a slice of Chrome's toolbar, over a quiet gray sample page. It reuses the extension's styles and color and speed helpers with sample data, and never changes browser settings.
- Captures restore page state, including on failure, and appearance must not alter captured pixels. Confirm clipboard success. Stay quiet about unavailable pages until a requested operation needs feedback.
- Video Speed shows the actual rate, including page-set rates outside the control range. Never apply a previous choice to later or replaced videos. Ignore shortcuts in editable fields or with modifiers, and clean up page scripts and overlays. The opt-in WebMCP bridge exposes only availability and video-speed control for its own tab.

## Assets and release

- `site/public/temoto-mark.svg` is the one source of the mark, with its light and dark colors. `docker compose run --rm chrome bun run build:icons` renders the extension's icons and `favicon-32.png` from it, and a test compares them. Only the 128px icon has padding: the Store asks for 96px artwork. The tool icons are drawn in `browser/temoto-chrome/src/icons.tsx`; `site/public/tools/icons.svg` repeats them for the website, and a test compares them. Keep the `store/assets/` originals, font and icon licenses, and design material outside `site/public/`.
- Store images are four 1280×800 screenshots (the list, then one per tool) and a 440×280 promo in `browser/temoto-chrome/store/assets/`; the website's share image is `site/public/og-temoto.png`. `store/artwork/render.mjs` draws all six. It opens the built popup in the built website's browser frame, so run `docker compose run --rm dev bun run build` before `docker compose run --rm chrome bun run store:artwork` (first time: `docker compose run --rm chrome bunx playwright install chromium`). The share image and the screenshots show dark Chrome over a white page, edge to edge, so that the popup stands out. The popup keeps its square shape, and only picked colors bring color. The promo is the mark and the name over the three tool icons, in the board's dark colors and in nearly square cells. Keep them PNG, because JPEG would shift the color whose code is printed. Show only claims in the listing copy and no demo-only text.
- `bun run package` writes a keyless Store ZIP to `release/`. Never overwrite a submitted ZIP. Version bumps, deploys and Store submission need the owner's approval. Verify package identity and permissions, behavior in real Chrome, the submission receipt and the public status separately.
- `browser/temoto-chrome/PRIVACY.md` stays at its public URL. `store/listing.md` is the authoritative listing, permission and reviewer copy.
- PRs state the change and how it was verified. Stop any preview server afterward. User guidance goes in README.md and agent rules here; ask before adding another document.
