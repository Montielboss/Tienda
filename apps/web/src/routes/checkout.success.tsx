import type { Route } from './+types/checkout.success';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { CheckoutResult } from '@/components/checkout/checkout-result';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { title: 'Gracias por tu pedido — Impulso Market', description: 'Gracias por elegir Impulso Market. Consulta tu correo para revisar los detalles de tu pedido y el estado del pago.', image: HERO_IMAGE, noindex: true }); }
export default function Success() { return <main><CheckoutResult success /></main>; }
