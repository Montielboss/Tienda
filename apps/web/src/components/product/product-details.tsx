import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Minus, Plus, Package, Play } from 'lucide-react';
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
export function ProductDetails({ product }: { product: Product }) {
    product = useLiveProduct(product);
    const picker = useProductOptions(product);
    const cart = useCart();
    const { settings } = useStoreSettings();
    const { offers } = useStorePromotions();
    const order = useWhatsAppOrder();
    const [quantity, setQuantity] = useState(1);
    const [imageIndex, setImageIndex] = useState(0);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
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

    const current = images[imageIndex];
    const isVideo = current?.type === 'video';
    const mainMedia = current?.url || product.image || undefined;

    return <section className="site-width pb-20 pt-10"><Link to="/tienda" className="mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground"><ArrowLeft size={14} /> Volver a la tienda</Link><div className="grid gap-10 md:grid-cols-2 lg:gap-20"><div className="flex flex-col gap-4"><div className="bracket-frame aspect-square overflow-hidden rounded-lg bg-muted relative">{isVideo && mainMedia ? <video src={mainMedia} alt={product.title} className="h-full w-full object-cover" controls muted playsInline /> : mainMedia ? <img src={mainMedia} alt={product.title} className={`h-full w-full object-cover mix-blend-multiply ${trackedProductStock === 0 && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /> : <div className="flex h-full items-center justify-center text-muted-foreground"><Package size={64} /></div>}</div>{trackedProductStock === 0 && settings.catalog.showOutOfStock && <span className="mt-3 inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">Agotado</span>}{images.length > 1 && <div className="flex flex-col md:flex-row gap-3 overflow-hidden">{images.map((image, i) => {
                        const active = imageIndex === i;
                        const itemIsVideo = image.type === 'video';
                        return (
                            <button key={image.url} onClick={() => { setImageIndex(i); setMediaType(itemIsVideo ? 'video' : 'image'); }} aria-label={`Ver medio ${i + 1}`} aria-pressed={active} className={`shrink-0 overflow-hidden rounded-sm border ${active ? 'border-primary' : 'border-transparent'} ${active ? 'flex-col md:flex-row md:h-auto md:w-20' : 'h-20 md:h-12 md:w-12'}`}>
                                                            {itemIsVideo ? <video src={image.url} className="h-full w-full object-cover" muted /> : <img src={image.url} alt="" className="h-full w-full object-cover" />}
                                                            {itemIsVideo && <div className="absolute inset-0 flex items-center justify-center bg-black/20"><Play size={14} className="text-white" /></div>}
                                                        </button>
                        );
                    })}
</div>}</div><div className="py-3"><p className="eyebrow mb-5 text-muted-foreground">{productCategory(product)} · {settings.store.name.toLocaleUpperCase()}</p><h1 className="section-title mb-5">{product.title}</h1>{!(isDonation && useCustom) && <div className="mb-6 flex flex-wrap items-center gap-2">{offer && <span className="text-sm text-muted-foreground line-through">{formatCurrency(basePrice, chosenVariant?.currency_info)}</span>}<p className={`text-2xl font-medium ${offer ? 'text-rose-600' : 'text-primary'}`}>{formatCurrency(currentPrice, chosenVariant?.currency_info)} <span className="text-xs text-muted-foreground">MXN</span></p>{offer && <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-bold text-rose-700">-{offer.discountPercent}%</span>}</div>}{trackedProductStock !== null && trackedProductStock > 0 && trackedProductStock <= 5 && <p className="mb-5 text-sm font-semibold text-amber-700">¡Quedan solo {trackedProductStock}!</p>}<div className="prose-store text-sm" dangerouslySetInnerHTML={{ __html: product.description }} />
        {product.options.map(option => <fieldset key={option.id} className="mt-6"><legend className="mb-3 text-xs font-semibold">{option.title}</legend><div className="flex flex-wrap gap-2">{[...new Set(option.values.map(v => v.value))].map(value => <button key={value} aria-pressed={picker.selection[option.id] === value} disabled={!picker.isValueAvailable(option.id, value)} onClick={() => { picker.select(option.id, value); setQuantity(1); }} className={`outline-button ${picker.selection[option.id] === value ? '!border-primary bg-secondary' : ''}`}>{value}</button>)}</div></fieldset>)}
        {isDonation && <div className="mt-6"><p className="mb-3 text-xs font-semibold">Elige el importe</p><div className="flex flex-wrap gap-2">{presets.map(v => <button key={v.id} className={`outline-button ${!useCustom && presetId === v.id ? '!border-primary' : ''}`} aria-pressed={!useCustom && presetId === v.id} onClick={() => { setUseCustom(false); setPresetId(v.id); }}>{v.price_formatted}</button>)}</div>{custom?.donation && <label className="mt-5 block text-xs font-medium">O introduce tu propio importe<input type="number" inputMode="decimal" value={customAmount} min={donationMinimum / factor} max={custom.donation.max_amount == null ? undefined : custom.donation.max_amount / factor} step={1 / factor} onFocus={() => setUseCustom(true)} onChange={e => { setCustomAmount(e.target.value); setUseCustom(true); }} className="mt-2 block h-12 w-full rounded-sm border bg-background px-3" /><span className="mt-2 block font-normal text-muted-foreground">Mínimo {formatCurrency(donationMinimum, custom.currency_info)}{custom.donation.max_amount != null ? ` · Máximo ${formatCurrency(custom.donation.max_amount, custom.currency_info)}` : ''}</span></label>}</div>}
        <div className="mt-8 flex gap-3">
            {!isDonation && <div className="flex h-12 shrink-0 items-center rounded-sm border border-border"><button className="flex h-11 w-10 items-center justify-center" aria-label="Reducir cantidad" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}><Minus size={14} /></button><span className="w-7 text-center text-sm">{quantity}</span><button className="flex h-11 w-10 items-center justify-center" aria-label="Aumentar cantidad" disabled={available !== null && quantity >= available} onClick={() => setQuantity(q => q + 1)}><Plus size={14} /></button></div>}
            <div className="grid min-w-0 flex-1 grid-cols-4 gap-2">
                <button onClick={add} disabled={cart.isLoading || busy || !product.purchasable || !chosenVariant || (!isDonation && !picker.canAddToCart) || (!isDonation && available === 0)} className="primary-button col-span-3 min-w-0 justify-center px-2 text-xs sm:text-sm">
                    {busy ? 'Agregando…' : !product.purchasable ? 'No disponible' : !chosenVariant ? 'Elige tus opciones' : !isDonation && available === 0 ? 'Sin más existencias' : 'Agregar al carrito'}
                    <Plus size={17} />
                </button>
                <button type="button" onClick={() => void buyNow()} disabled={order.isBusy || !product.purchasable || !chosenVariant || (!isDonation && available === 0)} className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-sm bg-[#25D366] px-1 text-[9px] font-semibold leading-3 text-white hover:bg-[#20BD5A] disabled:opacity-50 sm:flex-row sm:gap-1 sm:text-xs">
                    <WhatsAppIcon className="h-4 w-4 shrink-0" /><span>Comprar</span>
                </button>
            </div>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        {order.error && <p role="alert" className="mt-3 text-sm text-destructive">{order.error}</p>}
        {!error && (!product.purchasable || (!isDonation && available === 0)) && <p role="status" className="mt-4 text-sm text-muted-foreground">{existingQuantity > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Este producto no tiene existencias disponibles por el momento.'}</p>}
        <div className="mt-7"><PaymentNotice settings={settings} /></div>{[...product.additional_info].sort((a, b) => a.order - b.order).map(info => <details key={info.id} className="border-b border-border py-5"><summary className="cursor-pointer text-sm font-medium">{info.title}</summary><div className="prose-store mt-3 text-sm" dangerouslySetInnerHTML={{ __html: info.description }} /></details>)}</div></div></section>;
}
