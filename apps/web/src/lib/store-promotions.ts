import { Timestamp } from 'firebase/firestore';

export type StoreOfferDuration = 'manual' | 'hours' | 'date';

export type StoreOffer = {
    id: string;
    category: string;
    discountPercent: number;
    startsAt: number;
    endsAt: number | null;
    duration: StoreOfferDuration;
    status: 'activa' | 'vencida';
};

export type StoreCombo = {
    id: string;
    category1: string;
    category2: string;
    type: 'porcentaje' | '2x1';
    discountPercent: number;
    active: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function promotionTimestamp(value: unknown): number | null {
    if (value instanceof Timestamp) return value.toMillis();
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

export function normalizeStoreOffer(id: string, value: unknown): StoreOffer | null {
    if (!isRecord(value)) return null;
    const category = typeof value.categoria === 'string' ? value.categoria.trim() : '';
    const discountPercent = Number(value.porcentaje);
    const startsAt = promotionTimestamp(value.fechaInicio);
    const endsAt = promotionTimestamp(value.fechaFin);
    const duration = value.duracion;
    if (!category || !Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent >= 100 || startsAt === null) return null;
    return {
        id,
        category,
        discountPercent,
        startsAt,
        endsAt,
        duration: duration === 'hours' || duration === 'date' ? duration : 'manual',
        status: value.estado === 'vencida' ? 'vencida' : 'activa',
    };
}

export function normalizeStoreCombo(id: string, value: unknown): StoreCombo | null {
    if (!isRecord(value)) return null;
    const category1 = typeof value.categoria1 === 'string' ? value.categoria1.trim() : '';
    const category2 = typeof value.categoria2 === 'string' ? value.categoria2.trim() : '';
    const type = value.tipo;
    const discountPercent = Number(value.descuento);
    if (!category1 || !category2 || (type !== 'porcentaje' && type !== '2x1')) return null;
    if (type === 'porcentaje' && (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent >= 100)) return null;
    return {
        id,
        category1,
        category2,
        type,
        discountPercent: type === 'porcentaje' ? discountPercent : 0,
        active: value.activo === true,
    };
}

export function activeCategoryOffer(offers: StoreOffer[], category: string, now = Date.now()): StoreOffer | null {
    return offers
        .filter(offer => offer.category === category
            && offer.status !== 'vencida'
            && offer.startsAt <= now
            && (offer.endsAt === null || offer.endsAt > now))
        .sort((a, b) => b.discountPercent - a.discountPercent)[0] ?? null;
}

export function discountedPrice(priceInCents: number, discountPercent: number): number {
    return Math.max(0, Math.round(priceInCents * (100 - discountPercent) / 100));
}
