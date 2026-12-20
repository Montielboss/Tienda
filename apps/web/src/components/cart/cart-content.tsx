import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowUpRight, Minus, Plus, Trash2, ShoppingBag, ShieldCheck } from 'lucide-react';
import { cartLineKey, useCart } from '@/hooks/use-ecommerce-cart';
import { useEcommerceCheckout } from '@/hooks/use-ecommerce-checkout';
import { EcommerceTrackingEvent, formatCurrency, trackEcommerceEvent } from '@/api/ecommerce-api';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { publicPaymentNotice } from '@/data/shopping-questions';

export function CartContent() {
    const cart = useCart();
    const checkout = useEcommerceCheckout();
    const { settings } = useStoreSettings();
    const shippingDetails = [
        settings.orders.shippingCost !== null ? `Costo de envío informado: $${settings.orders.shippingCost.toFixed(2)} MXN.` : '',
        settings.orders.freeShippingFrom !== null ? `Envío gratis desde $${settings.orders.freeShippingFrom.toFixed(2)} MXN.` : '',
    ].filter(Boolean);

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
                                    <p className="mt-2 text-xs text-primary">{formatCurrency(line.priceInCents, line.currencyInfo)}</p>
                                    <div className="mt-4 flex items-center justify-between gap-4">
                                        {line.donationAmountInCents ? <span className="text-xs">Aportación única</span> : (
                                            <div className="flex items-center rounded-sm border border-border">
                                                <button aria-label={`Reducir cantidad de ${line.title}`} className="flex h-10 w-10 items-center justify-center" onClick={() => cart.setQuantity(cartLineKey(line), line.quantity - 1)}><Minus size={13} /></button>
                                                <span className="w-8 text-center text-xs">{line.quantity}</span>
                                                <button aria-label={`Aumentar cantidad de ${line.title}`} className="flex h-10 w-10 items-center justify-center" onClick={() => cart.setQuantity(cartLineKey(line), line.quantity + 1)}><Plus size={13} /></button>
                                            </div>
                                        )}
                                        <button aria-label={`Eliminar ${line.title}`} className="flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-primary" onClick={() => cart.removeLine(cartLineKey(line),)}><Trash2 size={16} /></button>
                                    </div>
                                </div>
                                <p className="text-xs font-medium sm:text-sm">{formatCurrency(line.priceInCents * line.quantity, line.currencyInfo)}</p>
                            </article>
                        ))}
                    </div>
                    <aside className="h-fit rounded-sm bg-muted/60 p-6 md:p-8">
                        <h2 className="mb-7 text-xl font-semibold tracking-tight">Resumen de tu compra</h2>
                        <div className="flex justify-between text-sm"><span>Subtotal ({cart.itemCount} artículos)</span><span>{formatCurrency(cart.totalInCents, cart.currencyInfo)}</span></div>
                        <p className="mt-3 text-xs leading-6 text-muted-foreground">
                            {shippingDetails.length ? shippingDetails.join(' ') : 'El costo de envío todavía no está definido.'}
                        </p>
                        {shippingDetails.length > 0 && <p className="mt-2 text-xs leading-5 text-muted-foreground">Estos importes son informativos; el envío aún no se agrega automáticamente al total.</p>}
                        <div className="mb-6 mt-6 flex justify-between border-t border-border pt-5 text-lg font-semibold"><span>Subtotal</span><span>{formatCurrency(cart.totalInCents, cart.currencyInfo)}</span></div>
                        <p className="mb-5 whitespace-pre-line rounded-sm border border-border bg-background p-3 text-xs leading-6 text-muted-foreground">
                            {publicPaymentNotice(settings)}
                            {settings.payments.transfer && settings.payments.transferDetails ? `\n${settings.payments.transferDetails}` : ''}
                        </p>
                        <button className="primary-button w-full" disabled={checkout.isBusy} onClick={() => checkout.start({ locale: 'es' })}>{checkout.isBusy ? 'Preparando pago…' : 'Continuar al pago'}<ArrowUpRight size={17} /></button>
                        {checkout.error != null && <p role="alert" className="mt-4 text-xs leading-6 text-destructive">No pudimos iniciar el pago. Los pagos pueden no estar habilitados todavía. Tu carrito sigue guardado; inténtalo más tarde.</p>}
                        {checkout.shortages.length > 0 && (
                            <div className="mt-4 text-xs leading-6">
                                <p role="alert">Cambió la disponibilidad:</p>
                                {checkout.shortages.map(({ line, available }) => <p key={cartLineKey(line)}>{line.title}: {available} disponibles.</p>)}
                                <button className="outline-button mt-3" onClick={checkout.applyAvailableStock}>Ajustar a las existencias</button>
                            </div>
                        )}
                        <p className="mt-5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground"><ShieldCheck size={14} /> El pago se realiza en el checkout de la tienda.</p>
                    </aside>
                </div>
            )}
        </section>
    );
}
