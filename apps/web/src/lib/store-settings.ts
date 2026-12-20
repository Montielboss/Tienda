import { STORE_NAME } from '@/constants/store';
import {
    DEFAULT_COLOR_PALETTE,
    STORE_PALETTES,
    normalizeColorPalette,
    type ColorPalette,
    type StorePaletteId,
} from '@/lib/color-palette';

export type StoreSettings = {
    store: {
        name: string;
        logoUrl: string;
        coverUrl: string;
        description: string;
    };
    orders: {
        whatsappPhone: string;
        shippingCost: number | null;
        freeShippingFrom: number | null;
        deliveryHours: string;
        deliveryZones: string;
    };
    payments: {
        cash: boolean;
        transfer: boolean;
        transferDetails: string;
        card: false;
    };
    appearance: {
        paletteId: StorePaletteId;
        colors: ColorPalette;
    };
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
    store: {
        name: STORE_NAME,
        logoUrl: '',
        coverUrl: '',
        description: 'Nutrición, estilo y esos pequeños hallazgos que hacen la diferencia. Todo en un mismo lugar.',
    },
    orders: {
        whatsappPhone: '',
        shippingCost: null,
        freeShippingFrom: null,
        deliveryHours: '',
        deliveryZones: '',
    },
    payments: {
        cash: false,
        transfer: false,
        transferDetails: '',
        card: false,
    },
    appearance: {
        paletteId: 'custom',
        colors: DEFAULT_COLOR_PALETTE,
    },
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback: string): string {
    return typeof value === 'string' ? value.trim() : fallback;
}

function optionalAmount(value: unknown): number | null {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (typeof value === 'string' && !value.trim()) return null;
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function safeImageUrl(value: unknown, fallback: string): string {
    if (typeof value !== 'string' || !value.trim()) return fallback;
    try {
        const url = new URL(value.trim());
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : fallback;
    } catch {
        return fallback;
    }
}

function isStorePaletteId(value: unknown): value is StorePaletteId {
    return value === 'custom' || (typeof value === 'string' && Object.hasOwn(STORE_PALETTES, value));
}

export function normalizeStoreSettings(value: unknown, legacyPalette = DEFAULT_COLOR_PALETTE): StoreSettings {
    const root = isRecord(value) ? value : {};
    const store = isRecord(root.store) ? root.store : {};
    const orders = isRecord(root.orders) ? root.orders : {};
    const payments = isRecord(root.payments) ? root.payments : {};
    const appearance = isRecord(root.appearance) ? root.appearance : {};
    const paletteId = isStorePaletteId(appearance.paletteId) ? appearance.paletteId : 'custom';
    const colors = paletteId !== 'custom' && Object.hasOwn(STORE_PALETTES, paletteId)
        ? STORE_PALETTES[paletteId as Exclude<StorePaletteId, 'custom'>].colors
        : normalizeColorPalette(appearance.colors ?? legacyPalette);

    return {
        store: {
            name: text(store.name, DEFAULT_STORE_SETTINGS.store.name) || DEFAULT_STORE_SETTINGS.store.name,
            logoUrl: safeImageUrl(store.logoUrl, ''),
            coverUrl: safeImageUrl(store.coverUrl, ''),
            description: text(store.description, DEFAULT_STORE_SETTINGS.store.description),
        },
        orders: {
            whatsappPhone: text(orders.whatsappPhone, ''),
            shippingCost: optionalAmount(orders.shippingCost),
            freeShippingFrom: optionalAmount(orders.freeShippingFrom),
            deliveryHours: text(orders.deliveryHours, ''),
            deliveryZones: text(orders.deliveryZones, ''),
        },
        payments: {
            cash: payments.cash === true,
            transfer: payments.transfer === true,
            transferDetails: text(payments.transferDetails, ''),
            card: false,
        },
        appearance: { paletteId, colors },
    };
}
