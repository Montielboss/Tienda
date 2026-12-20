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

export type StoreTextSection =
    | 'header'
    | 'hero-left'
    | 'hero-right'
    | 'faq-intro'
    | 'faq-list'
    | 'faq-answers'
    | 'footer';

export type StoreTextFont = 'archivo' | 'arial' | 'georgia' | 'system' | 'trebuchet';
export type StoreTextSize = 'small' | 'medium' | 'large';

export type StoreTextBlock = {
    id: string;
    text: string;
    font: StoreTextFont;
    color: string;
    size: StoreTextSize;
    bold: boolean;
    order: number;
    fixed: boolean;
    section: StoreTextSection;
    customized: boolean;
};

export type StoreSettings = {
    store: {
        name: string;
        logoUrl: string;
        coverUrl: string;
        description: string;
    };
    contentBlocks: StoreTextBlock[];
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

const DEFAULT_TEXT_COLOR = 'var(--foreground)';
const DEFAULT_STORE_DETAILS = {
    name: STORE_NAME,
    logoUrl: '',
    coverUrl: '',
    description: 'Nutrición, estilo y esos pequeños hallazgos que hacen la diferencia. Todo en un mismo lugar.',
};

const FIXED_TEXT_BLOCKS: Omit<StoreTextBlock, 'text'>[] = [
    { id: 'store-name', font: 'archivo', color: DEFAULT_TEXT_COLOR, size: 'medium', bold: true, order: 0, fixed: true, section: 'header', customized: false },
    { id: 'hero-kicker', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: true, order: 0, fixed: true, section: 'hero-left', customized: false },
    { id: 'hero-title', font: 'archivo', color: 'var(--foreground)', size: 'large', bold: true, order: 1, fixed: true, section: 'hero-left', customized: false },
    { id: 'store-description', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 0, fixed: true, section: 'hero-right', customized: false },
    { id: 'shipping-notice', font: 'archivo', color: 'var(--primary)', size: 'small', bold: true, order: 1, fixed: true, section: 'hero-right', customized: false },
    { id: 'faq-title', font: 'archivo', color: 'var(--foreground)', size: 'large', bold: true, order: 0, fixed: true, section: 'faq-intro', customized: false },
    { id: 'faq-intro', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 1, fixed: true, section: 'faq-intro', customized: false },
    { id: 'faq-payment-question', font: 'archivo', color: 'var(--foreground)', size: 'medium', bold: true, order: 0, fixed: true, section: 'faq-list', customized: false },
    { id: 'faq-clothing-question', font: 'archivo', color: 'var(--foreground)', size: 'medium', bold: true, order: 1, fixed: true, section: 'faq-list', customized: false },
    { id: 'faq-shipping-question', font: 'archivo', color: 'var(--foreground)', size: 'medium', bold: true, order: 2, fixed: true, section: 'faq-list', customized: false },
    { id: 'faq-supplements-question', font: 'archivo', color: 'var(--foreground)', size: 'medium', bold: true, order: 3, fixed: true, section: 'faq-list', customized: false },
    { id: 'faq-payment-answer', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 0, fixed: true, section: 'faq-answers', customized: false },
    { id: 'faq-clothing-answer', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 1, fixed: true, section: 'faq-answers', customized: false },
    { id: 'faq-shipping-answer', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 2, fixed: true, section: 'faq-answers', customized: false },
    { id: 'faq-supplements-answer', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 3, fixed: true, section: 'faq-answers', customized: false },
    { id: 'footer-tagline', font: 'archivo', color: 'var(--muted-foreground)', size: 'small', bold: false, order: 0, fixed: true, section: 'footer', customized: false },
];

export function fixedStoreTextDefaults(store = DEFAULT_STORE_DETAILS): StoreTextBlock[] {
    const textById: Record<string, string> = {
        'store-name': store.name,
        'hero-kicker': 'UNA TIENDA. MUCHAS POSIBILIDADES.',
        'hero-title': 'Dale impulso\na tu día a día.',
        'store-description': store.description,
        'shipping-notice': 'Consulta las opciones de envío por WhatsApp.',
        'faq-title': 'Claro desde\nel primer clic.',
        'faq-intro': 'Lo que necesitas saber antes de elegir tu siguiente favorito.',
        'faq-payment-question': '¿Cómo podré pagar?',
        'faq-clothing-question': '¿La ropa ya está disponible?',
        'faq-shipping-question': '¿Cómo funcionan los envíos?',
        'faq-supplements-question': '¿Qué debo saber sobre las proteínas?',
        'faq-payment-answer': 'Pide por WhatsApp y confirma con la tienda las opciones de pago disponibles.',
        'faq-clothing-answer': 'Consulta los productos disponibles y confirma por WhatsApp cualquier detalle antes de completar tu pedido.',
        'faq-shipping-answer': 'Las zonas de entrega, los costos y los horarios todavía no están definidos.',
        'faq-supplements-answer': 'Consulta los ingredientes, alérgenos, porciones y recomendaciones del fabricante. Los suplementos no sustituyen una alimentación equilibrada; si tienes dudas, consulta a un profesional de salud.',
        'footer-tagline': 'Hecho para seguir tu ritmo. · Precios en MXN',
    };

    return FIXED_TEXT_BLOCKS.map(block => ({ ...block, text: textById[block.id] ?? '' }));
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
    store: { ...DEFAULT_STORE_DETAILS },
    contentBlocks: fixedStoreTextDefaults(DEFAULT_STORE_DETAILS),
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

function isStoreTextSection(value: unknown): value is StoreTextSection {
    return value === 'header'
        || value === 'hero-left'
        || value === 'hero-right'
        || value === 'faq-intro'
        || value === 'faq-list'
        || value === 'faq-answers'
        || value === 'footer';
}

function isStoreTextFont(value: unknown): value is StoreTextFont {
    return value === 'archivo' || value === 'arial' || value === 'georgia' || value === 'system' || value === 'trebuchet';
}

function isStoreTextSize(value: unknown): value is StoreTextSize {
    return value === 'small' || value === 'medium' || value === 'large';
}

function isSafeTextColor(value: unknown): value is string {
    if (typeof value !== 'string' || value.length > 64) return false;
    return /^#[\da-f]{3,8}$/i.test(value)
        || /^[a-z]{3,24}$/i.test(value)
        || /^var\(--[a-z\d-]+\)$/i.test(value);
}

function normalizeContentBlocks(value: unknown, store: StoreSettings['store']): StoreTextBlock[] {
    const candidates = Array.isArray(value) ? value.filter(isRecord) : [];
    const fixedDefaults = fixedStoreTextDefaults(store);
    const fixedBlocks = fixedDefaults.map(fallback => {
        const candidate = candidates.find(block => block.id === fallback.id);
        if (!candidate || typeof candidate.text !== 'string' || !candidate.text.trim() || candidate.text.length > 3000) {
            return fallback;
        }
        const order = Number(candidate.order);
        return {
            ...fallback,
            text: candidate.text,
            font: isStoreTextFont(candidate.font) ? candidate.font : fallback.font,
            color: isSafeTextColor(candidate.color) ? candidate.color : fallback.color,
            size: isStoreTextSize(candidate.size) ? candidate.size : fallback.size,
            bold: candidate.bold === true,
            order: Number.isSafeInteger(order) && order >= 0 ? order : fallback.order,
            customized: candidate.customized === true,
        };
    });

    const seenCustomIds = new Set<string>();
    const customBlocks = candidates.flatMap(candidate => {
        if (
            typeof candidate.id !== 'string'
            || !/^custom-[\w-]{1,80}$/.test(candidate.id)
            || seenCustomIds.has(candidate.id)
            || typeof candidate.text !== 'string'
            || candidate.text.length > 3000
            || !isStoreTextSection(candidate.section)
        ) return [];

        seenCustomIds.add(candidate.id);
        return [{
            id: candidate.id,
            text: candidate.text,
            font: isStoreTextFont(candidate.font) ? candidate.font : 'archivo' as const,
            color: isSafeTextColor(candidate.color) ? candidate.color : DEFAULT_TEXT_COLOR,
            size: isStoreTextSize(candidate.size) ? candidate.size : 'medium' as const,
            bold: candidate.bold === true,
            order: Number.isSafeInteger(candidate.order) && Number(candidate.order) >= 0 ? Number(candidate.order) : 0,
            fixed: false,
            section: candidate.section,
            customized: true,
        }];
    }).slice(0, 100);

    const blocks = [...fixedBlocks, ...customBlocks];
    for (const section of ['header', 'hero-left', 'hero-right', 'faq-intro', 'faq-list', 'faq-answers', 'footer'] as const) {
        blocks
            .filter(block => block.section === section)
            .sort((a, b) => a.order - b.order)
            .forEach((block, index) => { block.order = index; });
    }
    const sectionOrder: StoreTextSection[] = ['header', 'hero-left', 'hero-right', 'faq-intro', 'faq-list', 'faq-answers', 'footer'];
    return blocks.sort((a, b) => sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section) || a.order - b.order);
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

    const normalizedStore = {
        name: text(store.name, DEFAULT_STORE_SETTINGS.store.name) || DEFAULT_STORE_SETTINGS.store.name,
        logoUrl: safeImageUrl(store.logoUrl, ''),
        coverUrl: safeImageUrl(store.coverUrl, ''),
        description: text(store.description, DEFAULT_STORE_SETTINGS.store.description) || DEFAULT_STORE_SETTINGS.store.description,
    };
    const normalizedSettings: StoreSettings = {
        store: normalizedStore,
        contentBlocks: [],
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
    normalizedSettings.contentBlocks = normalizeContentBlocks(root.contentBlocks, normalizedStore);
    return normalizedSettings;
}
