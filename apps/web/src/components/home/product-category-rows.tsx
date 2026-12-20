import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import type { ProductListItem } from '@/api/ecommerce-api';
import { ProductCard } from '@/components/product-card';
import { StoreText, StoreTextCustomBlocks } from '@/components/store-text';
import { CATEGORIES } from '@/constants/store';
import { productCategory } from '@/lib/product-category';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreCombos } from '@/components/store-combos';
import { useLiveProducts } from '@/hooks/use-live-products';

const CATEGORY_TITLE_IDS: Record<string, string> = {
    Proteínas: 'category-proteins-title',
    Ropa: 'category-clothing-title',
    Tecnología: 'category-technology-title',
    Accesorios: 'category-accessories-title',
    Tenis: 'category-sneakers-title',
};

function ProductRow({ category, products }: { category: string; products: ProductListItem[] }) {
    const rowRef = useRef<HTMLDivElement>(null);
    const [canScrollBack, setCanScrollBack] = useState(false);
    const [canScrollForward, setCanScrollForward] = useState(false);

    useEffect(() => {
        const row = rowRef.current;
        if (!row) return;

        const updateScrollState = () => {
            setCanScrollBack(row.scrollLeft > 1);
            setCanScrollForward(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
        };
        updateScrollState();
        row.addEventListener('scroll', updateScrollState, { passive: true });
        window.addEventListener('resize', updateScrollState);
        return () => {
            row.removeEventListener('scroll', updateScrollState);
            window.removeEventListener('resize', updateScrollState);
        };
    }, [products.length]);

    function scrollByCard(direction: -1 | 1) {
        const row = rowRef.current;
        const card = row?.firstElementChild;
        if (!row || !(card instanceof HTMLElement)) return;
        const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
        row.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: 'smooth' });
    }

    return (
        <section className="relative" aria-label={`Productos de ${category}`}>
            <div className="mb-4 flex items-center justify-between gap-4">
                <h3 className="text-xl font-semibold tracking-tight">{CATEGORY_TITLE_IDS[category]
                    ? <StoreText id={CATEGORY_TITLE_IDS[category]} fallback={category} />
                    : category}</h3>
                <Link to={`/tienda?categoria=${encodeURIComponent(category)}`} className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary">
                    <StoreText id="category-rows-link" fallback="Ver categoría" /> <ArrowUpRight size={15} />
                </Link>
            </div>
            <div
                ref={rowRef}
                className="product-row-scroll flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth py-1"
            >
                {products.map(product => (
                    <div className="w-[44%] shrink-0 snap-start snap-always sm:w-[42%] lg:w-[23%]" key={product.id}>
                        <ProductCard product={product} />
                    </div>
                ))}
            </div>
            <button
                type="button"
                aria-label={`Ver productos anteriores de ${category}`}
                className={`absolute -left-5 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-opacity md:flex ${canScrollBack ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                disabled={!canScrollBack}
                onClick={() => scrollByCard(-1)}
            ><ArrowLeft size={18} /></button>
            <button
                type="button"
                aria-label={`Ver más productos de ${category}`}
                className={`absolute -right-5 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-opacity md:flex ${canScrollForward ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                disabled={!canScrollForward}
                onClick={() => scrollByCard(1)}
            ><ArrowRight size={18} /></button>
        </section>
    );
}

export function ProductCategoryRows({ products, unavailable }: { products: ProductListItem[]; unavailable: boolean }) {
    const { settings } = useStoreSettings();
    const liveProducts = useLiveProducts(products);
    const visibleProducts = useMemo(
        () => settings.catalog.showOutOfStock ? liveProducts : liveProducts.filter(product => product.stockAvailable !== 0),
        [liveProducts, settings.catalog.showOutOfStock],
    );
    const groups = useMemo(() => {
        const byCategory = new Map<string, ProductListItem[]>();
        for (const product of visibleProducts) {
            const category = productCategory(product);
            byCategory.set(category, [...(byCategory.get(category) ?? []), product]);
        }

        return [...byCategory.entries()].sort(([a], [b]) => {
            const aIndex = CATEGORIES.indexOf(a);
            const bIndex = CATEGORIES.indexOf(b);
            if (aIndex === -1 && bIndex === -1) return a.localeCompare(b, 'es');
            if (aIndex === -1) return 1;
            if (bIndex === -1) return -1;
            return aIndex - bIndex;
        });
    }, [visibleProducts]);

    return (
        <section id="seleccion" className="site-width py-16 md:py-20">
            <div className="mb-8">
                <StoreText id="category-rows-kicker" fallback="BIEN ELEGIDOS, PARA TI" as="p" className="eyebrow mb-3 text-muted-foreground" />
                <StoreText id="category-rows-title" fallback="Explora por categoría." as="h2" className="section-title" />
                <StoreTextCustomBlocks section="category-rows" className="mt-3" />
            </div>
            {unavailable
                ? <div className="border-y border-border py-10 text-sm text-muted-foreground"><StoreText id="category-rows-unavailable" fallback="El catálogo no está disponible en este momento." /> <Link to="/tienda" className="underline"><StoreText id="category-rows-retry" fallback="Volver a intentar" /></Link></div>
                : groups.length
                    ? <div className="space-y-10 md:space-y-12">{groups.map(([category, items]) => <ProductRow key={category} category={category} products={items} />)}</div>
                    : <p className="py-10 text-muted-foreground"><StoreText id="category-rows-empty" fallback="Estamos preparando nuestra primera selección. Vuelve pronto." /></p>}
            <StoreCombos products={visibleProducts} />
            <StoreTextCustomBlocks section="product-actions" className="mt-6" />
        </section>
    );
}
