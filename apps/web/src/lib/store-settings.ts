import { STORE_NAME } from '@/constants/store';
import {
    COLOR_PALETTE_FIELDS,
    DEFAULT_COLOR_PALETTE,
    STORE_PALETTES,
    isValidPaletteColor,
    normalizeColorPalette,
    type BuiltInStorePaletteId,
    type ColorPalette,
    type StorePaletteId,
} from '@/lib/color-palette';

export type CustomStorePalette = {
    id: `custom:${string}`;
    name: string;
    colors: ColorPalette;
};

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
        customPalettes: CustomStorePalette[];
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
        customPalettes: [],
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

function isColorPalette(value: unknown): value is ColorPalette {
    if (!isRecord(value)) return false;
    return COLOR_PALETTE_FIELDS.every(field => {
        const color = value[field.key];
        return typeof color === 'string' && isValidPaletteColor(color);
    });
}

function normalizeCustomPalettes(value: unknown): CustomStorePalette[] {
    if (!Array.isArray(value)) return [];

    const seenIds = new Set<string>();
    const palettes: CustomStorePalette[] = [];
    for (const candidate of value) {
        if (!isRecord(candidate)) continue;
        const id = candidate.id;
        const name = text(candidate.name, '');
        if (
            typeof id !== 'string'
            || !/^custom:[\w-]{1,100}$/.test(id)
            || seenIds.has(id)
            || !name
            || name.length > 40
            || !isColorPalette(candidate.colors)
        ) continue;

        seenIds.add(id);
        palettes.push({
            id: id as `custom:${string}`,
            name,
            colors: normalizeColorPalette(candidate.colors),
        });
    }
    return palettes;
}

function isStorePaletteId(value: unknown, customPalettes: CustomStorePalette[]): value is StorePaletteId {
    return value === 'custom'
        || (typeof value === 'string' && (
            Object.hasOwn(STORE_PALETTES, value)
            || customPalettes.some(palette => palette.id === value)
        ));
}

export function normalizeStoreSettings(value: unknown, legacyPalette = DEFAULT_COLOR_PALETTE): StoreSettings {
    const root = isRecord(value) ? value : {};
    const store = isRecord(root.store) ? root.store : {};
    const orders = isRecord(root.orders) ? root.orders : {};
    const payments = isRecord(root.payments) ? root.payments : {};
    const appearance = isRecord(root.appearance) ? root.appearance : {};
    const customPalettes = normalizeCustomPalettes(appearance.customPalettes);
    const paletteId = isStorePaletteId(appearance.paletteId, customPalettes) ? appearance.paletteId : 'custom';
    const selectedCustomPalette = customPalettes.find(palette => palette.id === paletteId);
    const colors = paletteId !== 'custom' && Object.hasOwn(STORE_PALETTES, paletteId)
        ? STORE_PALETTES[paletteId as BuiltInStorePaletteId].colors
        : selectedCustomPalette?.colors ?? normalizeColorPalette(appearance.colors ?? legacyPalette);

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
        appearance: { paletteId, colors, customPalettes },
    };
}
