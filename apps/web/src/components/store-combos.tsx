import { useMemo, useState } from 'react';
import { LoaderCircle, PackagePlus } from 'lucide-react';
import type { ProductListItem, ProductVariant } from '@/api/ecommerce-api';
import { formatCurrency } from '@/api/ecommerce-api';
import { cartLineKey, useCart } from '@/hooks/use-ecommerce-cart';
import { useStorePromotions } from '@/hooks/use-store-promotions';
import { activeCategoryOffer, discountedPrice } from '@/lib/store-promotions';
import { productCategory } from '@/lib/product-category';
import { useOptionalStoreTextEditor } from '@/components/store-text';

type Selection = { first: string; second: string };

function firstAvailableVariant(product: ProductListItem): ProductVariant | null {
    const variant = product.variants[0];
    if (!variant || variant.donation || product.type.value === 'booking') return null;
    if (variant.manage_inventory && (variant.inventory_quantity ?? 0) <= 0) return null;
    return variant;
}

export function StoreCombos({ products }: { products: ProductListItem[] }) {
    const cart = useCart();
    const editor = useOptionalStoreTextEditor();
    const { combos, offers, loading } = useStorePromotions();
    const [selections, setSelections] = useState<Record<string, Selection>>({});
    const [busyComboId, setBusyComboId] = useState<string | null>(null);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const availableProducts = useMemo(() => products.filter(product => product.stockAvailable !== 0 && firstAvailableVariant(product)), [products]);
    const activeCombos = combos.filter(combo => combo.active);

    if (loading || !activeCombos.length) return null;

    function productOptions(category: string) {
        return availableProducts.filter(product => productCategory(product) === category);
    }

    function selectedProduct(id: string) {
        return availableProducts.find(product => product.id === id);
    }

    function priceFor(product: ProductListItem, variant: ProductVariant): number {
        const basePrice = variant.sale_price_in_cents ?? variant.price_in_cents;
        const offer = activeCategoryOffer(offers, productCategory(product));
        return offer ? discountedPrice(basePrice, offer.discountPercent) : basePrice;
    }

    async function addCombo(comboId: string, category1: string, category2: string, type: 'porcentaje' | '2x1', discountPercent: number) {
        const selection = selections[comboId];
        const firstProduct = selection ? selectedProduct(selection.first) : undefined;
        const secondProduct = selection ? selectedProduct(selection.second) : undefined;
        const firstVariant = firstProduct ? firstAvailableVariant(firstProduct) : null;
        const secondVariant = secondProduct ? firstAvailableVariant(secondProduct) : null;
        if (!firstProduct || !secondProduct || !firstVariant || !secondVariant) {
            setError('Elige un producto disponible en las dos categorías.');
            return;
        }
        const firstPrice = priceFor(firstProduct, firstVariant);
        const secondPrice = priceFor(secondProduct, secondVariant);
        const subtotal = firstPrice + secondPrice;
        const finalPrice = type === '2x1' ? Math.max(firstPrice, secondPrice) : discountedPrice(subtotal, discountPercent);
        const line = {
            productId: `combo-${comboId}`,
            variantId: `${comboId}:${firstProduct.id}:${firstVariant.id}:${secondProduct.id}:${secondVariant.id}`,
            title: `Combo ${category1} + ${category2}`,
            image: firstVariant.image_url || firstProduct.image || null,
            stockAvailable: null,
            priceInCents: finalPrice,
            currencyInfo: firstVariant.currency_info ?? secondVariant.currency_info,
            quantity: 1,
            comboItems: [
                { productId: firstProduct.id, variantId: firstVariant.id, title: firstProduct.title, quantity: 1, priceInCents: firstPrice, stockAvailable: firstProduct.stockAvailable, variantStockAvailable: firstVariant.inventory_quantity, manageInventory: firstVariant.manage_inventory },
                { productId: secondProduct.id, variantId: secondVariant.id, title: secondProduct.title, quantity: 1, priceInCents: secondPrice, stockAvailable: secondProduct.stockAvailable, variantStockAvailable: secondVariant.inventory_quantity, manageInventory: secondVariant.manage_inventory },
            ],
        };
        setBusyComboId(comboId);
        setError('');
        setNotice('');
        try {
            const added = cart.addLine(line);
            if (!added) {
                setError('No hay suficientes existencias para agregar este combo.');
                return;
            }
            cart.showAddedToCart(cartLineKey(added));
            setNotice('Combo agregado al carrito.');
        } finally {
            setBusyComboId(null);
        }
    }

    return (
        <section className="mb-12 grid gap-4" aria-label="Combos disponibles">
            <div><p className="eyebrow mb-2 text-primary">AHORRA AL COMBINAR</p><h2 className="section-title">Arma tu combo.</h2></div>
            <div className="grid gap-4 md:grid-cols-2">
                {activeCombos.map(combo => {
                    const selection = selections[combo.id] ?? { first: '', second: '' };
                    const first = selectedProduct(selection.first);
                    const second = selectedProduct(selection.second);
                    const firstVariant = first ? firstAvailableVariant(first) : null;
                    const secondVariant = second ? firstAvailableVariant(second) : null;
                    const firstPrice = first && firstVariant ? priceFor(first, firstVariant) : 0;
                    const secondPrice = second && secondVariant ? priceFor(second, secondVariant) : 0;
                    const originalTotal = firstPrice + secondPrice;
                    const comboPrice = combo.type === '2x1'
                        ? Math.max(firstPrice, secondPrice)
                        : discountedPrice(originalTotal, combo.discountPercent);
                    const available = first && second ? cart.getRemainingStock({
                        productId: `combo-${combo.id}`,
                        stockAvailable: null,
                        comboItems: [
                            { productId: first.id, variantId: firstVariant?.id ?? '', title: first.title, quantity: 1, priceInCents: firstPrice, stockAvailable: first.stockAvailable, variantStockAvailable: firstVariant?.inventory_quantity, manageInventory: firstVariant?.manage_inventory },
                            { productId: second.id, variantId: secondVariant?.id ?? '', title: second.title, quantity: 1, priceInCents: secondPrice, stockAvailable: second.stockAvailable, variantStockAvailable: secondVariant?.inventory_quantity, manageInventory: secondVariant?.manage_inventory },
                        ],
                    }) : null;
                    return <article key={combo.id} className="grid gap-3 rounded-2xl border border-border bg-background p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3"><h3 className="font-bold">Combo: {combo.category1} + {combo.category2}</h3><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">{combo.type === '2x1' ? '2x1' : `${combo.discountPercent}% OFF`}</span></div>
                        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                            <label className="grid gap-2 text-xs font-medium">{combo.category1}<select value={selection.first} disabled={Boolean(editor)} onChange={event => setSelections(current => ({ ...current, [combo.id]: { ...selection, first: event.target.value } }))} className="h-12 min-w-0 rounded-lg border border-border bg-background px-3"><option value="">Elige producto</option>{productOptions(combo.category1).map(product => <option key={product.id} value={product.id}>{product.title}</option>)}</select></label>
                            <span className="hidden pb-3 text-center font-bold sm:block">+</span>
                            <label className="grid gap-2 text-xs font-medium">{combo.category2}<select value={selection.second} disabled={Boolean(editor)} onChange={event => setSelections(current => ({ ...current, [combo.id]: { ...selection, second: event.target.value } }))} className="h-12 min-w-0 rounded-lg border border-border bg-background px-3"><option value="">Elige producto</option>{productOptions(combo.category2).map(product => <option key={product.id} value={product.id}>{product.title}</option>)}</select></label>
                        </div>
                        {first && second && firstVariant && secondVariant && <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"><span className="text-muted-foreground line-through">{formatCurrency(originalTotal, firstVariant.currency_info)}</span><strong className="text-lg text-rose-600">{formatCurrency(comboPrice, firstVariant.currency_info)}</strong></div>}
                        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
                        {notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
                        <button type="button" className="primary-button w-full" disabled={Boolean(editor) || !first || !second || available === 0 || busyComboId === combo.id} onClick={() => void addCombo(combo.id, combo.category1, combo.category2, combo.type, combo.discountPercent)}>
                            {busyComboId === combo.id ? <LoaderCircle size={16} className="animate-spin" /> : <PackagePlus size={16} />}
                            {editor ? 'Vista previa' : 'Agregar combo al carrito'}
                        </button>
                    </article>;
                })}
            </div>
        </section>
    );
}
