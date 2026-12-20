import { Link } from 'react-router';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { HERO_IMAGE, HERO_SRCSET } from '@/constants/store';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreText, StoreTextCustomBlocks } from '@/components/store-text';
import type { StoreTextBlock } from '@/lib/store-settings';

function orderedBlocks(blocks: StoreTextBlock[], section: StoreTextBlock['section']) {
    return blocks.filter(block => block.section === section).sort((a, b) => a.order - b.order);
}

function shippingMessage(freeShippingFrom: number | null, shippingCost: number | null) {
    if (freeShippingFrom !== null) return `Envío gratis en compras desde $${freeShippingFrom.toFixed(2)} MXN.`;
    if (shippingCost !== null) return `Envíos desde $${shippingCost.toFixed(2)} MXN.`;
    return 'Consulta las opciones de envío por WhatsApp.';
}

function renderHeroBlock(block: StoreTextBlock, settings: ReturnType<typeof useStoreSettings>['settings']) {
    if (block.id === 'hero-kicker') {
        return <StoreText key={block.id} id={block.id} fallback="UNA TIENDA. MUCHAS POSIBILIDADES." as="p" className="eyebrow mb-5 flex items-center gap-2" />;
    }
    if (block.id === 'hero-title') {
        return <StoreText key={block.id} id={block.id} fallback={'Dale impulso\na tu día a día.'} as="h1" className="font-extrabold leading-[.97] tracking-[-.065em]" />;
    }
    if (block.id === 'store-description') {
        return <StoreText key={block.id} id={block.id} fallback={settings.store.description} as="p" className="mb-6 max-w-[330px] leading-7" />;
    }
    if (block.id === 'shipping-notice') {
        return <StoreText key={block.id} id={block.id} fallback={shippingMessage(settings.orders.freeShippingFrom, settings.orders.shippingCost)} as="p" className="mb-5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm" />;
    }
    if (block.id === 'hero-cta') {
        return <Link key={block.id} to="/tienda" className="primary-button"><StoreText id={block.id} fallback="Explorar la tienda" /> <ArrowUpRight size={18} /></Link>;
    }
    return <StoreText key={block.id} id={block.id} fallback={block.text} as="p" className="mb-4 max-w-xl leading-7" />;
}

export function Hero() {
    const { settings } = useStoreSettings();
    const cover = settings.store.coverUrl || HERO_IMAGE;
    const leftBlocks = orderedBlocks(settings.contentBlocks, 'hero-left');
    const rightBlocks = orderedBlocks(settings.contentBlocks, 'hero-right');

    return (
        <section className="site-width pb-10 pt-12 md:pt-16">
            <div className="entry-reveal mb-9 grid items-end gap-7 md:grid-cols-[1.5fr_1fr]">
                <div>{leftBlocks.map(block => renderHeroBlock(block, settings))}</div>
                <div className="pb-1 md:pl-8">
                    {rightBlocks.map(block => renderHeroBlock(block, settings))}
                </div>
            </div>
            <div className="hero-media bracket-frame entry-reveal relative overflow-hidden rounded-lg bg-muted" style={{ animationDelay: '100ms' }}>
                <img
                    src={cover}
                    srcSet={cover === HERO_IMAGE ? HERO_SRCSET : undefined}
                    sizes="(min-width: 1536px) 1440px, 94vw"
                    alt={`Portada de ${settings.store.name}`}
                    fetchPriority="high"
                    className="h-[240px] w-full object-cover sm:h-[300px] md:h-[330px]"
                />
                <div className="absolute bottom-7 left-7 max-w-[160px] text-[#36444d]">
                    <StoreText id="hero-image-kicker" fallback={`LA SELECCIÓN ${settings.store.name.toLocaleUpperCase()}`} as="p" className="eyebrow text-[9px]" />
                    <StoreText id="hero-image-title" fallback={'Encuentra tu\nsiguiente favorito.'} as="p" className="mt-2 text-[22px] font-medium leading-tight tracking-tight" />
                    <StoreTextCustomBlocks section="hero-image" className="mt-2 text-xs" />
                </div>
                <StoreText id="hero-image-badge" fallback="EST. 2026" as="span" className="absolute right-7 top-6 text-[10px] tracking-widest text-[#36444d]" />
            </div>
            <div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground">
                <StoreText id="hero-bottom-tagline" fallback="PARA ENTRENAR. PARA SALIR. PARA TODOS LOS DÍAS." as="p" />
                <a href="#seleccion" className="flex items-center gap-2"><StoreText id="hero-bottom-link" fallback="Descubre más" /> <ArrowDown size={13} /></a>
            </div>
            <StoreTextCustomBlocks section="hero-bottom" className="mt-2 text-xs text-muted-foreground" />
        </section>
    );
}
