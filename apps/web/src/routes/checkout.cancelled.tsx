import type { Route } from './+types/checkout.cancelled';
import { seo } from '@/lib/seo';
import { PRIVATE_SEO } from '@/lib/seo-shared.mjs';
import { CheckoutResult } from '@/components/checkout/checkout-result';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, PRIVATE_SEO['/checkout/cancelled']); }
export default function Cancelled() { return <main><CheckoutResult success={false} /></main>; }
