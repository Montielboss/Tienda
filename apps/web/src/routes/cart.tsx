import type { Route } from './+types/cart';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { CartContent } from '@/components/cart/cart-content';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { title: 'Mi carrito — Impulso Market', description: 'Revisa tus productos, ajusta las cantidades y continúa al checkout de Impulso Market. Tu selección se guarda mientras sigues explorando.', image: HERO_IMAGE, noindex: true }); }
export default function Cart() { return <main><CartContent /></main>; }
