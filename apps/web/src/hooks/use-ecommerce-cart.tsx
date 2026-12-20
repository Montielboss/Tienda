import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
    CART_STORAGE_KEY,
    type CartLine,
    cartLineKey,
    type CurrencyInfo,
    EcommerceTrackingEvent,
    type EcommerceTrackingItem,
    type ProductListItem,
    type ProductVariant,
    trackEcommerceEvent,
    trackedProductUnits,
} from '@/api/ecommerce-api';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type { CartLine };
export { cartLineKey };

export type NewCartLine = Omit<CartLine, 'quantity'> & { quantity?: number };
type StockLookupLine = Pick<CartLine, 'productId' | 'stockAvailable'> & Partial<Pick<CartLine, 'variantId' | 'variantStockAvailable' | 'manageInventory' | 'comboItems'>>;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * A cart line for a variant picked on a product page or card. Pass
 * `donationAmountInCents` for a custom-amount donation; its placeholder price is
 * never used.
 */
export const cartLineFromVariant = ({
    product,
    variant,
    quantity = 1,
    donationAmountInCents,
}: {
    product: Pick<ProductListItem, 'id' | 'title' | 'image' | 'variants' | 'stockAvailable'>;
    variant: ProductVariant;
    quantity?: number;
    donationAmountInCents?: number;
}): NewCartLine => ({
    productId: product.id,
    variantId: variant.id,
    title: product.title,
    stockAvailable: product.stockAvailable,
    ...(product.variants.length > 1 && variant.title ? { variantTitle: variant.title } : {}),
    ...(variant.manage_inventory ? { variantStockAvailable: variant.inventory_quantity ?? 0 } : {}),
    priceInCents: donationAmountInCents ?? variant.sale_price_in_cents ?? variant.price_in_cents,
    currencyInfo: variant.currency_info,
    image: variant.image_url || product.image || null,
    quantity: donationAmountInCents ? 1 : quantity,
    manageInventory: variant.manage_inventory,
    ...(donationAmountInCents ? { donationAmountInCents } : {}),
});

const toTrackingItem = (line: CartLine, quantity = line.quantity): EcommerceTrackingItem => ({
    product: { id: line.productId, title: line.title },
    variant: {
        id: line.variantId,
        price_in_cents: line.priceInCents,
        currency_info: line.currencyInfo,
        ...(line.variantTitle ? { title: line.variantTitle } : {}),
    },
    quantity,
});

// Optional analytics must never block a cart change or its confirmation.
const reportCartEvent = (event: EcommerceTrackingEvent, line: CartLine, quantity = line.quantity) => {
    try {
        trackEcommerceEvent({ event, items: [toTrackingItem(line, quantity)] });
    } catch {
        // The line is already saved even if the tracking bridge is unavailable.
    }
};

const readStoredLines = (): CartLine[] => {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]');

        return Array.isArray(stored) ? stored.filter((line): line is CartLine =>
            line !== null && typeof line === 'object'
            && typeof line.productId === 'string' && typeof line.variantId === 'string'
            && typeof line.title === 'string' && Number.isFinite(line.priceInCents)
            && Number.isInteger(line.quantity) && line.quantity > 0
            && (line.stockAvailable === undefined || line.stockAvailable === null
                || (typeof line.stockAvailable === 'number' && Number.isInteger(line.stockAvailable) && line.stockAvailable >= 0))
            && (line.variantStockAvailable === undefined || line.variantStockAvailable === null
                || (typeof line.variantStockAvailable === 'number' && Number.isInteger(line.variantStockAvailable) && line.variantStockAvailable >= 0))
            && (line.comboItems === undefined || (Array.isArray(line.comboItems) && line.comboItems.every((item: unknown) =>
                isRecord(item)
                && typeof item.productId === 'string' && typeof item.variantId === 'string'
                && typeof item.title === 'string' && typeof item.quantity === 'number' && Number.isInteger(item.quantity) && item.quantity > 0
                && typeof item.priceInCents === 'number' && Number.isInteger(item.priceInCents) && item.priceInCents >= 0
            )))) : [];
    } catch {
        return [];
    }
};

