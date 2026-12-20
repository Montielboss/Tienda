import { useEffect } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { formatCurrency } from '@/api/ecommerce-api';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useCart } from '@/hooks/use-ecommerce-cart';

export function AddedToCartDialog() {
    const cart = useCart();
    const line = cart.lines.find(item => `${item.productId}:${item.variantId}` === cart.addedLineKey) ?? null;
    const lineKey = line ? `${line.productId}:${line.variantId}` : null;
    const stockAvailable = line ? cart.getAvailableStock(line) : null;
    const otherProductQuantity = line
        ? cart.lines.filter(item => item.productId === line.productId && `${item.productId}:${item.variantId}` !== lineKey)
            .reduce((total, item) => total + item.quantity, 0)
        : 0;
    const variantStock = line?.manageInventory ? line.variantStockAvailable ?? null : null;
    const productLimit = stockAvailable === null ? null : Math.max(0, stockAvailable - otherProductQuantity);
    const maxQuantity = productLimit === null
        ? variantStock
        : variantStock === null ? productLimit : Math.min(productLimit, variantStock);

    useEffect(() => {
        if (cart.addedLineKey && !line) cart.closeAddedToCart();
    }, [cart.addedLineKey, cart.closeAddedToCart, line]);

    return (
        <Dialog open={Boolean(cart.addedLineKey && line)} onOpenChange={open => { if (!open) cart.closeAddedToCart(); }}>
            <DialogContent className="w-[calc(100%-2rem)] max-w-[420px] rounded-2xl p-5 sm:p-6">
                {line && <>
                    <div className="flex flex-col items-center gap-2 pt-1 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check size={26} strokeWidth={2.5} />
                        </span>
                        <DialogTitle className="text-lg font-bold">Agregado al carrito</DialogTitle>
                    </div>
                    <div className="flex items-center gap-4 rounded-xl bg-muted/50 p-3">
                        {line.image
                            ? <img src={line.image} alt="" className="h-20 w-20 shrink-0 rounded-lg bg-background object-cover" />
                            : <div className="h-20 w-20 shrink-0 rounded-lg bg-background" aria-hidden="true" />}
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-semibold">{line.title}</p>
                            {line.variantTitle && <p className="mt-1 text-xs text-muted-foreground">{line.variantTitle}</p>}
                            <p className="mt-1 text-sm font-bold text-primary">{formatCurrency(line.priceInCents, line.currencyInfo)}</p>
                            <p className={`mt-1 text-xs font-medium ${stockAvailable === 0 ? 'text-destructive' : 'text-emerald-700'}`}>
                                {stockAvailable === 0 ? 'Sin existencias' : 'En stock'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Cantidad</span>
                        <div className="flex h-10 items-center rounded-lg border border-border">
                            <button
                                type="button"
                                className="flex h-10 w-10 items-center justify-center rounded-l-lg disabled:opacity-40"
                                aria-label="Reducir cantidad"
                                disabled={line.quantity <= 1}
                                onClick={() => { if (lineKey) cart.setQuantity(lineKey, line.quantity - 1); }}
                            ><Minus size={16} /></button>
                            <span className="w-9 text-center text-sm font-semibold" aria-live="polite">{line.quantity}</span>
                            <button
                                type="button"
                                className="flex h-10 w-10 items-center justify-center rounded-r-lg disabled:opacity-40"
                                aria-label="Aumentar cantidad"
                                disabled={maxQuantity !== null && line.quantity >= maxQuantity}
                                onClick={() => { if (lineKey) cart.setQuantity(lineKey, line.quantity + 1); }}
                            ><Plus size={16} /></button>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                        <DialogClose asChild>
                            <button type="button" className="min-h-12 rounded-lg border border-primary bg-background px-2 text-xs font-semibold text-primary sm:text-sm" onClick={cart.closeAddedToCart}>
                                Seguir viendo
                            </button>
                        </DialogClose>
                        <Link to="/carrito" className="flex min-h-12 items-center justify-center rounded-lg bg-primary px-2 text-center text-xs font-semibold text-primary-foreground sm:text-sm" onClick={cart.closeAddedToCart}>
                            Ver carrito
                        </Link>
                    </div>
                </>}
            </DialogContent>
        </Dialog>
    );
}
