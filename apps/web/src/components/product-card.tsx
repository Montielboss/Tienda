import { Link } from 'react-router';
import { ArrowUpRight, Plus, Check, Package, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { type ProductListItem, formatCurrency, getProductQuantities } from '@/api/ecommerce-api';
import { cartLineFromVariant, useCart } from '@/hooks/use-ecommerce-cart';
import { productCategory } from '@/lib/product-category';

export function ProductCard({ product }: { product: ProductListItem }) {
    const { addLine, isLoading, lines } = useCart();
    const [added, setAdded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const quickAdd = product.variants.length === 1 && !product.options.length && !product.variants[0]?.donation && product.type.value !== 'booking' && !product.custom_fields.length;
    async function add() {
        if (busy || isLoading) return;
        setBusy(true);
        setError('');
        setAdded(false);
        try {
            const variant = product.variants[0];
            if (!product.purchasable || !variant) { setError('Este producto no está disponible ahora.'); return; }
            if (!quickAdd) { setError('Abre el producto para elegir sus opciones.'); return; }
            // The loader already supplies the full variant and its price. Only tracked
            // stock needs another request; an untracked product can be added immediately.
            if (variant.manage_inventory === true) {
                const stock = await getProductQuantities({ fields: 'inventory_quantity', product_ids: [product.id] });
                const available = stock.variants.find(item => item.id === variant.id)?.inventory_quantity ?? variant.inventory_quantity ?? 0;
                const inCart = lines.find(line => line.variantId === variant.id)?.quantity ?? 0;
                if (inCart + 1 > available) { setError(available > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Sin existencias por el momento.'); return; }
            }
            addLine(cartLineFromVariant({ product, variant }));
            setAdded(true);
        } catch { setError('No pudimos agregarlo. Inténtalo de nuevo.'); }
        finally { setBusy(false); }
    }
    return <article className="product-card relative">
        <Link className="product-image relative block" to={`/producto/${product.url_handle}`} aria-label={`Ver ${product.title}`}>{product.image ? <img src={product.image} alt={product.title} loading="lazy" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><Package size={48} strokeWidth={1} /></div>}<span className="absolute left-3 top-3 rounded-md bg-background/95 px-2 py-1.5 text-[10px] font-medium">{product.ribbon_text || productCategory(product)}</span></Link>
        <div className="mt-4"><Link to={`/producto/${product.url_handle}`} className="text-sm font-semibold">{product.title}</Link><p className="mb-4 mt-2 text-sm font-semibold text-primary">{product.variants.length > 0 && product.variants.every(variant => variant.donation) ? 'Elige tu aportación' : product.price_formatted || formatCurrency(product.price_in_cents, product.currency_info)}</p>
            {quickAdd ? <button type="button" className="product-add-button" aria-label={`Agregar ${product.title} al carrito`} disabled={isLoading || busy || !product.purchasable} aria-busy={busy} onClick={add}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : added ? <Check size={16} /> : <Plus size={16} />}<span>{busy ? 'Agregando…' : added ? 'Agregar otro' : !product.purchasable ? 'No disponible' : 'Agregar al carrito'}</span></button> : <Link to={`/producto/${product.url_handle}`} className="product-add-button">{product.type.value === 'booking' ? 'Ver horarios' : 'Elegir opciones'}<ArrowUpRight size={16} /></Link>}
        </div>
        {added && <p className="mt-3 text-xs text-primary" role="status">Agregado. <Link to="/carrito" className="font-semibold underline">Ver carrito</Link></p>}
        {error && <p className="mt-3 text-xs text-destructive" role="alert">{error} <Link to={`/producto/${product.url_handle}`} className="underline">Ver producto</Link></p>}
    </article>;
}