function lineComponents(line: Partial<CartLine> & Pick<CartLine, 'productId' | 'stockAvailable'>): NonNullable<CartLine['comboItems']> {
    if (line.comboItems?.length) return line.comboItems;
    return [{
        productId: line.productId,
        variantId: line.variantId ?? '',
        title: line.title ?? '',
        quantity: 1,
        priceInCents: line.priceInCents ?? 0,
        stockAvailable: line.stockAvailable,
        variantStockAvailable: line.variantStockAvailable,
        manageInventory: line.manageInventory,
    }];
}

function usedUnits(lines: CartLine[], productId: string, exceptKey?: string, variantId?: string): number {
    return lines
        .filter(line => !exceptKey || cartLineKey(line) !== exceptKey)
        .flatMap(line => lineComponents(line).map(component => ({
            ...component,
            bundles: line.quantity,
        })))
        .filter(component => component.productId === productId && (!variantId || (component.manageInventory && component.variantId === variantId)))
        .reduce((total, component) => total + component.quantity * component.bundles, 0);
}

function canSetLineQuantity(
    line: CartLine,
    quantity: number,
    lines: CartLine[],
    stockByProductId: Record<string, number | null>,
    exceptKey?: string,
): boolean {
    const components = lineComponents(line);
    const productRequirements = new Map<string, number>();
    const variantRequirements = new Map<string, { productId: string; variantId: string; quantity: number; available: number }>();
    for (const component of components) {
        productRequirements.set(component.productId, (productRequirements.get(component.productId) ?? 0) + component.quantity);
        if (component.manageInventory && component.variantStockAvailable !== null && component.variantStockAvailable !== undefined) {
            const key = `${component.productId}:${component.variantId}`;
            const current = variantRequirements.get(key);
            variantRequirements.set(key, {
                productId: component.productId,
                variantId: component.variantId,
                quantity: (current?.quantity ?? 0) + component.quantity,
                available: component.variantStockAvailable,
            });
        }
    }

    for (const [productId, requiredPerBundle] of productRequirements) {
        const component = components.find(item => item.productId === productId)!;
        const available = Object.hasOwn(stockByProductId, productId)
            ? stockByProductId[productId]
            : component.stockAvailable ?? null;
        if (available !== null && usedUnits(lines, productId, exceptKey) + requiredPerBundle * quantity > available) return false;
    }
    for (const requirement of variantRequirements.values()) {
        if (usedUnits(lines, requirement.productId, exceptKey, requirement.variantId) + requirement.quantity * quantity > requirement.available) return false;
    }
    return true;
}

