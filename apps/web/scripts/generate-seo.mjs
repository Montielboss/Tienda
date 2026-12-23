import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, doc, getDoc, getDocs, terminate } from 'firebase/firestore';
import { SITE_URL, PAGE_SEO, PRIVATE_SEO, absoluteUrl, categorySeo, productSeo, seoEntries, storeSchema, categorySlug } from '../src/lib/seo-shared.mjs';

const output = resolve('build/client');
const project = JSON.parse(await readFile('.firebaserc', 'utf8')).projects.default;
const app = initializeApp({ projectId: project });
const db = getFirestore(app);
const baseCategories = ['Proteínas', 'Ropa', 'Tecnología', 'Accesorios', 'Tenis'];
const text = (...values) => values.find(value => typeof value === 'string' && value.trim())?.trim() || '';
const number = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : undefined;
const slug = value => categorySlug(value);
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function categoryOf(data, title) {
    const explicit = text(data.category, data.categoria);
    if (explicit) return baseCategories.find(name => slug(name) === slug(explicit)) || explicit;
    const lower = title.toLowerCase();
    if (/proteína|proteina|whey|shaker|creatina/.test(lower)) return 'Proteínas';
    if (/playera|ropa|sudadera|camiseta|pantalón/.test(lower)) return 'Ropa';
    if (/cargador|usb|tecnolog|audífono|cable/.test(lower)) return 'Tecnología';
    if (/tenis|zapato|sneaker/.test(lower)) return 'Tenis';
    return 'Accesorios';
}

function normalize(data) {
    const title = text(data.title, data.name, data.nombre);
    const price = number(data.price_in_cents) ?? Math.round((number(data.price) ?? number(data.precio) ?? 0) * 100);
    const currency = text(data.currency, data.currency_info?.code, 'MXN').toUpperCase();
    const stock = number(data.inventory?.unitsAvailable);
    return {
        title, url_handle: text(data.url_handle, data.handle, data.slug, slug(title)),
        price_in_cents: price, currency, stockAvailable: stock ?? null, purchasable: data.purchasable !== false,
        image: text(data.image, data.image_url, data.imagen),
        images: Array.isArray(data.images) ? data.images.map(item => typeof item === 'string' ? { url: item, type: 'image' } : item).filter(item => item?.url) : [],
        description: text(data.description, data.descripcion),
        seo: { image: text(data.seo?.image), description: text(data.seo?.description), noindex: data.seo?.noindex === true },
        reviews_analytics: data.reviews_analytics,
    };
}

function headTags(options) {
    return seoEntries(options).map(entry => {
        const marker = ' data-static-seo="true"';
        if ('title' in entry) return '<title' + marker + '>' + escape(entry.title) + '</title>';
        if ('script:ld+json' in entry) return '<script type="application/ld+json"' + marker + '>' + JSON.stringify(entry['script:ld+json']).replaceAll('<', '\\u003c') + '</script>';
        if (entry.tagName === 'link') return '<link' + marker + ' rel="' + escape(entry.rel) + '" href="' + escape(entry.href) + '">';
        const key = 'property' in entry ? 'property' : 'name';
        return '<meta' + marker + ' ' + key + '="' + escape(entry[key]) + '" content="' + escape(entry.content) + '">';
    }).join('');
}

try {
    const [productsSnapshot, settingsSnapshot] = await Promise.all([
        getDocs(collection(db, 'products')), getDoc(doc(db, 'settings', 'store-config')),
    ]);
    const configuredCover = text(settingsSnapshot.data()?.store?.coverUrl);
    const cover = /^https?:\/\//i.test(configuredCover) ? configuredCover : undefined;
    const showOutOfStock = settingsSnapshot.data()?.catalog?.showOutOfStock === true;
    const pages = new Map(Object.entries({ ...PAGE_SEO, ...PRIVATE_SEO }).map(([path, options]) => [path, { ...options, path, ...(path === '/' ? { jsonLd: storeSchema(cover) } : {}) }]));
    const categories = new Set(baseCategories);
    for (const snapshot of productsSnapshot.docs) {
        const raw = snapshot.data();
        const type = typeof raw.type === 'string' ? raw.type : raw.type?.value;
        if (type === 'subscription') continue;
        const product = normalize(raw);
        if (!product.title || !product.url_handle || /[\\/]/.test(product.url_handle)) continue;
        if (!showOutOfStock && product.stockAvailable === 0) continue;
        categories.add(categoryOf(raw, product.title));
        const options = { ...productSeo(product), type: 'product' };
        pages.set(options.path, options);
    }
    for (const category of categories) {
        const options = categorySeo(category);
        if (categorySlug(category)) pages.set(options.path, options);
    }
    const shell = await readFile(join(output, 'index.html'), 'utf8');
    for (const [path, options] of pages) {
        const html = shell.replace('</head>', headTags({ ...options, path, image: options.image || cover }) + '</head>');
        const directory = path === '/' ? output : join(output, path.slice(1));
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, 'index.html'), html);
    }
    const urls = [...pages].filter(([, options]) => !options.noindex).map(([path]) => '<url><loc>' + escape(absoluteUrl(path)) + '</loc></url>');
    await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
    await writeFile(join(output, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ' + SITE_URL + '/sitemap.xml\n');
    console.log('SEO generado para ' + pages.size + ' páginas.');
} finally {
    await terminate(db);
    await deleteApp(app);
}
