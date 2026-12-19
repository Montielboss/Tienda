import type { ProductListItem } from '@/api/ecommerce-api';
import { CATEGORIES } from '@/constants/store';

const normalize = (value: string) => value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLocaleLowerCase();

export function productCategory(product: ProductListItem): string {
    const explicitCategory = CATEGORIES.find(category => normalize(category) === normalize(product.category || ''));
    if (explicitCategory) return explicitCategory;

    const title = product.title.toLowerCase();
    if (/proteína|proteina|whey|shaker|creatina/.test(title)) return 'Proteínas';
    if (/playera|ropa|sudadera|camiseta|pantalón/.test(title)) return 'Ropa';
    if (/cargador|usb|tecnolog|audífono|cable/.test(title)) return 'Tecnología';
    if (/tenis|zapato|sneaker/.test(title)) return 'Tenis';
    return 'Accesorios';
}
