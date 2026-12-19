import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
    index('routes/home.tsx'),
    route('tienda', 'routes/shop.tsx'),
    route('producto/:handle', 'routes/product.$handle.tsx'),
    route('carrito', 'routes/cart.tsx'),
    route('checkout/success', 'routes/checkout.success.tsx'),
    route('checkout/cancelled', 'routes/checkout.cancelled.tsx'),
    route('informacion', 'routes/information.tsx'),
    route('admin', 'routes/admin.tsx'),
    // route('sitemap.xml', 'routes/sitemap.xml.ts'),
    // route('robots.txt', 'routes/robots.txt.ts'),
    // route('llms.txt', 'routes/generated-llms.txt.ts'),
    // route('api/health', 'routes/api.health.ts'),
    // route('api/*', 'routes/api.$.ts'),
] satisfies RouteConfig;