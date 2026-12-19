import type { Route } from './+types/product.$handle';
import { EcommerceApiError, getProductByHandle, getProducts, toPriceUnits } from '@/api/ecommerce-api';
import { seo, absoluteUrl, siteOriginFrom } from '@/lib/seo';
import { ProductDetails } from '@/components/product/product-details';
import { ProductReviews } from '@/components/product/product-reviews';
import { Featured } from '@/components/home/featured';
export async function clientLoader({ params }: Route.ClientLoaderArgs) {
    try { const product = await getProductByHandle(params.handle); if (product.type.value === 'subscription') throw new Response('No encontrado', { status: 404 }); const related = [...product.related_products].filter(r => r.related_type === 'category').sort((a, b) => a.position - b.position)[0]; const products = related ? (await getProducts({ ...(related.related_id === 'all-products' ? {} : { collection_ids: related.related_id }), limit: 5, exclude_types: 'subscription' })).products.filter(p => p.id !== product.id) : []; return { product, products, relatedTitle: related?.section_title }; }
    catch (error) { if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 }); throw error; }
}
export function meta({ matches, location, loaderData }: Route.MetaArgs) {
    if (!loaderData) return seo({ matches, location }, { title: 'Producto no encontrado — Impulso Market', description: 'Este producto no está disponible. Descubre la selección de proteínas, ropa y accesorios de Impulso Market.', noindex: true });
    const { product } = loaderData; return seo({ matches, location }, { title: product.seo.title, description: product.seo.description, image: product.seo.image, noindex: product.seo.noindex, jsonLd: { '@context': 'https://schema.org', '@type': 'Product', name: product.title, description: product.seo.description, ...(product.seo.image ? { image: product.seo.image } : {}), offers: { '@type': 'Offer', url: absoluteUrl(siteOriginFrom(matches), location.pathname), price: toPriceUnits(product.price_in_cents, product.currency_info), priceCurrency: product.currency.toUpperCase(), availability: product.purchasable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }, ...(product.reviews_analytics && product.reviews_analytics.total_reviews > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.reviews_analytics.average_rating, reviewCount: product.reviews_analytics.total_reviews } } : {}) } });
}
export default function ProductPage({ loaderData }: Route.ComponentProps) { return <main><ProductDetails key={loaderData.product.id} product={loaderData.product} /><ProductReviews product={loaderData.product} />{loaderData.products.length > 0 && <Featured products={loaderData.products} unavailable={false} title={loaderData.relatedTitle || 'También te puede gustar.'} />}</main>; }
