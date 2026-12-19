import type { ProductListItem } from '@/api/ecommerce-api';

export const CATALOG_SORTS = [
    { value: 'seleccion', label: 'Nuestra selección' },
    { value: 'menor', label: 'Precio: menor a mayor' },
    { value: 'mayor', label: 'Precio: mayor a menor' },
    { value: 'nombre', label: 'Nombre: A a Z' },
] as const;

export function sortCatalog(products: readonly ProductListItem[], sort: string): ProductListItem[] {
    const byName = (a: ProductListItem, b: ProductListItem) => a.title.localeCompare(b.title, 'es', { sensitivity: 'base' }) || a.id.localeCompare(b.id);
    return [...products].sort((a, b) => {
        if (sort === 'menor') return a.price_in_cents - b.price_in_cents || byName(a, b);
        if (sort === 'mayor') return b.price_in_cents - a.price_in_cents || byName(a, b);
        if (sort === 'nombre') return byName(a, b);
        return a.order - b.order || byName(a, b);
    });
}
