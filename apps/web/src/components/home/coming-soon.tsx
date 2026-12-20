import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { StoreText, StoreTextCustomBlocks } from '@/components/store-text';
export function ComingSoon() {
    return (
        <section id="proximamente" className="site-width mb-16 grid gap-0 overflow-hidden rounded-lg bg-secondary md:grid-cols-[.8fr_1.2fr]">
            <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden border-b border-foreground/15 md:border-b-0 md:border-r">
                <span aria-hidden="true" className="absolute text-[230px] font-extralight leading-none text-primary/25">↗</span>
                <div className="relative rotate-[-8deg] border border-primary/30 bg-background px-8 py-5 shadow-sm">
                    <StoreText id="coming-soon-left-label" fallback="EN CAMINO" as="p" className="eyebrow mb-2 text-primary" />
                    <StoreText id="coming-soon-left-title" fallback={'Más estilo.\nMás impulso.'} as="p" className="text-[32px] font-extrabold leading-[.95] tracking-tight" />
                </div>
                <StoreTextCustomBlocks section="coming-soon-left" className="absolute bottom-3 left-3 right-3 text-center text-xs" />
            </div>
            <div className="px-8 py-12 md:px-14">
                <StoreText id="coming-soon-kicker" fallback="LO MEJOR TAMBIÉN ESTÁ POR VENIR" as="p" className="eyebrow mb-5" />
                <StoreText id="coming-soon-title" fallback={'Una tienda que\ncrece contigo.'} as="h2" className="section-title max-w-md" />
                <StoreText id="coming-soon-description" fallback="Empezamos con lo esencial. Pronto sumaremos más ropa, tenis y nuevos hallazgos de tecnología. Nuestra selección no se queda quieta. Tú tampoco." as="p" className="mb-7 mt-5 max-w-md text-sm leading-7 text-secondary-foreground" />
                <Link to="/tienda" className="inline-flex items-center gap-5 border-b border-primary pb-2 text-xs">
                    <StoreText id="coming-soon-link" fallback="Descubre lo que ya llegó" /> <ArrowUpRight size={17} />
                </Link>
                <StoreTextCustomBlocks section="coming-soon-right" className="mt-4" />
            </div>
        </section>
    );
}
