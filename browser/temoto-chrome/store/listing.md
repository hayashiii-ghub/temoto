# Chrome Web Store submission copy

This is the authoritative listing, permission, privacy-disclosure and reviewer copy. It is for version **1.3.0**, submitted on **2026-12-25** and awaiting review. Version **1.2.6** is live with [the copy at `ec9920a`](https://github.com/hayashiii-ghub/temoto/blob/ec9920a32af3244b419d8dfa5aa80bad4fb99d6c/browser/temoto-chrome/store/listing.md).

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
- Website access on HTTP(S) pages: Loads local Video Speed shortcuts and badges in page frames. The packaged badge font is available to HTTP(S) pages; it does not request a remote font service. The handler ignores editable fields and modifier-key combinations and does not record keystrokes or transmit page content. Explicitly opted-in top-level pages may also use the limited availability/video-speed bridge. A top-level page script reads only Chrome's light or dark appearance, which selects the toolbar icon.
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

The 1.3.0 screenshots, redrawn on 2026-12-25, are the built popup's own screens, edge to edge like the website's share image. Only the width of the popup differs, to fill the frame, and only the colors picked in Color Picker bring color. They are RGB PNGs without alpha, because JPEG would shift the color whose code is printed.

- Store icon: `public/icons/icon-128.png` (128 × 128 PNG with 96px artwork, as the Store recommends).
- Screenshots for 1.3.0, in this order (1280 × 800 PNG): `store/assets/screenshot-1-tools-1280x800.png`, `screenshot-2-color-picker-1280x800.png`, `screenshot-3-screenshot-1280x800.png`, `screenshot-4-video-speed-1280x800.png`. The tool list comes first because the Store opens on the first image.
- Small promo tile for 1.3.0: `store/assets/promo-small-440x280.png` (440 × 280 PNG). It shows only the name and the three tool icons, because the Store asks for the brand here instead of a screenshot or text.
- Live with 1.2.6: the five numbered JPEG screenshots and `promo-small-440x280.jpg` in the same folder.

## Reviewer test instructions

No account or credentials are required.

**Dashboard additional instructions (174 characters; 500-character limit)**

No login required. Open temoto on an HTTP(S) page: pick/copy a color; capture Visible area/Full page, reload preview, Copy/Save PNG; use Video Speed and G/D/S on HTML5 video.

**Full reviewer test steps**

1. Open an HTTP(S) page and click the temoto toolbar icon. Confirm the launcher has exactly Color Picker, Screenshot, and Video Speed. Its controls and page overlays remain English when Chrome or the page uses another language. Change the light/dark preference and verify that the popup, capture preview and video badges follow it. Right after installation the toolbar icon is a mid-gray outline. With an HTTP(S) page open, check that it has a dark gray outline on the standard light toolbar and a light gray one on the dark toolbar, and keeps it after Chrome restarts. It can differ from the toolbar with Chrome Web Store themes and while DevTools emulates the other appearance.
2. Pick a color with Chrome's native eyedropper. Confirm HEX/RGB/HSL copy, revisit the tool, and check that only actual picks enter the latest-eight history. Selecting a history color must not create a duplicate.
3. Capture the visible area and the full page. Confirm that these are the only two capture actions, with no Capture options section. Confirm separate capture previews, image dimensions, Fit/100% zoom, Copy, and Save PNG. Reload a preview within an hour to confirm it retains its own capture; its Close action deletes that capture.
4. On a page with HTML5 video, use the popup and G/D/S shortcuts. Confirm commands stay within 0.25–5× and controls/badges follow actual page rate changes. Changing or inserting a video must keep its own rate; external rates outside the control range must be displayed accurately. Editable fields and modifier combinations must keep normal typing behavior. A page without video shows No video.
5. Optional video bridge check: use the opted-in fixture to check extension availability and set video speed in the requesting tab. Confirm that it exposes no screenshots, picked colors, preferences, or other-tab controls.

## Submitting 1.3.0

- 2026-12-24: removed CSS and Proxy with its `proxy` permission, leaving Color Picker, Screenshot and Video Speed. The popup, capture preview and website demos now share one ruled layout. The toolbar icon now follows the gray, line width and height of Chrome's own toolbar icons and switches with Chrome's light or dark appearance; a mid-gray outline stands in until the first web page loads. The Store icon, the popup and the website use the same line mark.
- A proxy left on in 1.2.6 stays on after the update, and the new version cannot clear it. Select Off in 1.2.6 first, or remove temoto from Chrome.
- 2026-12-24: set version **1.3.0** in `package.json`, the source manifest and the version test. `bun run test` passed 117 tests, and `bun run package` verified the build.
- Store ZIP: `release/temoto-v1.3.0.zip`, **136,721 bytes**, SHA-256 `830ad70682c6ab973b651b5f9fa38819c9670faebfdf7301bee88d3618b412fa`. Its manifest is 1.3.0 without `key` and asks for `activeTab`, `scripting`, `storage` and `clipboardWrite`; every other file matches the build. The unpacked ZIP passed 11 popup, shortcut, badge and capture checks in Chromium, in light and in dark.
- 2026-12-25: the owner tried this version in Chrome and reported no problems with Color Picker, Screenshot or Video Speed.
- 2026-12-25, 10:53 JST: submitted for review with the ZIP, the four screenshots, the promo tile, the 128px icon and the text above; the five old screenshots are gone from the draft. The dashboard then showed the draft as awaiting review. It becomes public automatically once approved.
- Keep these dashboard settings: the Website content and Web history disclosures, no remote code, the three certifications, free, public, all regions, and automatic publication after approval.

## Release history

“Seen” is the day the version was first checked as public. A dash means the date is not known here.

| Version | Submitted | Public | Change |
| --- | --- | --- | --- |
| 1.3.0 | 2026-12-25 | in review | Three tools, one ruled design, a toolbar icon that follows Chrome's light or dark appearance, and four new screenshots |
| 1.2.6 | 2026-10-30, images 2026-11-30 | seen 2026-12-24 | Larger toolbar icon, then five new screenshots |
| 1.2.5 | 2026-10-29 | 2026-10-30 | New app logo and icon colors |
| 1.2.4 | 2026-10-28 | 2026-10-29 | Square corners, no pale fringe around the icon |
| 1.2.2 | — | seen 2026-10-28 | Follows the browser's light or dark appearance |
| 1.2.1 | 2026-10-15 | — | Font-loading fix and a shorter listing |
| 1.2.0 | — | seen 2026-10-15 | Added Proxy and unpublished the separate temoto Proxy extension |

Full records, the former Japanese copy and links to older notes are in [this file at `5305ac4`](https://github.com/hayashiii-ghub/temoto/blob/5305ac4d8d24bc05da37519eed70b590640c4010/browser/temoto-chrome/store/listing.md).
