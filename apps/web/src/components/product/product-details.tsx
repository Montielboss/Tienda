import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Minus, Plus, Package, Play, Truck, ShieldCheck, RotateCcw, Search, Share2 } from 'lucide-react';
import { type Product, EcommerceTrackingEvent, trackEcommerceEvent, formatCurrency } from '@/api/ecommerce-api';
import { cartLineFromVariant, cartLineKey, useCart } from '@/hooks/use-ecommerce-cart';
import { useProductOptions } from '@/hooks/use-product-options';
import { productCategory } from '@/lib/product-category';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { PaymentNotice } from '@/components/payment-notice';
import { WhatsAppIcon } from '@/components/whatsapp-icon';
import { useWhatsAppOrder } from '@/hooks/use-whatsapp-order';
import { useStorePromotions } from '@/hooks/use-store-promotions';
import { activeCategoryOffer, discountedPrice } from '@/lib/store-promotions';
import { useLiveProduct } from '@/hooks/use-live-products';

function Benefit({ icon, label }: { icon: ReactNode; label: string }) {
    return <div className="flex items-center gap-2 text-xs text-gray-600">{icon}<span>{label}</span></div>;
}

export function ProductDetails({ product }: { product: Product }) {
    product = useLiveProduct(product);
    const picker = useProductOptions(product);
    const cart = useCart();
    const { settings } = useStoreSettings();
    const { offers } = useStorePromotions();
    const order = useWhatsAppOrder();
    const [quantity, setQuantity] = useState(1);
    const [imageIndex, setImageIndex] = useState(0);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const touchStartX = useRef<number | null>(null);

    const images = [...product.images].sort((a, b) => a.order - b.order);
    const variant = picker.variant;
    const custom = product.variants.find(v => v.donation?.allow_custom_amount);
    const presets = product.variants.filter(v => !v.donation);
    const [presetId, setPresetId] = useState(presets[0]?.id || '');
    const [customAmount, setCustomAmount] = useState('');
    const [useCustom, setUseCustom] = useState(!presets.length);
    const isDonation = product.type.value === 'donation';
    const chosenVariant = isDonation ? (useCustom ? custom : presets.find(v => v.id === presetId)) : variant;
    const factor = 10 ** (custom?.currency_info?.decimal_digits ?? 2);
    const donationMinimum = custom?.donation?.min_amount ?? 0;
    const offer = activeCategoryOffer(offers, productCategory(product));
    const basePrice = chosenVariant?.sale_price_in_cents ?? chosenVariant?.price_in_cents ?? product.price_in_cents;
    const currentPrice = offer && !isDonation ? discountedPrice(basePrice, offer.discountPercent) : basePrice;
    const existingQuantity = cart.lines.find(l => l.variantId === variant?.id)?.quantity ?? 0;
    const trackedProductStock = cart.getAvailableStock({
        productId: product.id,
        stockAvailable: product.stockAvailable,
        ...(variant ? {
            variantId: variant.id,
            manageInventory: variant.manage_inventory,
            variantStockAvailable: variant.inventory_quantity,
        } : {}),
    });
    const available = cart.getRemainingStock({
        productId: product.id,
        stockAvailable: product.stockAvailable,
        ...(variant ? {
            variantId: variant.id,
            manageInventory: variant.manage_inventory,
            variantStockAvailable: variant.inventory_quantity,
        } : {}),
    });

    const current = images[imageIndex];
    const isCurrentVideo = current?.type === 'video';
    const mainMedia = current?.url || product.image || undefined;

    const goNext = () => { if (images.length > 1) setImageIndex(i => (i + 1) % images.length); };
    const goPrev = () => { if (images.length > 1) setImageIndex(i => (i - 1 + images.length) % images.length); };

    const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0]?.clientX ?? null; };
    const onTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current == null) return;
        const dx = e.changedTouches[0]?.clientX - touchStartX.current;
        touchStartX.current = null;
        if (dx == null) return;
        if (dx > 40) goPrev();
        else if (dx < -40) goNext();
    };

    const share = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) { await navigator.share({ title: product.title, url }); return; }
            await navigator.clipboard.writeText(url);
        } catch { /* share may fail silently */ }
    };

    useEffect(() => {
        if (!variant) return;
        try { trackEcommerceEvent({ event: EcommerceTrackingEvent.ViewItem, items: [{ product, variant, quantity: 1 }] }); }
        catch { /* Optional analytics must not interrupt shopping. */ }
    }, [product, variant]);

    const add = async () => {
        if (!chosenVariant || busy || cart.isLoading || !product.purchasable) return;
        setError('');
        let amount: number | undefined;
        if (isDonation && useCustom && custom?.donation) {
            amount = Math.round(Number(customAmount) * factor);
            if (!Number.isFinite(amount) || !customAmount || amount < donationMinimum || (custom.donation.max_amount != null && amount > custom.donation.max_amount)) { setError('Introduce un importe dentro del rango indicado.'); return; }
        }
        if (!isDonation && available !== null && quantity > available) { setError('La cantidad supera las existencias disponibles, incluyendo tu carrito.'); return; }
        setBusy(true);

        try {
            if (chosenVariant.manage_inventory === true) {
                const currentStock = chosenVariant.inventory_quantity ?? 0;
                const inCart = cart.lines.find(line => line.variantId === chosenVariant.id)?.quantity ?? 0;
                if (inCart + (isDonation ? 1 : quantity) > currentStock) { setError('No hay suficientes existencias para esa cantidad. Revisa lo que ya tienes en tu carrito.'); return; }
            }
            const addedLine = cart.addLine({
                ...cartLineFromVariant({ product, variant: chosenVariant, quantity: isDonation ? 1 : quantity, donationAmountInCents: amount }),
                ...(!isDonation && offer ? { priceInCents: discountedPrice(chosenVariant.sale_price_in_cents ?? chosenVariant.price_in_cents, offer.discountPercent) } : {}),
            });
            if (!addedLine) {
                setError('No hay suficientes existencias disponibles.');
                return;
            }
            cart.showAddedToCart(cartLineKey(addedLine));
        } catch { setError('No pudimos comprobar las existencias. Inténtalo de nuevo.'); }
        finally { setBusy(false); }
    };
    const buyNow = async () => {
        if (!chosenVariant || !product.purchasable || order.isBusy) return;
        if (!isDonation && available !== null && available < 1) {
            setError('No hay existencias disponibles para este producto.');
            return;
        }
        let priceInCents = offer && !isDonation
            ? discountedPrice(chosenVariant.sale_price_in_cents ?? chosenVariant.price_in_cents, offer.discountPercent)
            : chosenVariant.sale_price_in_cents ?? chosenVariant.price_in_cents;
        if (isDonation && useCustom && custom?.donation) {
            priceInCents = Math.round(Number(customAmount) * factor);
            if (!Number.isFinite(priceInCents) || !customAmount || priceInCents < donationMinimum || (custom.donation.max_amount != null && priceInCents > custom.donation.max_amount)) {
                setError('Introduce un importe dentro del rango indicado.');
                return;
            }
        }
        await order.placeOrder([{
            productId: product.id,
            name: product.title,
            ...(chosenVariant.title ? { variantTitle: chosenVariant.title } : {}),
            quantity: 1,
            priceInCents,
        }], 'compra directa');
    };

    const currency = chosenVariant?.currency_info;
    const hasDiscount = !!offer && basePrice > currentPrice && !isDonation;
    const stockText = trackedProductStock === null ? 'Stock disponible' : `${trackedProductStock} disponibles`;
    const lowStock = trackedProductStock !== null && trackedProductStock > 0 && trackedProductStock <= 5;
    const shippingText = settings.orders.shippingCost !== null ? `Envío: $${settings.orders.shippingCost.toFixed(2)} MXN` : 'Consulta las opciones de envío por WhatsApp.';

    return <section className="pb-20 pt-6">
        <div className="site-width">
            <Link to="/tienda" className="mb-4 inline-flex items-center gap-2 text-xs text-muted-foreground lg:hidden"><ArrowLeft size={14} /> Volver a la tienda</Link>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[56px_minmax(0,1fr)_minmax(0,1fr)_320px] lg:gap-6">
                <div className="hidden lg:flex lg:flex-col lg:gap-2">
                    {images.map((image, i) => (
                        <button key={image.url} type="button" onMouseEnter={() => setImageIndex(i)} onClick={() => setImageIndex(i)} aria-label={`Ver medio ${i + 1}`} aria-pressed={imageIndex === i} className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 bg-gray-100 ${imageIndex === i ? 'border-blue-600' : 'border-gray-200'}`}>
                            {image.type === 'video' ? <video src={image.url} className="h-full w-full object-cover" muted /> : <img src={image.url} alt="" className="h-full w-full object-cover" />}
                            {image.type === 'video' && <span className="absolute inset-0 flex items-center justify-center bg-black/20"><Play size={12} className="text-white" /></span>}
                        </button>
                    ))}
                </div>

                <div className="lg:col-start-2">
                    <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-white" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                        <div className="flex w-full items-center justify-center">
                            {isCurrentVideo && mainMedia ? <video src={mainMedia} controls muted playsInline className="h-auto w-full max-h-[560px] object-contain" /> : mainMedia ? <img src={mainMedia} alt={product.title} className={`h-auto w-full max-h-[560px] object-contain ${trackedProductStock === 0 && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /> : <div className="flex w-full items-center justify-center py-20 text-muted-foreground"><Package size={64} /></div>}
                        </div>
                        {images.length > 1 && <div className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">{imageIndex + 1} / {images.length}</div>}
                        <div className="absolute left-2 top-2 lg:hidden">
                            <Link to="/tienda" aria-label="Volver" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow backdrop-blur"><ArrowLeft size={18} /></Link>
                        </div>
                        <div className="absolute right-2 top-2 flex gap-2 lg:hidden">
                            <Link to="/tienda" aria-label="Buscar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow backdrop-blur"><Search size={18} /></Link>
                            <button type="button" onClick={share} aria-label="Compartir" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow backdrop-blur"><Share2 size={18} /></button>
                        </div>
                    </div>
                </div>

                <div className="lg:col-start-3">
                    <p className="eyebrow mb-2 text-muted-foreground">{productCategory(product)} · {settings.store.name.toLocaleUpperCase()}</p>
                    <h1 className="section-title mb-3">{product.title}</h1>

                    {!isDonation && (
                        <div className="mb-3 flex flex-wrap items-baseline gap-2">
                            {hasDiscount && <span className="text-sm text-gray-500 line-through">{formatCurrency(basePrice, currency)}</span>}
                            <span className="text-3xl font-bold text-gray-900">{formatCurrency(currentPrice, currency)}</span>
                            {hasDiscount && <span className="rounded bg-green-100 px-2 py-0.5 text-sm font-semibold text-green-700">-{offer.discountPercent}% OFF</span>}
                        </div>
                    )}

                    {trackedProductStock === 0 && settings.catalog.showOutOfStock && <span className="mb-3 inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">Agotado</span>}

                    <div className="prose-store mb-4 text-sm" dangerouslySetInnerHTML={{ __html: product.description }} />

                    {product.options.map(option => (
                        <fieldset key={option.id} className="mb-4">
                            <legend className="mb-2 text-xs font-semibold">{option.title}</legend>
                            <div className="flex flex-wrap gap-2">
                                {[...new Set(option.values.map(v => v.value))].map(value => (
                                    <button key={value} type="button" aria-pressed={picker.selection[option.id] === value} disabled={!picker.isValueAvailable(option.id, value)} onClick={() => { picker.select(option.id, value); setQuantity(1); }} className={`rounded-md border px-3 py-2 text-sm font-medium ${picker.selection[option.id] === value ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`}>{value}</button>
                                ))}
                            </div>
                        </fieldset>
                    ))}

                    {isDonation && (
                        <div className="mb-4">
                            <p className="mb-2 text-xs font-semibold">Elige el importe</p>
                            <div className="flex flex-wrap gap-2">
                                {presets.map(v => <button key={v.id} type="button" className={`rounded-md border px-3 py-2 text-sm font-medium ${!useCustom && presetId === v.id ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`} aria-pressed={!useCustom && presetId === v.id} onClick={() => { setUseCustom(false); setPresetId(v.id); }}>{v.price_formatted}</button>)}
                            </div>
                            {custom?.donation && <label className="mt-3 block text-xs font-medium">O introduce tu propio importe<input type="number" inputMode="decimal" value={customAmount} min={donationMinimum / factor} max={custom.donation.max_amount == null ? undefined : custom.donation.max_amount / factor} step={1 / factor} onFocus={() => setUseCustom(true)} onChange={e => { setCustomAmount(e.target.value); setUseCustom(true); }} className="mt-2 block h-12 w-full rounded-sm border border-gray-200 bg-white px-3" /><span className="mt-2 block font-normal text-muted-foreground">Mínimo {formatCurrency(donationMinimum, custom.currency_info)}{custom.donation.max_amount != null ? ` · Máximo ${formatCurrency(custom.donation.max_amount, custom.currency_info)}` : ''}</span></label>}
                        </div>
                    )}

                    <div className="mt-4"><PaymentNotice settings={settings} /></div>
                </div>

                <div className="lg:col-start-4">
                    <div className="rounded-lg border border-gray-200 bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                            <span className={`text-sm font-medium ${trackedProductStock === 0 && settings.catalog.showOutOfStock ? 'text-rose-700' : 'text-gray-700'}`}>{trackedProductStock === 0 && settings.catalog.showOutOfStock ? 'Agotado' : stockText}</span>
                            {lowStock && <span className="text-xs font-semibold text-amber-700">Quedan solo {trackedProductStock}</span>}
                        </div>

                        {!isDonation && <div className="mt-3 flex w-full items-center justify-center lg:w-auto"><div className="flex h-12 w-full items-center justify-center rounded-lg border border-gray-200 lg:w-auto"><button type="button" className="flex h-11 w-10 items-center justify-center" aria-label="Reducir cantidad" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}><Minus size={14} /></button><span className="w-8 text-center text-sm font-semibold">{quantity}</span><button type="button" className="flex h-11 w-10 items-center justify-center" aria-label="Aumentar cantidad" disabled={available !== null && quantity >= available} onClick={() => setQuantity(q => q + 1)}><Plus size={14} /></button></div></div>}

                        <p className="mt-3 text-xs text-muted-foreground lg:hidden">{shippingText}</p>

                        <div className="mt-4 grid gap-2">
                            <button type="button" onClick={() => void buyNow()} disabled={order.isBusy || !product.purchasable || !chosenVariant || (!isDonation && available === 0)} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] text-sm font-semibold text-white hover:bg-[#20BD5A] disabled:opacity-50"><WhatsAppIcon className="h-5 w-5" /> Comprar ahora</button>
                            <button type="button" onClick={add} disabled={cart.isLoading || busy || !product.purchasable || !chosenVariant || (!isDonation && !picker.canAddToCart) || (!isDonation && available === 0)} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"><Plus size={16} /> Agregar al carrito</button>
                        </div>

                        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
                        {order.error && <p role="alert" className="mt-2 text-sm text-destructive">{order.error}</p>}
                        {!error && (!product.purchasable || (!isDonation && available === 0)) && <p role="status" className="mt-2 text-sm text-muted-foreground">{existingQuantity > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Este producto no tiene existencias disponibles por el momento.'}</p>}

                        <div className="mt-4 border-t border-gray-100 pt-3">
                            <div className="hidden flex-col gap-2 lg:flex">
                                <Benefit icon={<Truck size={16} />} label="Envío" />
                                <Benefit icon={<RotateCcw size={16} />} label="Devolución" />
                                <Benefit icon={<ShieldCheck size={16} />} label="Compra protegida" />
                            </div>
                            <div className="flex flex-col gap-2 lg:hidden">
                                <Benefit icon={<RotateCcw size={16} />} label="Devolución" />
                                <Benefit icon={<ShieldCheck size={16} />} label="Compra protegida" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="site-width mt-8">
                {[...product.additional_info].sort((a, b) => a.order - b.order).map(info => <details key={info.id} className="border-b border-border py-5"><summary className="cursor-pointer text-sm font-medium">{info.title}</summary><div className="prose-store mt-3 text-sm" dangerouslySetInnerHTML={{ __html: info.description }} /></details>)}
            </div>
        </div>
    </section>;
}
