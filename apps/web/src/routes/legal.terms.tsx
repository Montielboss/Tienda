import type { Route } from './+types/legal.terms';
import { LegalPage } from '@/components/legal/legal-page';
import { seo } from '@/lib/seo';
import { PAGE_SEO } from '@/lib/seo-shared.mjs';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, PAGE_SEO['/terminos-y-condiciones']); }
export default function Terms() { return <LegalPage kind="terms" />; }
