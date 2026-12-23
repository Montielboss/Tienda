import type { ProductListItem } from '@/api/ecommerce-api';
import { Hero } from '@/components/home/hero';
import { ProductCategoryRows } from '@/components/home/product-category-rows';
import { ComingSoon } from '@/components/home/coming-soon';
import { ShoppingGuide } from '@/components/home/shopping-guide';
import '@/components/home/home-design.css';

export function StoreHomeContent({ products, unavailable }: { products: ProductListItem[]; unavailable: boolean }) {
    return (
        <main className="home-page">
            <Hero />
            <ProductCategoryRows products={products} unavailable={unavailable} />
            <ComingSoon />
            <ShoppingGuide />
        </main>
    );
}
