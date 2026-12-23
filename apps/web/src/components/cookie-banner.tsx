import { Link, useLocation } from 'react-router';
import { useCookieBanner } from '@/hooks/use-cookie-banner';
import './cookie-banner.css';

export function CookieBanner() {
    const banner = useCookieBanner();
    const { pathname } = useLocation();
    if (!banner.isOpen || pathname === '/admin') return null;
    return (
        <aside className="cookie-notice" aria-label="Aviso de cookies">
            <p>Usamos cookies y almacenamiento local para el funcionamiento de la tienda. <Link to="/aviso-de-privacidad" className="underline">Aviso de privacidad</Link></p>
            <button type="button" onClick={banner.accept} className="shrink-0 rounded bg-[#151515] px-5 py-2 text-sm font-semibold text-white">Aceptar</button>
        </aside>
    );
}
