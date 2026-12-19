export function useCookieBanner() {
  return {
    isOpen: false,
    isCustomizing: false,
    choices: { analytics: false, marketing: false, platformAnalytics: false },
    rejectOptional: () => {},
    saveChoices: () => {},
    customize: () => {},
    acceptAll: () => {},
    setChoice: () => {},
  };
}
