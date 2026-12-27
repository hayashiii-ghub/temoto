# Privacy Policy for temoto

Last updated: December 26, 2026

This policy applies to temoto 1.2.0 and later. It does not confirm the behavior of earlier Chrome Web Store versions.

temoto provides Color Picker, Screenshot, and Video Speed, which operate on the page the user is viewing. Versions 1.2.0 through 1.2.6 also provide CSS and Proxy, described under [CSS and Proxy in versions 1.2.0 through 1.2.6](#css-and-proxy-in-versions-120-through-126).

## Data the extension handles

Depending on the tool, the extension may process:

- The current page URL, origin, hostname, title, the number of HTML5 videos, and their current playback rates.
- A color chosen through Chrome's screen eyedropper, its HEX/RGB/HSL representations, and the latest eight picked colors.
- Pixels from a user-requested visible-area or full-page screenshot.
- The user's preferred color format.
- After version 1.2.6, whether Chrome shows web pages in its light or dark appearance.
- On pages that explicitly opt into the optional video bridge: extension availability/version, a requested video speed, and the local operation's result.

## How data is used

Data is used only for the requested tools. temoto does not collect browsing history or record keystrokes.

- Current-page details are read when the popup opens and when video state changes so controls reflect the page's actual state.
- A local key handler processes `G`, `D`, and `S` on HTTP(S) pages without requiring the popup. It ignores editable fields and modifier-key combinations and does not retain key events. Video badges and popup controls follow each video's actual rate without applying a previously selected rate to later videos.
- On pages declaring `meta[name="temoto-webmcp"][content="enabled"]`, a local bridge lets the page check extension availability and request video-speed changes in that tab. Browsers supporting WebMCP may expose the same two actions as page tools. The bridge returns only availability/version or the speed-change result to the requesting page; it does not expose other tabs, screenshots, picked colors, or saved preferences.
- After version 1.2.6, the light or dark appearance selects the matching toolbar icon. It is read from Chrome's own setting, not from page content.
- Screenshot pixels render the local preview and the user-requested clipboard image or PNG download.

## Storage and retention

- The last picked color, up to eight unique recent colors, preferred color format, and, after version 1.2.6, the light or dark appearance are stored using `chrome.storage.local` until changed, cleared through Chrome, or removed by uninstalling the extension.
- Temporary capture coordination metadata is held in `chrome.storage.session` to prevent overlapping captures; it is not retained across browser sessions.
- Each screenshot has its own capture ID in the extension's local IndexedDB. Loading the preview does not delete it, so that preview can reload. The preview's Close action deletes its capture. A capture expires one hour after creation; expired records are deleted on the next capture save or load. Closing the browser tab directly can leave the record until that expiry cleanup.
- Current-page details and video state are processed in memory and are not saved as a browsing log. Selected playback rates are not carried into later videos.
- Copy and PNG download actions place the result in the user's clipboard or chosen download location, where it follows the user's own retention choices.

## Data sharing and transmission

temoto does not upload page content, screenshots, colors, or settings to the developer. The optional video bridge returns only the limited local results described above to the requesting page. temoto does not use accounts, analytics, or advertising, sell data, or use data for creditworthiness or lending. All executable code is bundled with the extension.

## Permissions

- `activeTab`: temporarily access the current tab after the user opens the extension through Chrome.
- `scripting`: detect/control video and prepare requested captures.
- `storage`: save picked colors, the recent color history, preferred color format, and the light or dark appearance locally; hold temporary capture coordination metadata in session storage.
- `clipboardWrite`: copy user-selected color values and screenshots.
- Website access on HTTP(S) pages: load local Video Speed shortcuts and badges in page frames, enable the limited video bridge on explicitly opted-in top-level pages, and read Chrome's light or dark appearance for the toolbar icon. Through version 1.3.0, a bundled font is exposed to these pages only to render the local video badge; no remote font service is used. This access is not used to transmit browsing activity or page content.

Color picking and screenshots remain user initiated. temoto does not request `webRequest`, `webRequestAuthProvider`, or site-data-clearing access.

## User control

Users choose each tool and can delete a screenshot with its preview's Close action. Chrome provides controls to clear extension data, manage site access, or uninstall temoto.

## CSS and Proxy in versions 1.2.0 through 1.2.6

CSS reads a selected element's dimensions, computed spacing, typography, colors, borders, and a generated unique CSS selector to render the inspector and copy the declarations or selector the user requests. It uses `scripting` and `clipboardWrite`, starts only when the user selects it, and exits with Esc. Results are processed in memory.

Proxy uses the `proxy` permission to read, apply, verify, and clear a user-selected configuration for regular Chrome windows. It affects browser-wide routing rather than a single tab, uses `regular_only`, and does not configure incognito.

- It handles user-entered profile names, a single fixed endpoint or PAC URL, selected profile state, and Chrome's effective proxy setting. It stores no authentication usernames or passwords, performs no connection diagnostics, and provides no custom authentication handler.
- Adding or saving an inactive profile does not change routing. Selecting a profile applies it, and saving edits to the active profile uses Save & reapply to update its current setting. Off clears temoto's override; it does not force direct mode or erase another provider's settings.
- Chrome keeps an active profile's setting after an update to a later version, which cannot change it. Select Off before updating, or remove temoto from Chrome to clear it.
- Profile names, fixed endpoints or PAC URLs, and selected profile state are stored in `chrome.storage.local` until edited, deleted, cleared through Chrome, or removed by uninstalling temoto. Updating to a later version leaves them in storage, unused. There is no automatic import from the legacy Proxy extension, and its existing storage is not changed.
- Unfinished editor fields are kept without passwords in `chrome.storage.session` for the current Chrome session and restored when the popup reopens. Save, Cancel, or Delete clears the draft. Drafts alone do not change the effective proxy setting.
- When the user activates a profile, Chrome routes browser traffic through that user-supplied proxy; the proxy operator handles that traffic. Chrome may fetch a user-supplied PAC URL to apply its routing script. temoto does not inspect or record those traffic contents.

## Limited Use

Information received from Chrome APIs is used only for temoto's stated user-facing tools, following the Chrome Web Store User Data Policy and its Limited Use requirements. It is not transferred for unrelated purposes.

## Changes and contact

We will update this policy if the extension's data handling changes. Questions can be submitted through the project's [GitHub issue tracker](https://github.com/hayashiii-ghub/temoto/issues).
