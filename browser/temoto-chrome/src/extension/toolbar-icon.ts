let pending = Promise.resolve();

function syncToolbarIcon(): void {
  // One at a time, each reading the latest value, so a slow run cannot finish
  // last and leave an old icon.
  pending = pending.then(async () => {
    const { darkToolbar } = await chrome.storage.local.get("darkToolbar");
    // No web page has loaded yet. The manifest's gray icon suits either toolbar.
    if (darkToolbar === undefined) return;
    const icon = darkToolbar ? "icon-dark" : "icon";
    await chrome.action.setIcon({
      path: Object.fromEntries([16, 24, 32, 48].map((size) => [size, `icons/${icon}-${size}.png`])),
    });
  }).catch(console.warn);
}

export function startToolbarIconSync(): void {
  // Chrome returns to the manifest's icon each time it loads temoto. onStartup
  // wakes this worker with Chrome; an update or re-enabling starts it anyway.
  chrome.runtime.onStartup.addListener(syncToolbarIcon);
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.darkToolbar) syncToolbarIcon();
  });
  syncToolbarIcon();
}
