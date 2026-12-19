import type { Route } from './+types/checkout.cancelled';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { CheckoutResult } from '@/components/checkout/checkout-result';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { title: 'Tu carrito sigue guardado — Impulso Market', description: 'No se realizó ningún cargo. Tu selección sigue en el carrito de Impulso Market para que puedas continuar cuando quieras.', image: HERO_IMAGE, noindex: true }); }
export default function Cancelled() { return <main><CheckoutResult success={false} /></main>; }
