import type { Route } from './+types/shop';
import { seo } from '@/lib/seo';
import { PAGE_SEO, categorySeo } from '@/lib/seo-shared.mjs';
import { getProducts, EcommerceApiError } from '@/api/ecommerce-api';
import { HERO_IMAGE } from '@/constants/store';
import { Catalog } from '@/components/shop/catalog';
export function meta({ matches, location }: Route.MetaArgs) {
    const category = new URLSearchParams(location.search).get('categoria');
    return seo({ matches, location }, { ...(category ? categorySeo(category) : PAGE_SEO['/tienda']), image: HERO_IMAGE });
}
export async function clientLoader() { try { const { products } = await getProducts({ limit: 2000, sort_by: 'order', order: 'ASC', exclude_types: 'subscription' }); return { products, unavailable: false }; } catch (error) { if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 }); return { products: [], unavailable: true }; } }
export default function Shop({ loaderData }: Route.ComponentProps) { return <main><Catalog products={loaderData.products} unavailable={loaderData.unavailable} /></main>; }
