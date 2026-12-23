import type { Route } from './+types/information';
import { seo } from '@/lib/seo';
import { PAGE_SEO } from '@/lib/seo-shared.mjs';
import { StoreInformation } from '@/components/information/store-information';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { ...PAGE_SEO['/informacion'] }); }
export default function Information() { return <main><StoreInformation /></main>; }
