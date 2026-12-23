import { Link } from 'react-router';
import { StoreWordmark } from '@/components/store-wordmark';
import { CATEGORIES } from '@/constants/store';
import { categorySlug } from '@/lib/seo-shared.mjs';
import { openCookiePreferences } from '@/lib/cookie-consent';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreText, StoreTextCustomBlocks, useOptionalStoreTextEditor } from '@/components/store-text';

export function SiteFooter() {
    const { settings } = useStoreSettings();
    const editor = useOptionalStoreTextEditor();
    const brand = <StoreWordmark />;
    const footerBlocks = settings.contentBlocks
        .filter(block => block.section === 'footer' && block.id !== 'footer-copyright')
        .sort((a, b) => a.order - b.order);

    return (
        <footer className="site-footer py-12">
            <div className="site-width">
                <div className="grid gap-10 border-b border-border pb-10 md:grid-cols-[2fr_1fr_1fr]">
                    <div>
                        {editor ? (
                            <div className="flex items-center gap-2 text-2xl">
                                {brand}
                            </div>
                        ) : (
                            <Link to="/" className="flex items-center gap-2 text-2xl">
                                {brand}
                            </Link>
                        )}
                        <StoreText id="store-description" fallback={settings.store.description} as="p" className="mt-4 max-w-xs text-sm leading-relaxed" />
                    </div>
                    <div>
                        <StoreText id="footer-explore-heading" fallback="Explora" as="h2" className="eyebrow mb-4" />
                        <div className="flex flex-col gap-3 text-sm"><Link to="/tienda"><StoreText id="footer-all-products" fallback="Todos los productos" /></Link><Link to="/tienda?categoria=Proteínas"><StoreText id="footer-proteins" fallback="Proteínas y deporte" /></Link><Link to="/#proximamente"><StoreText id="footer-upcoming" fallback="Próximos lanzamientos" /></Link></div>
                    </div>
                    <div>
                        <StoreText id="footer-order-heading" fallback="Tu compra" as="h2" className="eyebrow mb-4" />
                        <div className="flex flex-col gap-3 text-sm"><Link to="/carrito"><StoreText id="footer-cart" fallback="Mi carrito" /></Link><Link to="/#preguntas"><StoreText id="footer-payments" fallback="Pagos y preguntas" /></Link><Link to="/informacion"><StoreText id="footer-information" fallback="Información y privacidad" /></Link><button onClick={editor ? undefined : openCookiePreferences} className="text-left"><StoreText id="footer-cookie-settings" fallback="Configurar cookies" /></button></div>
                        <StoreTextCustomBlocks section="footer-links" className="mt-3 flex flex-col gap-3 text-sm" />
                    </div>
                </div>
                <nav aria-label="Categorías" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border py-5 text-sm">
                    {CATEGORIES.map(category => <Link key={category} className="underline" to={'/categorias/' + categorySlug(category)}>{category}</Link>)}
                </nav>
                <nav aria-label="Información legal" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border py-5 text-sm">
                    <Link className="underline" to="/aviso-de-privacidad">Aviso de privacidad</Link>
                    <Link className="underline" to="/terminos-y-condiciones">Términos y condiciones</Link>
                    <Link className="underline" to="/envios-y-devoluciones">Envíos y devoluciones</Link>
                </nav>
                <div className="flex flex-col justify-between gap-3 pt-6 text-[11px] text-muted-foreground sm:flex-row">
                    <StoreText id="footer-copyright" fallback={`© 2026 ${settings.store.name}. Todos los derechos reservados.`} as="p" />
                    <div className="grid gap-2 text-right">
                        {footerBlocks.map(block => (
                            <StoreText key={block.id} id={block.id} fallback={block.text} as="p" className="text-[11px]" />
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
}
