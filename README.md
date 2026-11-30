# temoto

A Chrome extension with Color Picker, Screenshot, CSS inspection, Video Speed, and Proxy switching.

- [Website](https://temoto.shigoto.dev)
- [Install from Chrome Web Store](https://chromewebstore.google.com/detail/temoto-for-chrome/gcncgknjklghkoeiapcbdghodepnllid)
- [Privacy policy](browser/temoto-chrome/PRIVACY.md)

Open temoto from Chrome's toolbar and choose a tool. Proxy affects all regular Chrome windows; saving a new profile does not activate it, and Off clears temoto's override.

The toolbar icon uses a fixed dark outline on a white panel, with transparent corners. Its appearance may vary with custom Chrome themes.

For legacy temoto Proxy users, select Off in the old extension before recreating needed Fixed/PAC URL profiles in temoto. Existing legacy profiles remain available in the [retained source](browser/temoto-proxy/), covered by its [privacy policy](browser/temoto-proxy/PRIVACY.md).

## Development

Everything builds and runs in Docker Compose ([`compose.yaml`](compose.yaml), image `dev-environment:0.4.0` with Node.js 26.13.1 and Bun 1.4.5, built from `dev-environment/` in `hayashiii-ghub/dotfiles`). Versions follow `site/.node-version`, `site/.bun-version` and each `packageManager`. Start Docker Desktop and run commands from the repository root. Dependencies and cache stay in named volumes.

## Extensions

The `chrome` service works in `browser/temoto-chrome/` and the `proxy` service in the legacy `browser/temoto-proxy/`.

```sh
docker compose run --rm chrome bun install --frozen-lockfile
docker compose run --rm chrome bun run test
docker compose run --rm chrome bun run build
```

Load `browser/temoto-chrome/dist/client` in Chrome with **Load unpacked** (`chrome://extensions`, Developer mode). `docker compose run --rm chrome bun run package` writes the Store ZIP to `browser/temoto-chrome/release/`. For the legacy extension, run `docker compose run --rm proxy bun install --frozen-lockfile` and `docker compose run --rm proxy bun run check`.

## Website on Cloudflare

The website in `site/` uses the `dev` service. `site/package.json` and `site/bun.lock` pin cf `1.0.0-rc.5` and Wrangler `4.168.0`. The default configuration targets `temoto-site-preview` without a custom domain. Explicit `--mode production` selects `temoto-site` and binds `temoto.shigoto.dev`, which Cloudflare serves. Run:

```sh
docker compose run --rm dev bun install --frozen-lockfile
docker compose run --rm dev bun run check
docker compose run --rm dev bun run test
docker compose run --rm dev bun run cf:check
docker compose run --rm --service-ports dev bun run cf:dev
```

Open `http://localhost:8794`. Ctrl+C stops the preview and removes the container. `cf:check` rebuilds the site and the Cloudflare Build Output under `site/.cloudflare/`, then validates deployment without uploading.

Manual deploys also run the cf pinned in `site/` inside Docker. The first time, run `docker compose run --rm dev node node_modules/cf/bin/cf auth login --no-browser` and approve the shown code in a browser; the login stays only in this project's `home` volume. To publish to the preview Worker, run `docker compose run --rm dev bun run cf:build`, then `docker compose run --rm dev node node_modules/cf/bin/cf deploy --prebuilt --worker temoto-site-preview`. This changes no custom domain or DNS.

Build and dry-run production with `docker compose run --rm dev bun run cf:check:production`. Both modes share one Build Output directory, so rebuild the intended mode immediately before a deploy. cf rc.5 rejects an explicitly mismatched mode, but omitting the mode trusts Build Output; both check scripts pass the expected `--worker`. After review, deploy production with `docker compose run --rm dev node node_modules/cf/bin/cf deploy --prebuilt --mode production --worker temoto-site`. It also applies the production custom domain, so treat it as a live DNS change and keep the domain declaration in source.

Cloudflare Workers Builds publishes `main` only. Set the root directory to `site/`; Node.js and Bun come from `site/.node-version` and `packageManager` (26.13.1, 1.4.5), so do not set `NODE_VERSION` or `BUN_VERSION` in the dashboard. Use build command `bun run check && bun run test && bun run cf:build:production` and deploy command `node node_modules/cf/bin/cf deploy --prebuilt --mode production --worker temoto-site`.

[MIT License](LICENSE)
