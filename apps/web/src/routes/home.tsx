import type { Route } from './+types/home';
import { seo } from '@/lib/seo';
import { PAGE_SEO, storeSchema } from '@/lib/seo-shared.mjs';
import { getProducts, EcommerceApiError } from '@/api/ecommerce-api';
import { StoreHomeContent } from '@/components/home/store-home-content';

export function meta({ matches, location }: Route.MetaArgs) {
    return seo({ matches, location }, { ...PAGE_SEO['/'], jsonLd: storeSchema() });
}
export async function clientLoader() {
    try { const { products } = await getProducts({ sort_by: 'order', order: 'ASC', exclude_types: 'subscription' }); return { products, unavailable: false }; }
    catch (error) { if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 }); return { products: [], unavailable: true }; }
}
export default function HomePage({ loaderData }: Route.ComponentProps) {
    return <StoreHomeContent products={loaderData.products} unavailable={loaderData.unavailable} />;
}
