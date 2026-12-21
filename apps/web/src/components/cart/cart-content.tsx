import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowUpRight, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { cartLineKey, useCart } from '@/hooks/use-ecommerce-cart';
import { EcommerceTrackingEvent, formatCurrency, trackEcommerceEvent } from '@/api/ecommerce-api';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { cn } from '@/lib/utils';
import { PaymentNotice } from '@/components/payment-notice';
import { WhatsAppIcon } from '@/components/whatsapp-icon';
import { useWhatsAppOrder } from '@/hooks/use-whatsapp-order';
import { calculateOrderTotals } from '@/lib/whatsapp-orders';

export function CartContent() {
    const cart = useCart();
    const order = useWhatsAppOrder();
    const { settings } = useStoreSettings();
    const orderLines = cart.lines.map(line => ({
        productId: line.productId,
        name: line.title,
        ...(line.variantTitle ? { variantTitle: line.variantTitle } : {}),
        quantity: line.quantity,
        priceInCents: line.priceInCents,
        ...(line.comboItems?.length ? {
            comboItems: line.comboItems.map(item => ({
                productId: item.productId,
                name: item.title,
                quantity: item.quantity,
                priceInCents: item.priceInCents,
            })),
        } : {}),
    }));
    const totals = calculateOrderTotals(orderLines, settings.orders);
    const shippingLabel = totals.shippingInCents === null
        ? 'Por confirmar'
        : totals.shippingInCents === 0
            ? 'Gratis'
            : formatCurrency(totals.shippingInCents, cart.currencyInfo ?? undefined);
    const stockShortages = cart.lines.filter(line => {
        const available = cart.getRemainingStock(line);
        return available !== null && line.quantity > available;
    });

    const freeShippingThresholdInCents = settings.orders.freeShippingFrom === null
        ? null
        : Math.round(settings.orders.freeShippingFrom * 100);
    const showFreeShippingBar = freeShippingThresholdInCents !== null && freeShippingThresholdInCents > 0;
    const subtotalInCents = totals.subtotalInCents;
    const freeShippingReached = showFreeShippingBar && subtotalInCents >= freeShippingThresholdInCents;
    const missingForFreeShipping = Math.max(0, freeShippingThresholdInCents - subtotalInCents);
    const freeShippingProgress = showFreeShippingBar
        ? Math.min(100, Math.round((subtotalInCents / freeShippingThresholdInCents) * 100))
        : 0;

    useEffect(() => {
        if (!cart.isLoading && cart.lines.length) {
            trackEcommerceEvent({
                event: EcommerceTrackingEvent.ViewCart,
                items: cart.lines.map(line => ({
                    product: { id: line.productId, title: line.title },
                    variant: { id: line.variantId, price_in_cents: line.priceInCents, currency_info: line.currencyInfo },
                    quantity: line.quantity,
                })),
            });
        }
    }, [cart.isLoading, cart.lines]);

    return (
        <section className="site-width min-h-[65dvh] py-12">
            <Link to="/tienda" className="mb-9 inline-flex min-h-11 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft size={14} /> Seguir explorando</Link>
            <p className="eyebrow mb-3 text-muted-foreground">TUS PRÓXIMOS FAVORITOS</p>
            <h1 className="section-title mb-10">Mi carrito.</h1>
            {showFreeShippingBar && (
                <div className="mb-8">
                    <p className="mb-2 flex items-center justify-between gap-2 text-xs font-medium leading-none">
                        <span className={freeShippingReached ? 'text-foreground' : 'text-muted-foreground'}>
                            {freeShippingReached
                                ? '¡Ya tienes envío gratis!'
                                : `Te faltan ${formatCurrency(missingForFreeShipping, cart.currencyInfo ?? undefined)} para envío gratis`}
                        </span>
                    </p>
                    <div className="w-full h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className={cn('h-full transition-all duration-300 ease-out', freeShippingReached ? 'bg-[#25D366]' : 'bg-primary')}
                            style={{ width: `${freeShippingProgress}%` }}
                        />
                    </div>
                </div>
            )}
            {cart.isLoading ? (
                <div role="status" aria-label="Cargando carrito" className="grid gap-5">
                    <div className="h-28 animate-pulse bg-muted" />
                    <div className="h-28 animate-pulse bg-muted" />
                </div>
            ) : !cart.lines.length ? (
                <div className="flex flex-col items-center border-y border-border py-16 text-center">
                    <ShoppingBag size={44} strokeWidth={1} className="mb-6 text-primary" />
                    <h2 className="text-2xl font-semibold tracking-tight">Tu siguiente impulso empieza aquí.</h2>
                    <p className="mb-7 mt-3 text-sm text-muted-foreground">Tu carrito está vacío. Vamos a encontrar algo para ti.</p>
                    <Link to="/tienda" className="primary-button">Explorar la tienda<ArrowUpRight size={17} /></Link>
                </div>
            ) : (
                <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
                    <div className="border-t border-border">
                        {cart.lines.map(line => (
                            <article key={cartLineKey(line)} className="flex gap-4 border-b border-border py-6 sm:gap-6">
                                {line.image
                                    ? <img src={line.image} alt={line.title} className="h-24 w-24 rounded-sm bg-muted object-cover sm:h-28 sm:w-28" />
                                    : <div className="flex h-24 w-24 shrink-0 items-center justify-center bg-muted"><ShoppingBag size={28} /></div>}
                                <div className="flex-1">
                                    <h2 className="text-sm font-medium">{line.title}</h2>
                                    {line.variantTitle && <p className="mt-1 text-xs text-muted-foreground">{line.variantTitle}</p>}
                                    {line.comboItems?.length ? <ul className="mt-1 grid gap-0.5 text-[11px] text-muted-foreground">{line.comboItems.map(item => <li key={`${item.productId}-${item.variantId}`}>· {item.quantity} × {item.title}</li>)}</ul> : null}
                                    <p className="mt-2 text-xs text-primary">{formatCurrency(line.priceInCents, line.currencyInfo)}</p>
                                    <div className="mt-4 flex items-center justify-between gap-4">
                                        {line.donationAmountInCents ? <span className="text-xs">Aportación única</span> : (
                                            <div className="flex items-center rounded-sm border border-border">
                                                <button aria-label={`Reducir cantidad de ${line.title}`} className="flex h-10 w-10 items-center justify-center" onClick={() => cart.setQuantity(cartLineKey(line), line.quantity - 1)}><Minus size={13} /></button>
                                                <span className="w-8 text-center text-xs">{line.quantity}</span>
                                                <button aria-label={`Aumentar cantidad de ${line.title}`} className="flex h-10 w-10 items-center justify-center disabled:opacity-40" disabled={cart.getRemainingStock(line) !== null && line.quantity >= (cart.getRemainingStock(line) ?? 0)} onClick={() => cart.setQuantity(cartLineKey(line), line.quantity + 1)}><Plus size={13} /></button>
                                            </div>
                                        )}
                                        <button aria-label={`Eliminar ${line.title}`} className="flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-primary" onClick={() => cart.removeLine(cartLineKey(line),)}><Trash2 size={16} /></button>
                                    </div>
                                </div>
                                <p className="text-xs font-medium sm:text-sm">{formatCurrency(line.priceInCents * line.quantity, line.currencyInfo)}</p>
                                {stockShortages.includes(line) && <p className="mt-2 text-xs text-destructive">Solo quedan {cart.getRemainingStock(line)} unidades disponibles.</p>}
                            </article>
                        ))}
                    </div>
                    <aside className="h-fit rounded-sm bg-muted/60 p-6 md:p-8">
                        <h2 className="mb-7 text-xl font-semibold tracking-tight">Resumen de tu compra</h2>
                        <div className="flex justify-between text-sm"><span>Subtotal ({cart.itemCount} artículos)</span><span>{formatCurrency(cart.totalInCents, cart.currencyInfo ?? undefined)}</span></div>
                        <div className="mt-4 flex justify-between text-sm"><span>Envío</span><span>{shippingLabel}</span></div>
                        <div className="mb-6 mt-6 flex justify-between border-t border-border pt-5 text-lg font-semibold"><span>Total</span><span>{totals.totalInCents === null ? 'Por confirmar' : formatCurrency(totals.totalInCents, cart.currencyInfo ?? undefined)}</span></div>
                        <div className="mb-5"><PaymentNotice settings={settings} /></div>
                        <button className="flex min-h-14 w-full items-center justify-center gap-3 rounded-sm bg-[#25D366] px-4 text-base font-bold text-white hover:bg-[#20BD5A] disabled:cursor-not-allowed disabled:opacity-50" disabled={order.isBusy || stockShortages.length > 0} onClick={() => void order.placeOrder(orderLines, 'carrito')}>
                            <WhatsAppIcon className="h-6 w-6" />{order.isBusy ? 'Registrando pedido…' : 'Realizar pedido'}
                        </button>
                        {order.error && <p role="alert" className="mt-4 text-xs leading-6 text-destructive">{order.error}</p>}
                        {stockShortages.length > 0 && <p role="alert" className="mt-4 text-xs leading-6 text-destructive">Ajusta las cantidades a las existencias disponibles antes de continuar.</p>}
                        <p className="mt-5 text-center text-[10px] leading-5 text-muted-foreground">Tu pedido quedará pendiente de confirmación por la tienda.</p>
                    </aside>
                </div>
            )}
        </section>
    );
}
