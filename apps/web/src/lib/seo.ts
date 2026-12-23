import { absoluteUrl, seoEntries, SITE_URL, type SeoOptions } from './seo-shared.mjs';

export { absoluteUrl };
export function siteOriginFrom(_matches?: unknown) { return SITE_URL; }

export function seo(
    { location }: { matches?: unknown; location?: unknown },
    options: SeoOptions,
) {
    const pathname = typeof location === 'object' && location !== null && 'pathname' in location
        && typeof location.pathname === 'string' ? location.pathname : '/';
    return seoEntries({ ...options, path: options.path || pathname });
}
