((): void => {
  // Incognito pages report the device's appearance, not their own dark window's.
  if (chrome.extension.inIncognitoContext) return;
  // Pages follow Chrome's own light or dark setting, as the toolbar does. An
  // offscreen document follows only the device.
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const save = (): void => {
    // An updated extension leaves this script in open pages without its APIs.
    if (chrome.runtime?.id) void chrome.storage.local.set({ darkToolbar: dark.matches });
  };
  save();
  dark.addEventListener("change", save);
})();
