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
                || (typeof line.variantStockAvailable === 'number' && Number.isInteger(line.variantStockAvailable) && line.variantStockAvailable >= 0))) : [];
    } catch {
        return [];
    }
};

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
    getAvailableStock: (line: Pick<CartLine, 'productId' | 'stockAvailable'>) => number | null;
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
        () => [...new Set(lines.map(line => line.productId))].sort().join('\u0000'),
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
        const productQuantity = linesRef.current
            .filter(current => current.productId === line.productId)
            .reduce((total, current) => total + current.quantity, 0);
        const available = Object.hasOwn(stockByProductId, line.productId)
            ? stockByProductId[line.productId]
            : line.stockAvailable ?? null;
        const variantQuantity = linesRef.current
            .filter(current => current.variantId === line.variantId)
            .reduce((total, current) => total + current.quantity, 0);

        if (existing && line.donationAmountInCents) {
            return null;
        }
        if (available !== null && productQuantity + quantity > available) return null;
        if (line.manageInventory && line.variantStockAvailable !== null && line.variantStockAvailable !== undefined
            && variantQuantity + quantity > line.variantStockAvailable) return null;

        const current = linesRef.current;
        const next = existing
            ? current.map(item => (cartLineKey(item) === key ? { ...item, quantity: item.quantity + quantity } : item))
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
        const available = Object.hasOwn(stockByProductId, line.productId)
            ? stockByProductId[line.productId]
            : line.stockAvailable ?? null;
        const otherProductQuantity = linesRef.current
            .filter(item => item.productId === line.productId && cartLineKey(item) !== key)
            .reduce((total, item) => total + item.quantity, 0);
        const otherVariantQuantity = linesRef.current
            .filter(item => item.variantId === line.variantId && cartLineKey(item) !== key)
            .reduce((total, item) => total + item.quantity, 0);
        if (available !== null && otherProductQuantity + nextQuantity > available) return;
        if (line.manageInventory && line.variantStockAvailable !== null && line.variantStockAvailable !== undefined
            && otherVariantQuantity + nextQuantity > line.variantStockAvailable) return;

        const delta = nextQuantity - line.quantity;

        commit(linesRef.current.map(item => (cartLineKey(item) === key ? { ...item, quantity: nextQuantity } : item)));
        reportCartEvent(delta > 0 ? EcommerceTrackingEvent.AddToCart : EcommerceTrackingEvent.RemoveFromCart, line, Math.abs(delta));
    }, [removeLine, commit, stockByProductId]);

    const clear = useCallback(() => commit([]), [commit]);
    const getAvailableStock = useCallback((line: Pick<CartLine, 'productId' | 'stockAvailable'>) => (
        Object.hasOwn(stockByProductId, line.productId)
            ? stockByProductId[line.productId]
            : line.stockAvailable ?? null
    ), [stockByProductId]);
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
        addedLineKey,
        showAddedToCart,
        closeAddedToCart,
        clear,
    }), [lines, isLoading, addLine, setQuantity, removeLine, getAvailableStock, addedLineKey, showAddedToCart, closeAddedToCart, clear]);

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
    const cart = useContext(CartContext);

    if (!cart) {
        throw new Error('useCart() needs <CartProvider> — mount it once in src/root.tsx');
    }

    return cart;
}