type CartContextValue = {
    lines: CartLine[];
    /** True until the stored cart has loaded after hydration: render a neutral badge, not "0". */
    isLoading: boolean;
    itemCount: number;
    totalInCents: number;
    /** The cart's currency, for `formatCurrency(totalInCents, currencyInfo)`. */
    currencyInfo: CurrencyInfo | null;
    addLine: (line: NewCartLine) => CartLine | null;
    setQuantity: (key: string, quantity: number) => void;
    removeLine: (key: string) => void;
    getAvailableStock: (line: StockLookupLine) => number | null;
    getRemainingStock: (line: StockLookupLine) => number | null;
    addedLineKey: string | null;
    showAddedToCart: (key: string) => void;
    closeAddedToCart: () => void;
    /** Stable across renders, so `/checkout/success` can call it from an effect. */
    clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

/**
 * One cart for the whole site, persisted in localStorage and kept in step across
 * tabs. Mount it once in `src/root.tsx`, around everything `Layout` renders, so
 * the header badge, product pages and the cart page share it:
 *
 *   <body><CartProvider>{children}</CartProvider>…</body>
 *
 * It reports `add_to_cart` and `remove_from_cart` itself. Product views and
 * opening the cart are still the page's to report (see the ecommerce skill).
 */
export function CartProvider({ children }: { children: ReactNode }) {
    const [lines, setLines] = useState<CartLine[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [stockByProductId, setStockByProductId] = useState<Record<string, number | null>>({});
    const [addedLineKey, setAddedLineKey] = useState<string | null>(null);
    const linesRef = useRef(lines);
    const watchedProductIdsKey = useMemo(
        () => [...new Set(lines.flatMap(line => lineComponents(line).map(component => component.productId)))].sort().join('\u0000'),
        [lines],
    );

    useEffect(() => {
        const productIds = watchedProductIdsKey ? watchedProductIdsKey.split('\u0000') : [];
        setStockByProductId(current => Object.fromEntries(
            Object.entries(current).filter(([productId]) => productIds.includes(productId)),
        ));
        if (!productIds.length) return;

        const unsubscribers = productIds.map(productId => onSnapshot(
            doc(db, 'products', productId),
            snapshot => setStockByProductId(current => ({
                ...current,
                [productId]: snapshot.exists() ? trackedProductUnits(snapshot.data()) : 0,
            })),
            error => console.error(`No se pudo actualizar el inventario de ${productId}:`, error),
        ));

        return () => unsubscribers.forEach(unsubscribe => unsubscribe());
    }, [watchedProductIdsKey]);

    // Commit state, the callback snapshot and storage together. Waiting for an
    // effect could lose a newly added line when the shopper immediately navigates.
    const commit = useCallback((next: CartLine[]) => {
        linesRef.current = next;
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Storage can be blocked; the active in-page cart remains usable.
        }
        setLines(next);
    }, []);

    useEffect(() => {
        const stored = readStoredLines();
        linesRef.current = stored;
        setLines(stored);
        setIsLoading(false);

        const onStorage = (event: StorageEvent) => {
            if (event.key === CART_STORAGE_KEY || event.key === null) {
                const next = readStoredLines();
                linesRef.current = next;
                setLines(next);
            }
        };

        window.addEventListener('storage', onStorage);

        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const addLine = useCallback((newLine: NewCartLine): CartLine | null => {
        const quantity = newLine.donationAmountInCents ? 1 : Math.max(1, Math.floor(newLine.quantity ?? 1));
        const line: CartLine = { ...newLine, quantity };
        const key = cartLineKey(line);
        const existing = linesRef.current.find(current => cartLineKey(current) === key);
        if (existing && line.donationAmountInCents) {
            return null;
        }

        const current = linesRef.current;
        const mergedLine = existing ? { ...existing, quantity: existing.quantity + quantity } : line;
        if (!canSetLineQuantity(mergedLine, mergedLine.quantity, current, stockByProductId, existing ? key : undefined)) return null;
        const next = existing
            ? current.map(item => (cartLineKey(item) === key ? mergedLine : item))
            : [...current, line];
        commit(next);
        reportCartEvent(EcommerceTrackingEvent.AddToCart, line, quantity);
        return next.find(item => cartLineKey(item) === key) ?? null;
    }, [commit, stockByProductId]);

    const removeLine = useCallback((key: string) => {
        const line = linesRef.current.find(current => cartLineKey(current) === key);

        if (!line) {
            return;
        }

        commit(linesRef.current.filter(item => cartLineKey(item) !== key));
        reportCartEvent(EcommerceTrackingEvent.RemoveFromCart, line);
    }, [commit]);

    const setQuantity = useCallback((key: string, quantity: number) => {
        const line = linesRef.current.find(current => cartLineKey(current) === key);
        const nextQuantity = Math.floor(quantity);

        if (!line || line.donationAmountInCents || nextQuantity === line.quantity) {
            return;
        }

        if (nextQuantity <= 0) {
            removeLine(key);

            return;
        }
        if (!canSetLineQuantity(line, nextQuantity, linesRef.current, stockByProductId, key)) return;

        const delta = nextQuantity - line.quantity;

        commit(linesRef.current.map(item => (cartLineKey(item) === key ? { ...item, quantity: nextQuantity } : item)));
        reportCartEvent(delta > 0 ? EcommerceTrackingEvent.AddToCart : EcommerceTrackingEvent.RemoveFromCart, line, Math.abs(delta));
    }, [removeLine, commit, stockByProductId]);

    const clear = useCallback(() => commit([]), [commit]);
    const getAvailableStock = useCallback((line: StockLookupLine) => {
        const components = lineComponents(line);
        let maximum: number | null = null;
        const productRequirements = new Map<string, number>();
        for (const component of components) {
            productRequirements.set(component.productId, (productRequirements.get(component.productId) ?? 0) + component.quantity);
        }
        for (const [productId, required] of productRequirements) {
            const component = components.find(item => item.productId === productId)!;
            const available = Object.hasOwn(stockByProductId, productId)
                ? stockByProductId[productId]
                : component.stockAvailable ?? null;
            if (available !== null) {
                const capacity = Math.floor(Math.max(0, available) / required);
                maximum = maximum === null ? capacity : Math.min(maximum, capacity);
            }
        }
        for (const component of components) {
            if (!component.manageInventory || component.variantStockAvailable === null || component.variantStockAvailable === undefined) continue;
            const requirement = components
                .filter(item => item.productId === component.productId && item.variantId === component.variantId)
                .reduce((total, item) => total + item.quantity, 0);
            const capacity = Math.floor(Math.max(0, component.variantStockAvailable) / requirement);
            maximum = maximum === null ? capacity : Math.min(maximum, capacity);
        }
        return maximum;
    }, [stockByProductId]);
    const getRemainingStock = useCallback((line: StockLookupLine) => {
        const components = lineComponents(line);
        const excludeKey = line.variantId ? `${line.productId}:${line.variantId}` : undefined;
        let maximum: number | null = null;
        const productRequirements = new Map<string, number>();
        for (const component of components) {
            productRequirements.set(component.productId, (productRequirements.get(component.productId) ?? 0) + component.quantity);
        }
        for (const [productId, required] of productRequirements) {
            const component = components.find(item => item.productId === productId)!;
            const available = Object.hasOwn(stockByProductId, productId)
                ? stockByProductId[productId]
                : component.stockAvailable ?? null;
            if (available !== null) {
                const capacity = Math.floor(Math.max(0, available - usedUnits(linesRef.current, productId, excludeKey)) / required);
                maximum = maximum === null ? capacity : Math.min(maximum, capacity);
            }
        }
        for (const component of components) {
            if (!component.manageInventory || component.variantStockAvailable === null || component.variantStockAvailable === undefined) continue;
            const requirement = components
                .filter(item => item.productId === component.productId && item.variantId === component.variantId)
                .reduce((total, item) => total + item.quantity, 0);
            const capacity = Math.floor(Math.max(0, component.variantStockAvailable - usedUnits(linesRef.current, component.productId, excludeKey, component.variantId)) / requirement);
            maximum = maximum === null ? capacity : Math.min(maximum, capacity);
        }
        return maximum;
    }, [stockByProductId]);
    const showAddedToCart = useCallback((key: string) => setAddedLineKey(key), []);
    const closeAddedToCart = useCallback(() => setAddedLineKey(null), []);

    const value = useMemo<CartContextValue>(() => ({
        lines,
        isLoading,
        itemCount: lines.reduce((total, line) => total + line.quantity, 0),
        totalInCents: lines.reduce((total, line) => total + line.priceInCents * line.quantity, 0),
        currencyInfo: lines[0]?.currencyInfo ?? null,
        addLine,
        setQuantity,
        removeLine,
        getAvailableStock,
        getRemainingStock,
        addedLineKey,
        showAddedToCart,
        closeAddedToCart,
        clear,
    }), [lines, isLoading, addLine, setQuantity, removeLine, getAvailableStock, getRemainingStock, addedLineKey, showAddedToCart, closeAddedToCart, clear]);

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
    const cart = useContext(CartContext);

    if (!cart) {
        throw new Error('useCart() needs <CartProvider> — mount it once in src/root.tsx');
    }

    return cart;
}
