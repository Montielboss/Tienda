import type { Route } from './+types/product.$handle';
import { EcommerceApiError, getProductByHandle, getProducts } from '@/api/ecommerce-api';
import { seo } from '@/lib/seo';
import { productSeo } from '@/lib/seo-shared.mjs';
import { ProductDetails } from '@/components/product/product-details';
import { ProductReviews } from '@/components/product/product-reviews';
import { Featured } from '@/components/home/featured';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
    try {
        const product = await getProductByHandle(params.handle);
        if (product.type.value === 'subscription') throw new Response('No encontrado', { status: 404 });
        const related = [...product.related_products].filter(r => r.related_type === 'category').sort((a, b) => a.position - b.position)[0];
        const products = related ? (await getProducts({ ...(related.related_id === 'all-products' ? {} : { collection_ids: related.related_id }), limit: 5, exclude_types: 'subscription' })).products.filter(p => p.id !== product.id) : [];
        return { product, products, relatedTitle: related?.section_title };
    } catch (error) {
        if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 });
        throw error;
    }
}

export function meta({ matches, location, loaderData }: Route.MetaArgs) {
    return seo({ matches, location }, loaderData
        ? { ...productSeo(loaderData.product), type: 'product' }
        : { title: 'Producto no encontrado | ESTAMAR', description: 'Este producto no está disponible.', noindex: true });
}

export default function ProductPage({ loaderData }: Route.ComponentProps) {
    return <main><ProductDetails key={loaderData.product.id} product={loaderData.product} /><ProductReviews product={loaderData.product} />{loaderData.products.length > 0 && <Featured products={loaderData.products} unavailable={false} title={loaderData.relatedTitle || 'También te puede gustar.'} />}</main>;
}
