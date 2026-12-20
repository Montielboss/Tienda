import type { Route } from './+types/home';
import { seo } from '@/lib/seo';
import { getProducts, EcommerceApiError } from '@/api/ecommerce-api';
import { HERO_IMAGE } from '@/constants/store';
import { Hero } from '@/components/home/hero';
import { CategoryRail } from '@/components/home/category-rail';
import { ProductCategoryRows } from '@/components/home/product-category-rows';
import { ComingSoon } from '@/components/home/coming-soon';
import { ShoppingGuide } from '@/components/home/shopping-guide';
export function meta({ matches, location }: Route.MetaArgs) {
    return seo({ matches, location }, { title: 'Impulso Market — Tu rutina, tu estilo, tus favoritos', description: 'Descubre proteínas, ropa, tecnología, accesorios y tenis en Impulso Market. Una selección para entrenar, salir y dar impulso a tu día a día.', image: HERO_IMAGE, jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Impulso Market', inLanguage: 'es-MX' }, { '@context': 'https://schema.org', '@type': 'Organization', name: 'Impulso Market', description: 'Tienda de proteínas, ropa, tecnología, accesorios y tenis.' }] });
}
export async function clientLoader() {
    try { const { products } = await getProducts({ sort_by: 'order', order: 'ASC', exclude_types: 'subscription' }); return { products, unavailable: false }; }
    catch (error) { if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 }); return { products: [], unavailable: true }; }
}
export default function HomePage({ loaderData }: Route.ComponentProps) {
    return <main><Hero /><CategoryRail /><ProductCategoryRows products={loaderData.products} unavailable={loaderData.unavailable} /><ComingSoon /><ShoppingGuide /></main>;
}
