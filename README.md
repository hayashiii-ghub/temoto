# temoto

A Chrome extension with Color Picker, Screenshot, and Video Speed.

- [Website](https://temoto.shigoto.dev)
- [Install from Chrome Web Store](https://chromewebstore.google.com/detail/temoto-for-chrome/gcncgknjklghkoeiapcbdghodepnllid)
- [Privacy policy](browser/temoto-chrome/PRIVACY.md)

Open temoto from Chrome's toolbar. A tool's name opens it, and the icon beside the name does its most common job at once: pick a color, capture the visible area, or switch between 1× and 1.5×. A picked color is copied, and Esc cancels the pick. On pages with a video, keys also work while temoto is closed: S and D change the speed by 0.25, and G switches between 1× and 1.5×.

The toolbar icon switches with Chrome's light or dark appearance, read from open web pages. Until one has loaded, it is a gray outline that suits both. With a Chrome Web Store theme it may not match the toolbar, but it stays visible.

## Development

Everything runs in Docker Compose ([`compose.yaml`](compose.yaml)); its image is built from `dev-environment/` in `hayashiii-ghub/dotfiles`. Start Docker Desktop and run commands from the repository root. Dependencies and caches stay in named volumes.

### Extension

```sh
docker compose run --rm chrome bun install --frozen-lockfile
docker compose run --rm chrome bun run test
docker compose run --rm chrome bun run build
```

Load `browser/temoto-chrome/dist/client` in Chrome with **Load unpacked** (`chrome://extensions`, Developer mode). `docker compose run --rm chrome bun run package` writes the Store ZIP to `browser/temoto-chrome/release/`.

### Website

```sh
docker compose run --rm dev bun install --frozen-lockfile
docker compose run --rm dev bun run check
docker compose run --rm dev bun run test
docker compose run --rm dev bun run cf:check
docker compose run --rm --service-ports dev bun run dev
```

The last command serves the site at `http://localhost:8794`; Ctrl+C stops it and removes the container. `cf:check` rebuilds the site and validates the deployment without uploading.

## Publishing the website

Merging to `main` publishes https://temoto.shigoto.dev through Cloudflare Workers Builds, with these settings:

- Root directory: `site/`
- Build command: `bun run check && bun run test && bun run cf:build:production`
- Deploy command: `node node_modules/cf/bin/cf deploy --prebuilt --mode production --worker temoto-site`
- Node.js and Bun come from `site/.node-version` and `packageManager`, so do not set `NODE_VERSION` or `BUN_VERSION`.

To deploy by hand, log in once and approve the shown code in a browser. The login stays in this project's `home` volume.

```sh
docker compose run --rm dev node node_modules/cf/bin/cf auth login --no-browser
```

Both targets share one build output, so build right before each deploy. The preview Worker has no custom domain:

```sh
docker compose run --rm dev node node_modules/cf/bin/cf build --mode preview
docker compose run --rm dev node node_modules/cf/bin/cf deploy --prebuilt --mode preview --worker temoto-site-preview
```

Production also applies the custom domain, so treat it as a live DNS change:

```sh
docker compose run --rm dev bun run cf:check:production
docker compose run --rm dev node node_modules/cf/bin/cf deploy --prebuilt --mode production --worker temoto-site
```

[MIT License](LICENSE)
