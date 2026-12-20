import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { StoreSettings } from '@/lib/store-settings';
import { formatCurrency, type CurrencyInfo } from '@/api/ecommerce-api';

export type WhatsAppOrderSource = 'carrito' | 'compra directa';

export type WhatsAppOrderComboItem = {
    productId: string;
    name: string;
    quantity: number;
    priceInCents: number;
};

export type WhatsAppOrderLine = {
    productId: string;
    name: string;
    quantity: number;
    priceInCents: number;
    variantTitle?: string;
    comboItems?: WhatsAppOrderComboItem[];
};

export type WhatsAppOrderTotals = {
    subtotalInCents: number;
    shippingInCents: number | null;
    totalInCents: number | null;
};

const FOLIO_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MXN: CurrencyInfo = { code: 'MXN' };

export function calculateOrderTotals(
    lines: WhatsAppOrderLine[],
    settings: StoreSettings['orders'],
): WhatsAppOrderTotals {
    const subtotalInCents = lines.reduce((total, line) => total + line.priceInCents * line.quantity, 0);
    const freeShippingThreshold = settings.freeShippingFrom === null
        ? null
        : Math.round(settings.freeShippingFrom * 100);
    const shippingInCents = freeShippingThreshold !== null && subtotalInCents >= freeShippingThreshold
        ? 0
        : settings.shippingCost === null
            ? null
            : Math.round(settings.shippingCost * 100);

    return {
        subtotalInCents,
        shippingInCents,
        totalInCents: shippingInCents === null ? null : subtotalInCents + shippingInCents,
    };
}

function generateFolio(): string {
    const randomValues = new Uint8Array(6);
    crypto.getRandomValues(randomValues);
    return `#${Array.from(randomValues, value => FOLIO_CHARACTERS[value % FOLIO_CHARACTERS.length]).join('')}`;
}

function pesoAmount(cents: number): number {
    return Number((cents / 100).toFixed(2));
}

function productName(line: WhatsAppOrderLine): string {
    return line.variantTitle ? `${line.name} - ${line.variantTitle}` : line.name;
}

export async function createPendingWhatsAppOrder(
    lines: WhatsAppOrderLine[],
    source: WhatsAppOrderSource,
    totals: WhatsAppOrderTotals,
): Promise<string> {
    if (!lines.length || lines.length > 30) throw new Error('El pedido debe incluir entre 1 y 30 productos.');
    for (const line of lines) {
        if (
            !line.productId.trim()
            || !line.name.trim()
            || !Number.isInteger(line.quantity)
            || line.quantity < 1
            || !Number.isInteger(line.priceInCents)
            || line.priceInCents < 0
            || line.comboItems?.some(item => !item.productId.trim() || !item.name.trim()
                || !Number.isInteger(item.quantity) || item.quantity < 1
                || !Number.isInteger(item.priceInCents) || item.priceInCents < 0)
        ) throw new Error('Hay un producto con datos no válidos en el pedido.');
    }

    const orderProducts = lines.map(line => ({
        productoId: line.productId,
        nombre: productName(line),
        cantidad: line.quantity,
        precio: pesoAmount(line.priceInCents),
        ...(line.comboItems?.length ? {
            comboProductos: line.comboItems.map(item => ({
                productoId: item.productId,
                nombre: item.name,
                cantidad: item.quantity,
                precio: pesoAmount(item.priceInCents),
            })),
        } : {}),
    }));

    for (let attempt = 0; attempt < 20; attempt++) {
        const folio = generateFolio();
        const usedFolioRef = doc(db, 'foliosUsados', folio);
        const orderRef = doc(db, 'pedidos', folio);
        const created = await runTransaction(db, async transaction => {
            const usedFolio = await transaction.get(usedFolioRef);
            if (usedFolio.exists()) return false;

            transaction.set(usedFolioRef, { folio, fecha: serverTimestamp() });
            transaction.set(orderRef, {
                folio,
                productos: orderProducts,
                subtotal: pesoAmount(totals.subtotalInCents),
                envio: totals.shippingInCents === null ? null : pesoAmount(totals.shippingInCents),
                total: totals.totalInCents === null ? null : pesoAmount(totals.totalInCents),
                estado: 'pendiente',
                fecha: serverTimestamp(),
                origen: source,
            });
            return true;
        });

        if (created) return folio;
    }

    throw new Error('No pudimos generar un folio único. Inténtalo otra vez.');
}

export function createWhatsAppOrderMessage(
    folio: string,
    lines: WhatsAppOrderLine[],
    totals: WhatsAppOrderTotals,
    source: WhatsAppOrderSource,
): string {
    if (source === 'compra directa') {
        const line = lines[0];
        return [
            `Hola, quiero comprar este producto en Impulso Market. Folio: ${folio}`,
            `${productName(line)} - ${formatCurrency(line.priceInCents, MXN)}`,
            '¿Está disponible?',
        ].join('\n');
    }

    const shipping = totals.shippingInCents === null
        ? 'Por confirmar'
        : totals.shippingInCents === 0
            ? 'Gratis'
            : formatCurrency(totals.shippingInCents, MXN);
    const total = totals.totalInCents === null ? 'Por confirmar' : formatCurrency(totals.totalInCents, MXN);

    return [
        `Hola, quiero hacer un pedido en Impulso Market. Folio: ${folio}`,
        ...lines.flatMap(line => [
            `- ${line.quantity} x ${productName(line)} - ${formatCurrency(line.priceInCents * line.quantity, MXN)}`,
            ...(line.comboItems ?? []).map(item => `  · ${item.quantity * line.quantity} x ${item.name}`),
        ]),
        `Subtotal: ${formatCurrency(totals.subtotalInCents, MXN)}`,
        `Envío: ${shipping}`,
        `Total: ${total}`,
    ].join('\n');
}
