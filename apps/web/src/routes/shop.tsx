import type { Route } from './+types/shop';
import { seo } from '@/lib/seo';
import { getProducts, EcommerceApiError } from '@/api/ecommerce-api';
import { HERO_IMAGE } from '@/constants/store';
import { Catalog } from '@/components/shop/catalog';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { title: 'Explora proteínas, estilo y tecnología — Impulso Market', description: 'Explora el catálogo de Impulso Market: proteínas, ropa, cargadores, lentes y tenis. Busca tus favoritos y descubre nuevos productos para tu rutina.', image: HERO_IMAGE, jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Tienda Impulso Market' } }); }
export async function clientLoader() { try { const { products } = await getProducts({ limit: 2000, sort_by: 'order', order: 'ASC', exclude_types: 'subscription' }); return { products, unavailable: false }; } catch (error) { if (error instanceof EcommerceApiError && error.status === 404) throw new Response('No encontrado', { status: 404 }); return { products: [], unavailable: true }; } }
export default function Shop({ loaderData }: Route.ComponentProps) { return <main><Catalog products={loaderData.products} unavailable={loaderData.unavailable} /></main>; }
