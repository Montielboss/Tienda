export function openCookiePreferences() {
  // No-op stub for local development
}

export function useCookieBanner() {
  return {
    isOpen: false,
    visible: false,
    showBanner: false,
    showPreferences: false,
    acceptAll: () => {},
    rejectAll: () => {},
    savePreferences: () => {},
    openPreferences: () => {},
    close: () => {},
  };
}
