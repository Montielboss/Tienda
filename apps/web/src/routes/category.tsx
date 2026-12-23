import type { Route } from './+types/category';
import { getProducts } from '@/api/ecommerce-api';
import { Catalog } from '@/components/shop/catalog';
import { CATEGORIES } from '@/constants/store';
import { productCategory } from '@/lib/product-category';
import { categorySlug, categorySeo } from '@/lib/seo-shared.mjs';
import { seo } from '@/lib/seo';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
    const { products } = await getProducts();
    const category = [...new Set([...CATEGORIES, ...products.map(productCategory)])].find(name => categorySlug(name) === params.slug);
    if (!category) throw new Response('Categoría no encontrada', { status: 404 });
    return { category, products };
}

export function meta({ matches, location, loaderData }: Route.MetaArgs) {
    return seo({ matches, location }, loaderData ? categorySeo(loaderData.category) : { title: 'Categoría no encontrada | ESTAMAR', noindex: true });
}

export default function Category({ loaderData }: Route.ComponentProps) {
    return <main><Catalog products={loaderData.products} unavailable={false} initialCategory={loaderData.category} /></main>;
}
