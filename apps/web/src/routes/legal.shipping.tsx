import type { Route } from './+types/legal.shipping';
import { LegalPage } from '@/components/legal/legal-page';
import { seo } from '@/lib/seo';
import { PAGE_SEO } from '@/lib/seo-shared.mjs';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, PAGE_SEO['/envios-y-devoluciones']); }
export default function Shipping() { return <LegalPage kind="shipping" />; }
