import { useEffect } from 'react';
import {
    data,
    isRouteErrorResponse,
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLocation,
} from 'react-router';
import type { Route } from './+types/root';
import stylesheet from '@/index.css?url';
import { aiReadinessEnabled } from 'virtual:horizons-ai-readiness';
import { HorizonsPreviewScripts } from './horizons-preview-scripts';
import { CartProvider } from '@/hooks/use-ecommerce-cart';
import { AddedToCartDialog } from '@/components/cart/added-to-cart-dialog';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CookieBanner } from '@/components/cookie-banner';
import { StoreSettingsProvider } from '@/hooks/use-store-settings';
import { StorePromotionsProvider } from '@/hooks/use-store-promotions';

export const links: Route.LinksFunction = () => [
    { rel: 'stylesheet', href: stylesheet, precedence: 'default' },
    { rel: 'icon', href: '/favicon-estamar.svg', type: 'image/svg+xml' },
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
    },
    {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Archivo:wght@300;400;500;600;650;700;800;900&display=swap',
    },
];

/**
 * Publishes the site's public origin, which `seo()` reads to build canonical and
 * `og:url` tags, and advertises the sitemap (and llms.txt, when AI readiness is
 * on) to crawlers that read response headers rather than HTML.
 *
 * A `meta` export can only reach server data through `matches`, and the `headers`
 * export cannot see loader data at all, so both have to travel this way.
 */
export function clientLoader({ request }: Route.ClientLoaderArgs) {
    const origin = typeof window !== 'undefined' ? window.location.origin : new URL(request.url).origin;
    return { origin };
}
clientLoader.hydrate = true as const;

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        // suppressHydrationWarning absorbs attributes injected by browser extensions
        // and theme scripts before hydration; attribute-only, one element deep. Keep both.
        <html lang="es-MX" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <Meta />
                <Links />
                <HorizonsPreviewScripts />
            </head>
            <body suppressHydrationWarning>
                <CartProvider><div id="root">{children}</div><CookieBanner /><AddedToCartDialog /></CartProvider>
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export function HydrateFallback() {
    return null;
}

export default function App() {
    const { pathname } = useLocation();
    const isAdminRoute = pathname === '/admin';

    useEffect(() => {
        document.body.classList.toggle('customer-bg', !isAdminRoute);
    }, [isAdminRoute]);

    useEffect(() => {
        document.querySelectorAll('[data-static-seo]').forEach(element => element.remove());
    }, []);

    return (
        <StoreSettingsProvider>
            <StorePromotionsProvider>
                {!isAdminRoute && <SiteHeader />}
                <Outlet />
                {!isAdminRoute && <SiteFooter />}
            </StorePromotionsProvider>
        </StoreSettingsProvider>
    );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    const isClientErrorResponse = isRouteErrorResponse(error) && error.status < 500;

    if (import.meta.env.DEV && !isClientErrorResponse) {
        return null;
    }

    let message = 'Algo no salió bien';
    let details = 'Ocurrió un error inesperado.';

    if (isRouteErrorResponse(error)) {
        message = error.status === 404 ? '404' : 'Error';
        details = error.status === 404 ? 'No encontramos la página que buscas.' : details;
    }

    return (
        <main>
            <h1>{message}</h1>
            <p>{details}</p>
        </main>
    );
}
