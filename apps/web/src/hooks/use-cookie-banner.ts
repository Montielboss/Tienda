import { useEffect, useState } from 'react';
import { COOKIE_NOTICE_EVENT, COOKIE_NOTICE_KEY } from '@/lib/cookie-consent';

export function useCookieBanner() {
    const [isOpen, setIsOpen] = useState(false);
    useEffect(() => {
        try { setIsOpen(localStorage.getItem(COOKIE_NOTICE_KEY) !== 'accepted'); }
        catch { setIsOpen(true); }
        const reopen = () => setIsOpen(true);
        window.addEventListener(COOKIE_NOTICE_EVENT, reopen);
        return () => window.removeEventListener(COOKIE_NOTICE_EVENT, reopen);
    }, []);
    function accept() {
        try { localStorage.setItem(COOKIE_NOTICE_KEY, 'accepted'); } catch { /* Storage may be unavailable. */ }
        setIsOpen(false);
    }
    return { isOpen, accept };
}
