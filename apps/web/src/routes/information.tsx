import type { Route } from './+types/information';
import { seo } from '@/lib/seo';
import { PAGE_SEO } from '@/lib/seo-shared.mjs';
import { HERO_IMAGE } from '@/constants/store';
import { StoreInformation } from '@/components/information/store-information';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { ...PAGE_SEO['/informacion'], image: HERO_IMAGE }); }
export default function Information() { return <main><StoreInformation /></main>; }
