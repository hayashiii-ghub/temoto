# AGENTS.md

## Layout and commands

Run installs, builds, tests and dev servers with Docker Compose from the repository root (`dev-environment:0.4.0`: Node 26.13.1, Bun 1.4.5). Bun handles dependencies and script entry points; scripts still run on Node, so do not add `--bun`. Git, gh, AI tools and the cf login stay on the Mac.

| Directory | What | Service | Checks |
| --- | --- | --- | --- |
| `browser/temoto-chrome/` | The product extension | `chrome` | `bun run test`, `bun run build`, `bun run test:sites` |
| `browser/temoto-proxy/` | Legacy Proxy extension, kept for existing users | `proxy` | `bun run check` |
| `browser/shared/` | Mark, icon and Store capture tools | — | Checks of the extensions that use it |
| `site/` | Website on Cloudflare Workers | `dev` | `bun run check`, `bun run test`, `bun run cf:check` |

Example: `docker compose run --rm chrome bun run test`. Each directory has its own `bun.lock`; install with `bun install --frozen-lockfile`. Versions come from `site/.node-version`, `site/.bun-version` and each `packageManager`, and CI reads the same files. Do not edit `dist/`, `release/` or `node_modules/`. Add new devDependencies to the `development` group in `.github/dependabot.yml`, because Bun has no dependency-type matching there.

`scripts/prepare-sites-build.mjs`, `worker/` and `test:sites` in the Chrome extension emit a bundle for the former Sites hosting. Keep them until the owner decides whether to remove them.

## Website and Cloudflare

- Config lives in `site/cloudflare.config.ts` and `site/wrangler.config.ts`, with cf 1.0.0-rc.5 and Wrangler 4.168.0 pinned. The cf login lives only in the `home` volume.
- The default mode targets `temoto-site-preview` without a custom domain. `--mode production` targets `temoto-site` and binds `temoto.shigoto.dev`. Unknown modes fail.
- Both modes share one Build Output. Rebuild the intended mode right before any prebuilt command and pass the matching `--mode` and `--worker`. Omitting the mode trusts the Build Output, so it is not a preview safeguard.
- A production deploy applies the custom domain and can replace DNS records without prompting. Removing `domains` does not detach it.
- `cf:check` and `cf:check:production` validate without uploading. Merging to `main` deploys production through Workers Builds.

## Product rules

- The product is lowercase `temoto`, English only, with exactly Color Picker, Screenshot, CSS, Video Speed and Proxy. Use the T-panel mark, compact neutral controls, thin outlines and browser-following light/dark appearance. Keep errors inline and neutral. Override shared tokens locally so the legacy Proxy design stays unchanged.
- The website and its demos match the extension's monochrome look in both themes. The page is one column: the name, one line of copy, the demo and three links (Add to Chrome, GitHub, Privacy), with no header, footer or eyebrow. Keep exactly one Store link. Demos use sample data and in-memory Proxy profiles and never change browser settings.
- Captures restore page state, including on failure, and appearance must not alter captured pixels. CSS shows computed declarations. Confirm clipboard success. Stay quiet about unavailable pages until a requested operation needs feedback.
- Video Speed shows the actual rate, including page-set rates outside the control range. Never apply a previous choice to later or replaced videos. Ignore shortcuts in editable fields or with modifiers, and clean up page scripts and overlays. The opt-in WebMCP bridge exposes only availability and video-speed control for its own tab.
- Proxy in the product keeps the `proxy` permission, `regular_only` and an Off that clears its override. Saving inactive profiles or drafts must not activate routing; edits to the active profile use Save & reapply. Do not add authentication, diagnostics, routing rules, import/export, incognito or extra host/webRequest access. Drafts exclude passwords and clear on Save, Cancel and Delete.
- The legacy Proxy extension keeps its source, advanced profiles and credentials, with no automatic migration or activation. Passwords stay session-only, exports omit credentials, and replacement imports clear session passwords. Diagnostics stay public HTTP(S) without credentials, bodies or redirects. Incognito stays opt-in. Allowlisted `GET_SUMMARY` returns identity and status only; `OPEN_MANAGER` directs users to the toolbar.

## Assets and release

- `site/public/temoto-mark.svg` and `favicon-32.png` follow `browser/temoto-chrome/icons/panel.svg` (white fill, `#202124` outline on the website); a test checks the mark. Keep the `store/assets/` originals, font and icon licenses, and design material outside `site/public/`.
- Store captures: build the extension, then run `node browser/shared/serve-store-capture.mjs` on the Mac (it has no dependencies and binds `127.0.0.1:4190`, overridable with `TEMOTO_CAPTURE_PORT`). Open `/?product=chrome&lang=en` (or `ja`) at 1280×800, and add `&mode=promo` for 440×280. Set the scale to 1 after navigating, check dimensions, clipping and alpha, then stop the server. The OG image comes from `site/scripts/og.html` and `render-og.sh`.
- `bun run package` writes a keyless Store ZIP to `release/`. Never overwrite a submitted ZIP. Version bumps, deploys and Store submission need the owner's approval. Verify package identity and permissions, behavior in real Chrome, the submission receipt and the public status separately.
- `PRIVACY.md` files stay at their public URLs. Each `store/listing.md` is the authoritative listing, permission and reviewer copy.
- PRs state the change and how it was verified. Stop any preview server afterward. User guidance goes in README.md and agent rules here; ask before adding another document.
