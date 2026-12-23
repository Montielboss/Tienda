import type { Route } from './+types/cart';
import { seo } from '@/lib/seo';
import { PRIVATE_SEO } from '@/lib/seo-shared.mjs';
import { CartContent } from '@/components/cart/cart-content';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, PRIVATE_SEO['/carrito']); }
export default function Cart() { return <main><CartContent /></main>; }
