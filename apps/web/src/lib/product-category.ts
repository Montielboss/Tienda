import type { ProductListItem } from '@/api/ecommerce-api';
export function productCategory(product: ProductListItem): string {
    const title = product.title.toLowerCase();
    if (/proteína|proteina|whey|shaker|creatina/.test(title)) return 'Proteínas';
    if (/playera|ropa|sudadera|camiseta|pantalón/.test(title)) return 'Ropa';
    if (/cargador|usb|tecnolog|audífono|cable/.test(title)) return 'Tecnología';
    if (/tenis|zapato|sneaker/.test(title)) return 'Tenis';
    return 'Accesorios';
}
