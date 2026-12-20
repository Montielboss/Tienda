import { Link } from 'react-router';
import { Plus, Check, Package, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { type ProductListItem, formatCurrency } from '@/api/ecommerce-api';
import { cartLineFromVariant, useCart } from '@/hooks/use-ecommerce-cart';
import { productCategory } from '@/lib/product-category';
import { useWhatsAppOrder } from '@/hooks/use-whatsapp-order';
import { WhatsAppIcon } from '@/components/whatsapp-icon';

export function ProductCard({ product }: { product: ProductListItem }) {
    const cart = useCart();
    const order = useWhatsAppOrder();
    const [added, setAdded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const quickAdd = product.variants.length === 1 && !product.options.length && !product.variants[0]?.donation && product.type.value !== 'booking' && !product.custom_fields.length;
    const availableStock = cart.getAvailableStock({ productId: product.id, stockAvailable: product.stockAvailable });

    async function add() {
        if (busy || cart.isLoading) return;
        setBusy(true);
        setError('');
        setAdded(false);
        try {
            const variant = product.variants[0];
            if (!product.purchasable || !variant) { setError('Este producto no está disponible ahora.'); return; }
            if (!quickAdd) { setError('Abre el producto para elegir sus opciones.'); return; }
            const productQuantityInCart = cart.lines
                .filter(line => line.productId === product.id)
                .reduce((total, line) => total + line.quantity, 0);
            if (availableStock !== null && productQuantityInCart + 1 > availableStock) {
                setError(availableStock > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Sin existencias por el momento.');
                return;
            }
            if (variant.manage_inventory === true) {
                const available = variant.inventory_quantity ?? 0;
                const inCart = cart.lines.find(line => line.variantId === variant.id)?.quantity ?? 0;
                if (inCart + 1 > available) { setError(available > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Sin existencias por el momento.'); return; }
            }
            cart.addLine(cartLineFromVariant({ product, variant }));
            setAdded(true);
        } catch { setError('No pudimos agregarlo. Inténtalo de nuevo.'); }
        finally { setBusy(false); }
    }

    async function buyNow() {
        const variant = product.variants[0];
        if (!product.purchasable || !variant) {
            setError('Este producto no está disponible ahora.');
            return;
        }
        await order.placeOrder([{
            productId: product.id,
            name: product.title,
            ...(product.variants.length > 1 && variant.title ? { variantTitle: variant.title } : {}),
            quantity: 1,
            priceInCents: variant.sale_price_in_cents ?? variant.price_in_cents,
        }], 'compra directa');
    }

    return <article className="product-card relative">
        <Link className="product-image relative block" to={`/producto/${product.url_handle}`} aria-label={`Ver ${product.title}`}>{product.image ? <img src={product.image} alt={product.title} loading="lazy" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><Package size={48} strokeWidth={1} /></div>}<span className="absolute left-3 top-3 rounded-md bg-background/95 px-2 py-1.5 text-[10px] font-medium">{product.ribbon_text || productCategory(product)}</span></Link>
        <div className="mt-4">
            <Link to={`/producto/${product.url_handle}`} className="text-sm font-semibold">{product.title}</Link>
            <p className="mt-2 text-sm font-semibold text-primary">{product.variants.length > 0 && product.variants.every(variant => variant.donation) ? 'Elige tu aportación' : product.price_formatted || formatCurrency(product.price_in_cents, product.currency_info)}</p>
            {availableStock !== null && availableStock > 0 && availableStock <= 5 && <p className="mb-3 mt-2 text-[11px] font-semibold text-amber-700">¡Quedan solo {availableStock}!</p>}
            <div className="mt-3 grid grid-cols-4 gap-1.5">
                {quickAdd ? (
                    <button type="button" className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-center text-[10px] font-semibold leading-4 text-primary-foreground disabled:opacity-50 sm:text-xs" aria-label={`Agregar ${product.title} al carrito`} disabled={cart.isLoading || busy || !product.purchasable || availableStock === 0} aria-busy={busy} onClick={add}>
                        {busy ? <LoaderCircle size={15} className="shrink-0 animate-spin" /> : added ? <Check size={15} className="shrink-0" /> : <Plus size={15} className="shrink-0" />}
                        <span>{busy ? 'Agregando…' : added ? 'Agregar otro' : 'Agregar al carrito'}</span>
                    </button>
                ) : (
                    <Link to={`/producto/${product.url_handle}`} className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-center text-[10px] font-semibold leading-4 text-primary-foreground sm:text-xs">
                        <Plus size={15} className="shrink-0" /><span>Agregar al carrito</span>
                    </Link>
                )}
                <button type="button" className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md bg-[#25D366] px-0.5 text-[9px] font-semibold leading-3 text-white hover:bg-[#20BD5A] disabled:opacity-50 sm:flex-row sm:gap-1 sm:px-1.5 sm:text-xs" aria-label={`Comprar ${product.title} por WhatsApp`} disabled={order.isBusy || !product.purchasable} onClick={() => void buyNow()}>
                    <WhatsAppIcon className="h-4 w-4 shrink-0" /><span>Comprar</span>
                </button>
            </div>
        </div>
        {added && <p className="mt-3 text-xs text-primary" role="status">Agregado. <Link to="/carrito" className="font-semibold underline">Ver carrito</Link></p>}
        {error && <p className="mt-3 text-xs text-destructive" role="alert">{error} <Link to={`/producto/${product.url_handle}`} className="underline">Ver producto</Link></p>}
        {order.error && <p className="mt-3 text-xs text-destructive" role="alert">{order.error}</p>}
    </article>;
}
