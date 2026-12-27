# Chrome Web Store submission copy

This is the authoritative listing, permission, privacy-disclosure and reviewer copy. It is for version **1.4.0**, submitted on 2026-12-27 and **in review**. Version **1.3.0** is live with [the copy at `1ee2c61`](https://github.com/hayashiii-ghub/temoto/blob/1ee2c61b84b0d63e650734c195fd2de7f685f539/browser/temoto-chrome/store/listing.md).

Item ID: `gcncgknjklghkoeiapcbdghodepnllid`

## Product details

**Name**

temoto

**Language**

English only. The package contains only `_locales/en`; do not add another catalog.

**Category**

The closest current category for developer tools.

**Summary**

Color Picker, screenshots and video speed.

**Detailed description**

Three tools, close at hand. Automatically follows your browser’s light or dark appearance.

• Color Picker — Pick a color and copy HEX, RGB or HSL.
• Screenshot — Capture the visible area or full page. Copy or save a PNG.
• Video Speed — Adjust playback speed with popup controls or G / D / S shortcuts.

No account, ads or analytics. Page content, screenshots and settings are not sent to the developer.

Support: https://github.com/hayashiii-ghub/temoto/issues

## Privacy practices

**Single purpose description**

Provide a compact local browser-work toolkit for web developers: pick colors, capture the page, and control video playback.

**Permission justifications**

- `activeTab`: Grants temporary access to the current tab when the user opens temoto through Chrome, supporting requested page tools.
- `scripting`: Reads current-page/video state, applies user-requested video speeds and prepares captures.
- Website access on HTTP(S) pages: Loads local Video Speed shortcuts and badges in page frames. The handler ignores editable fields and modifier-key combinations and does not record keystrokes or transmit page content. Explicitly opted-in top-level pages may also use the limited availability/video-speed bridge. A top-level page script reads only Chrome's light or dark appearance, which selects the toolbar icon.
- `storage`: Saves the last picked color, up to eight recent colors, preferred color format, and Chrome's light or dark appearance locally. Temporary capture coordination metadata uses browser-session storage.
- `clipboardWrite`: Copies user-selected color values and screenshots.

**Data-use disclosure guidance**

- Disclose local website-content handling because screenshot pixels are processed.
- Disclose current-page information because URL, origin, hostname, title, and video state are read for the tools; no browsing-history log is retained.
- Disclose local picked-color history and preferences. Playback rates are observed in memory rather than carried into later videos.
- Screenshots are kept by capture ID in local IndexedDB for preview reload. The preview's Close action deletes that capture; otherwise it expires after one hour. Expired records are removed on the next capture save or load.
- State that data is not uploaded to the developer or used for advertising, analytics, or unrelated purposes. The opted-in video bridge returns only its limited results to the requesting page.
- Complete each dashboard disclosure and Limited Use certification truthfully for the final release package.

**Privacy policy URL**

https://github.com/hayashiii-ghub/temoto/blob/main/browser/temoto-chrome/PRIVACY.md

## Graphic assets

The screenshots, redrawn on 2026-12-27, show the built popup in the website demo's browser frame, edge to edge like the website's share image: dark Chrome over a white page, so that the popup stands out. The popup keeps its square shape and its place in all four, so that only its content changes. Only the colors in Color Picker bring color. They are RGB PNGs without alpha, because JPEG would shift the color whose code is printed.

- Store icon: `public/icons/icon-128.png` (128 × 128 PNG with 96px artwork, as the Store recommends).
- Screenshots, in this order (1280 × 800 PNG): `store/assets/screenshot-1-tools-1280x800.png`, `screenshot-2-color-picker-1280x800.png`, `screenshot-3-screenshot-1280x800.png`, `screenshot-4-video-speed-1280x800.png`. The list of tools comes first because the Store opens on the first image.
- Small promo tile: `store/assets/promo-small-440x280.png` (440 × 280 PNG). It shows only the brand, as the Store asks: the mark and the name over the three tool icons, in dark, nearly square cells.
- Live with 1.3.0: the files of the same names [at `1ee2c61`](https://github.com/hayashiii-ghub/temoto/tree/1ee2c61b84b0d63e650734c195fd2de7f685f539/browser/temoto-chrome/store/assets).

## Reviewer test instructions

No account or credentials are required.

**Dashboard additional instructions (174 characters; 500-character limit)**

No login required. Open temoto on an HTTP(S) page: pick/copy a color; capture Visible area/Full page, reload preview, Copy/Save PNG; use Video Speed and G/D/S on HTML5 video.

**Full reviewer test steps**

1. Open an HTTP(S) page and click the temoto toolbar icon. Confirm the popup is a square list of exactly three tools: Color Picker, Screenshot, and Video Speed. A tool's name opens it, the arrow goes back, and the icon beside the name does the tool's most common job at once. Its controls and page overlays remain English when Chrome or the page uses another language. Change the light/dark preference and verify that the popup, capture preview and video badges follow it. Right after installation the toolbar icon is a mid-gray outline. With an HTTP(S) page open, check that it has a dark gray outline on the standard light toolbar and a light gray one on the dark toolbar, and keeps it after Chrome restarts. It can differ from the toolbar with Chrome Web Store themes and while DevTools emulates the other appearance.
2. Click the icon beside Color Picker. Chrome's native eyedropper starts at once, and the picked color is copied and shown with the recent colors; Esc keeps the saved colors. Click the eyedropper again for another pick. Opening the tool by its name starts no eyedropper, and no color is shown before the first pick. Confirm HEX/RGB/HSL copy and revisit the tool. Check that only actual picks enter the latest-eight history. Selecting a history color must not create a duplicate.
3. Click the icon beside Screenshot to capture the visible area at once. Then open the tool by its name and capture the visible area and the full page. Confirm that these are its only two capture actions, with no Capture options section. Confirm separate capture previews, image dimensions, Fit/100% zoom, Copy, and Save PNG. Reload a preview within an hour to confirm it retains its own capture; its Close action deletes that capture.
4. On a page with HTML5 video, use the popup and G/D/S shortcuts; the icon beside Video Speed does what G does. Confirm commands stay within 0.25–5× and controls/badges follow actual page rate changes. Changing or inserting a video must keep its own rate; external rates outside the control range must be displayed accurately. Editable fields and modifier combinations must keep normal typing behavior. On a page without video both Video Speed controls are disabled, and their tooltips say so.
5. Optional video bridge check: use the opted-in fixture to check extension availability and set video speed in the requesting tab. Confirm that it exposes no screenshots, picked colors, preferences, or other-tab controls.

## 1.4.0 release record

- 2026-12-27: rebuilt the popup and the capture preview on a board of 4 × 4 square cells, keeping 1.3.0's lines and Geist, with the grays of Chrome's settings page and Material Symbols Rounded icons. Every screen of the popup now has the same size. In the list, a tool's icon does its most common job at once (pick a color, capture the visible area, switch between 1× and 1.5×) and its name opens it. Color Picker shows no color before the first pick. Video Speed is down to the rate and the S, G and D cells: the −0.05/+0.05 row and the row of speeds are gone. The website demo, its share image and the Store images follow.
- Permissions and data handling are unchanged. The video badge now uses the system font, so the bundled font is no longer exposed to web pages and the package has no web-accessible file.
- 2026-12-27: set version **1.4.0** in `package.json`, the source manifest and the version test. `bun run test` passed 103 tests, and `bun run package` verified the build.
- Store ZIP: `release/temoto-v1.4.0.zip`, **135,827 bytes**, SHA-256 `ae24b7188c7d5a78c29775faef58fa0ab3f5029e92e8c4b1695dfaac96bde8bc`. Its manifest is 1.4.0 without `key` and asks for the same four permissions as 1.3.0; every other file matches the build. The unpacked ZIP passed 18 popup, shortcut, badge and capture checks in Chromium, in light and in dark.
- 2026-12-27: the owner had this design in Chrome as a trial and approved the release.
- 2026-12-27, 22:56 JST: submitted for review with the ZIP, the four screenshots, the promo tile and a new website-access justification, which no longer mentions the badge font. The other texts, the Store icon and the dashboard settings are the same as in 1.3.0, so it becomes public automatically once approved.

## 1.3.0 release record

- 2026-12-24: removed CSS and Proxy with its `proxy` permission, leaving Color Picker, Screenshot and Video Speed. The popup, capture preview and website demos now share one ruled layout. The toolbar icon now follows the gray, line width and height of Chrome's own toolbar icons and switches with Chrome's light or dark appearance; a mid-gray outline stands in until the first web page loads. The Store icon, the popup and the website use the same line mark.
- A proxy left on in 1.2.6 stays on after the update, and the new version cannot clear it. Select Off in 1.2.6 first, or remove temoto from Chrome.
- 2026-12-24: set version **1.3.0** in `package.json`, the source manifest and the version test. `bun run test` passed 117 tests, and `bun run package` verified the build.
- Store ZIP: `release/temoto-v1.3.0.zip`, **136,721 bytes**, SHA-256 `830ad70682c6ab973b651b5f9fa38819c9670faebfdf7301bee88d3618b412fa`. Its manifest is 1.3.0 without `key` and asks for `activeTab`, `scripting`, `storage` and `clipboardWrite`; every other file matches the build. The unpacked ZIP passed 11 popup, shortcut, badge and capture checks in Chromium, in light and in dark.
- 2026-12-25: the owner tried this version in Chrome and reported no problems with Color Picker, Screenshot or Video Speed.
- 2026-12-25, 10:53 JST: submitted for review with the ZIP, the four screenshots, the promo tile, the 128px icon and the text above; the five old screenshots are gone from the draft. It became public automatically once approved, the same day.
- 2026-12-26: checked the public version. The Store page shows 1.3.0, updated on 2026-12-25, with the text above and the four screenshots, in order and identical to the originals. The copy installed from the Store has the ZIP's code, icon pictures and permissions; its manifest only gains `key` and `update_url`.
- Keep these dashboard settings: the Website content and Web history disclosures, no remote code, the three certifications, free, public, all regions, and automatic publication after approval.

## Release history

“Seen” is the day the version was first checked as public. A dash means the date is not known here.

| Version | Submitted | Public | Change |
| --- | --- | --- | --- |
| 1.3.0 | 2026-12-25 | 2026-12-25 | Three tools, one ruled design, a toolbar icon that follows Chrome's light or dark appearance, and four new screenshots |
| 1.2.6 | 2026-10-30, images 2026-11-30 | seen 2026-12-24 | Larger toolbar icon, then five new screenshots |
| 1.2.5 | 2026-10-29 | 2026-10-30 | New app logo and icon colors |
| 1.2.4 | 2026-10-28 | 2026-10-29 | Square corners, no pale fringe around the icon |
| 1.2.2 | — | seen 2026-10-28 | Follows the browser's light or dark appearance |
| 1.2.1 | 2026-10-15 | — | Font-loading fix and a shorter listing |
| 1.2.0 | — | seen 2026-10-15 | Added Proxy and unpublished the separate temoto Proxy extension |

Full records, the former Japanese copy and links to older notes are in [this file at `5305ac4`](https://github.com/hayashiii-ghub/temoto/blob/5305ac4d8d24bc05da37519eed70b590640c4010/browser/temoto-chrome/store/listing.md).
