import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { openCookiePreferences } from '@/lib/cookie-consent';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreText, useOptionalStoreTextEditor } from '@/components/store-text';

export function SiteFooter() {
    const { settings } = useStoreSettings();
    const editor = useOptionalStoreTextEditor();
    const brand = <><StoreText id="store-name" fallback={settings.store.name} as="span" className="text-2xl font-extrabold tracking-tight" /></>;
    const footerBlocks = settings.contentBlocks
        .filter(block => block.section === 'footer')
        .sort((a, b) => a.order - b.order);

    return (
        <footer className="site-footer py-12">
            <div className="site-width">
                <div className="grid gap-10 border-b border-border pb-10 md:grid-cols-[2fr_1fr_1fr]">
                    <div>
                        {editor ? (
                            <div className="flex items-center gap-2 text-2xl">
                                {settings.store.logoUrl ? <img src={settings.store.logoUrl} alt="" className="h-9 max-w-24 object-contain" /> : <ArrowUpRight size={30} />}
                                {brand}
                            </div>
                        ) : (
                            <Link to="/" className="flex items-center gap-2 text-2xl">
                                {settings.store.logoUrl ? <img src={settings.store.logoUrl} alt="" className="h-9 max-w-24 object-contain" /> : <ArrowUpRight size={30} />}
                                {brand}
                            </Link>
                        )}
                        <StoreText id="store-description" fallback={settings.store.description} as="p" className="mt-4 max-w-xs text-sm leading-relaxed" />
                    </div>
                    <div>
                        <h2 className="eyebrow mb-4">Explora</h2>
                        <div className="flex flex-col gap-3 text-sm"><Link to="/tienda">Todos los productos</Link><Link to="/tienda?categoria=Proteínas">Proteínas y deporte</Link><Link to="/#proximamente">Próximos lanzamientos</Link></div>
                    </div>
                    <div>
                        <h2 className="eyebrow mb-4">Tu compra</h2>
                        <div className="flex flex-col gap-3 text-sm"><Link to="/carrito">Mi carrito</Link><Link to="/#preguntas">Pagos y preguntas</Link><Link to="/informacion">Información y privacidad</Link><button onClick={openCookiePreferences} className="text-left">Configurar cookies</button></div>
                    </div>
                </div>
                <div className="flex flex-col justify-between gap-3 pt-6 text-[11px] text-muted-foreground sm:flex-row">
                    <p>© 2026 {settings.store.name}. Todos los derechos reservados.</p>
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
