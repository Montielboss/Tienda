import { useMemo } from 'react';
import { Link } from 'react-router';
import type { ProductListItem } from '@/api/ecommerce-api';
import { ProductCard } from '@/components/product-card';
import { StoreTextCustomBlocks } from '@/components/store-text';
import { CATEGORIES } from '@/constants/store';
import { productCategory } from '@/lib/product-category';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreCombos } from '@/components/store-combos';
import { useLiveProducts } from '@/hooks/use-live-products';

export function ProductCategoryRows({ products, unavailable }: { products: ProductListItem[]; unavailable: boolean }) {
    const { settings } = useStoreSettings();
    const liveProducts = useLiveProducts(products);
    const visibleProducts = useMemo(() => {
        const visible = settings.catalog.showOutOfStock
            ? liveProducts
            : liveProducts.filter(product => product.stockAvailable !== 0);
        const categories = [...new Set(visible.map(productCategory))].sort((a, b) => {
            const aIndex = CATEGORIES.indexOf(a);
            const bIndex = CATEGORIES.indexOf(b);
            if (aIndex === -1 && bIndex === -1) return a.localeCompare(b, 'es');
            if (aIndex === -1) return 1;
            if (bIndex === -1) return -1;
            return aIndex - bIndex;
        });
        return categories.flatMap(category => visible.filter(product => productCategory(product) === category));
    }, [liveProducts, settings.catalog.showOutOfStock]);

    return (
        <section id="seleccion" aria-label="Productos">
            {unavailable
                ? <div className="home-catalog-message">El catálogo no está disponible en este momento. <Link to="/tienda" className="underline">Volver a intentar</Link></div>
                : visibleProducts.length
                    ? visibleProducts.map(product => <div key={product.id} className="home-product-item"><ProductCard product={product} /></div>)
                    : <p className="home-catalog-message">Estamos preparando nuestra primera selección. Vuelve pronto.</p>}
            <div className="home-catalog-extras">
                <StoreCombos products={visibleProducts} />
                <StoreTextCustomBlocks section="product-actions" className="mt-6" />
            </div>
        </section>
    );
}
