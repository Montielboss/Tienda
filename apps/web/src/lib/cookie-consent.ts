export const COOKIE_NOTICE_KEY = 'estamar-cookie-notice-v1';
export const COOKIE_NOTICE_EVENT = 'estamar:open-cookie-notice';

export function openCookiePreferences() {
    window.dispatchEvent(new Event(COOKIE_NOTICE_EVENT));
}
