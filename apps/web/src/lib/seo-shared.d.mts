export const SITE_URL: string;
export const SOCIAL_IMAGE: string;
export const BRAND: string;
export const PAGE_SEO: Record<string, { title: string; description: string }>;
export const PRIVATE_SEO: Record<string, SeoOptions>;
export type SeoOptions = { title: string; description?: string; image?: string; path?: string; noindex?: boolean; type?: string; jsonLd?: unknown };
export function absoluteUrl(path?: string, origin?: string): string;
export function categorySlug(value: string): string;
export function plainText(value?: string): string;
export function categorySeo(category: string): SeoOptions;
export function storeSchema(): object;
export function productSeo(product: {
    title: string; url_handle: string; price_in_cents: number; currency?: string;
    image?: string | null; images?: { type: string; url: string }[]; description?: string;
    stockAvailable: number | null; purchasable: boolean;
    seo?: { image?: string; description?: string; noindex?: boolean };
    reviews_analytics?: { total_reviews: number; average_rating: number } | null;
}): SeoOptions;
export function seoEntries(options: SeoOptions): Record<string, unknown>[];
