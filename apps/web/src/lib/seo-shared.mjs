export const SITE_URL = 'https://estamar.web.app';
export const SOCIAL_IMAGE = 'https://images.hostinger.com/f91a4c8b-1e37-49ae-9f4a-7ee50f10e0ee/664d0488-b384-4e83-9be4-e0b345571a4f.png';
export const BRAND = 'ESTAMAR';
export const PAGE_SEO = {
    '/': { title: 'ESTAMAR | Ropa, tecnología y accesorios', description: 'Conoce ESTAMAR. Explora ropa, proteínas, tecnología y accesorios, y realiza tu pedido por WhatsApp.' },
    '/tienda': { title: 'Catálogo de productos | ESTAMAR', description: 'Explora el catálogo de ESTAMAR, consulta precios en MXN y realiza tu pedido por WhatsApp.' },
    '/informacion': { title: 'Información de la tienda | ESTAMAR', description: 'Consulta cómo comprar en ESTAMAR, las opciones de pago y la información de entrega.' },
    '/aviso-de-privacidad': { title: 'Aviso de privacidad | ESTAMAR', description: 'Conoce cómo ESTAMAR trata tus datos personales y cómo ejercer tus derechos ARCO.' },
    '/terminos-y-condiciones': { title: 'Términos y condiciones | ESTAMAR', description: 'Consulta las condiciones de compra, pago y atención de pedidos de ESTAMAR en México.' },
    '/envios-y-devoluciones': { title: 'Envíos y devoluciones | ESTAMAR', description: 'Consulta cómo se acuerdan las entregas y cómo solicitar una devolución o reportar un problema.' },
};
export const PRIVATE_SEO = {
    '/carrito': { title: 'Mi carrito | ESTAMAR', description: 'Revisa tu selección y continúa tu pedido por WhatsApp.', noindex: true },
    '/checkout/success': { title: 'Pedido recibido | ESTAMAR', description: 'Consulta la confirmación de tu pedido.', noindex: true },
    '/checkout/cancelled': { title: 'Pedido cancelado | ESTAMAR', description: 'Vuelve a tu carrito para continuar con tu pedido.', noindex: true },
    '/admin': { title: 'Administración | ESTAMAR', description: 'Panel de administración de ESTAMAR.', noindex: true },
};
export function absoluteUrl(path = '', origin = SITE_URL) {
    try {
        const url = new URL(path || '/', origin);
        return ['https:', 'http:'].includes(url.protocol) ? url.href : origin;
    } catch { return origin; }
}
export function categorySlug(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export function plainText(value = '') {
    return String(value).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
}
export function categorySeo(category) {
    return {
        title: category + ' | ESTAMAR',
        description: 'Explora ' + category.toLowerCase() + ' en ESTAMAR. Consulta productos, precios y realiza tu pedido por WhatsApp.',
        path: '/categorias/' + categorySlug(category),
    };
}
export function storeSchema() {
    return { '@context': 'https://schema.org', '@type': 'Store', name: BRAND, url: SITE_URL + '/', image: SOCIAL_IMAGE };
}
export function productSeo(product) {
    const currency = /^[A-Z]{3}$/.test(product.currency || '') ? product.currency : 'MXN';
    const price = product.price_in_cents / 100;
    const formatted = new Intl.NumberFormat('es-MX', { style: 'currency', currency }).format(price);
    const path = '/producto/' + encodeURIComponent(product.url_handle);
    const description = (product.title + ' por ' + formatted + '. ' + plainText(product.seo?.description || product.description || 'Consulta disponibilidad y pide por WhatsApp en ESTAMAR.')).slice(0, 160);
    const image = product.seo?.image || product.image || product.images?.find(item => item.type === 'image')?.url || '';
    const schema = {
        '@context': 'https://schema.org', '@type': 'Product', name: product.title,
        description: plainText(product.description || description),
        ...(image ? { image: absoluteUrl(image) } : {}),
        offers: { '@type': 'Offer', url: absoluteUrl(path), price, priceCurrency: currency,
            availability: product.purchasable && product.stockAvailable !== 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        ...(product.reviews_analytics?.total_reviews > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.reviews_analytics.average_rating, reviewCount: product.reviews_analytics.total_reviews } } : {}),
    };
    return { title: product.title + ' | ' + formatted + ' | ESTAMAR', description, image, path, noindex: product.seo?.noindex || false, jsonLd: schema };
}
export function seoEntries(options) {
    const url = absoluteUrl(options.path || '/');
    const image = absoluteUrl(options.image || SOCIAL_IMAGE);
    const description = options.description || PAGE_SEO['/'].description;
    const schemas = options.jsonLd ? (Array.isArray(options.jsonLd) ? options.jsonLd : [options.jsonLd]) : [];
    return [
        { title: options.title },
        { name: 'description', content: description },
        { tagName: 'link', rel: 'canonical', href: url },
        { property: 'og:type', content: options.type || 'website' },
        { property: 'og:site_name', content: BRAND },
        { property: 'og:title', content: options.title },
        { property: 'og:description', content: description },
        { property: 'og:url', content: url },
        { property: 'og:image', content: image },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: options.title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: image },
        ...(options.noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
        ...schemas.map(schema => ({ 'script:ld+json': schema })),
    ];
}
