import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowUpRight, Check, Minus, Plus, Package } from 'lucide-react';
import { type Product, EcommerceTrackingEvent, trackEcommerceEvent, formatCurrency, getProductQuantities } from '@/api/ecommerce-api';
import { cartLineFromVariant, useCart } from '@/hooks/use-ecommerce-cart';
import { useProductOptions } from '@/hooks/use-product-options';
import { productCategory } from '@/lib/product-category';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { publicPaymentNotice } from '@/data/shopping-questions';
export function ProductDetails({ product }: { product: Product }) {
    const picker = useProductOptions(product);
    const cart = useCart();
    const { settings } = useStoreSettings();
    const [quantity, setQuantity] = useState(1);
    const [imageIndex, setImageIndex] = useState(0);
    const [added, setAdded] = useState(false);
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
    const existingQuantity = cart.lines.find(l => l.variantId === variant?.id)?.quantity ?? 0;
    const available = picker.maxQuantity === null ? null : Math.max(0, picker.maxQuantity - existingQuantity);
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
            if (!Number.isFinite(amount) || !customAmount || amount < custom.donation.min_amount || (custom.donation.max_amount != null && amount > custom.donation.max_amount)) { setError('Introduce un importe dentro del rango indicado.'); return; }
        }
        if (!isDonation && available !== null && quantity > available) { setError('La cantidad supera las existencias disponibles, incluyendo tu carrito.'); return; }
        setBusy(true);
        setAdded(false);
        try {
            if (chosenVariant.manage_inventory === true) {
                const stock = await getProductQuantities({ fields: 'inventory_quantity', product_ids: [product.id] });
                const currentStock = stock.variants.find(item => item.id === chosenVariant.id)?.inventory_quantity ?? chosenVariant.inventory_quantity ?? 0;
                const inCart = cart.lines.find(line => line.variantId === chosenVariant.id)?.quantity ?? 0;
                if (inCart + (isDonation ? 1 : quantity) > currentStock) { setError('No hay suficientes existencias para esa cantidad. Revisa lo que ya tienes en tu carrito.'); return; }
            }
            cart.addLine(cartLineFromVariant({ product, variant: chosenVariant, quantity: isDonation ? 1 : quantity, donationAmountInCents: amount }));
            setAdded(true);
        } catch { setError('No pudimos comprobar las existencias. Inténtalo de nuevo.'); }
        finally { setBusy(false); }
    };
    return <section className="site-width pb-20 pt-10"><Link to="/tienda" className="mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground"><ArrowLeft size={14} /> Volver a la tienda</Link><div className="grid gap-10 md:grid-cols-2 lg:gap-20"><div><div className="bracket-frame aspect-square overflow-hidden rounded-lg bg-muted">{images[imageIndex]?.url || product.image ? <img src={images[imageIndex]?.url || product.image} alt={product.title} className="h-full w-full object-cover mix-blend-multiply" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><Package size={64} /></div>}</div>{images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto">{images.map((image, i) => <button key={image.url} onClick={() => setImageIndex(i)} aria-label={`Ver imagen ${i + 1}`} aria-pressed={imageIndex === i} className={`h-20 w-20 shrink-0 overflow-hidden rounded-sm border ${imageIndex === i ? 'border-primary' : 'border-transparent'}`}><img src={image.url} alt="" className="h-full w-full object-cover" /></button>)}</div>}</div><div className="py-3"><p className="eyebrow mb-5 text-muted-foreground">{productCategory(product)} · {settings.store.name.toLocaleUpperCase()}</p><h1 className="section-title mb-5">{product.title}</h1>{!(isDonation && useCustom) && <p className="mb-6 text-2xl font-medium text-primary">{chosenVariant?.sale_price_formatted || chosenVariant?.price_formatted || product.price_formatted} <span className="text-xs text-muted-foreground">MXN</span></p>}<div className="prose-store text-sm" dangerouslySetInnerHTML={{ __html: product.description }} />
        {product.options.map(option => <fieldset key={option.id} className="mt-6"><legend className="mb-3 text-xs font-semibold">{option.title}</legend><div className="flex flex-wrap gap-2">{[...new Set(option.values.map(v => v.value))].map(value => <button key={value} aria-pressed={picker.selection[option.id] === value} disabled={!picker.isValueAvailable(option.id, value)} onClick={() => { picker.select(option.id, value); setAdded(false); setQuantity(1); }} className={`outline-button ${picker.selection[option.id] === value ? '!border-primary bg-secondary' : ''}`}>{value}</button>)}</div></fieldset>)}
        {isDonation && <div className="mt-6"><p className="mb-3 text-xs font-semibold">Elige el importe</p><div className="flex flex-wrap gap-2">{presets.map(v => <button key={v.id} className={`outline-button ${!useCustom && presetId === v.id ? '!border-primary' : ''}`} aria-pressed={!useCustom && presetId === v.id} onClick={() => { setUseCustom(false); setPresetId(v.id); setAdded(false); }}>{v.price_formatted}</button>)}</div>{custom?.donation && <label className="mt-5 block text-xs font-medium">O introduce tu propio importe<input type="number" inputMode="decimal" value={customAmount} min={custom.donation.min_amount / factor} max={custom.donation.max_amount == null ? undefined : custom.donation.max_amount / factor} step={1 / factor} onFocus={() => setUseCustom(true)} onChange={e => { setCustomAmount(e.target.value); setUseCustom(true); setAdded(false); }} className="mt-2 block h-12 w-full rounded-sm border bg-background px-3" /><span className="mt-2 block font-normal text-muted-foreground">Mínimo {formatCurrency(custom.donation.min_amount, custom.currency_info)}{custom.donation.max_amount != null ? ` · Máximo ${formatCurrency(custom.donation.max_amount, custom.currency_info)}` : ''}</span></label>}</div>}
        <div className="mt-8 flex flex-wrap gap-3">{!isDonation && <div className="flex h-12 items-center rounded-sm border border-border"><button className="flex h-11 w-11 items-center justify-center" aria-label="Reducir cantidad" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}><Minus size={14} /></button><span className="w-8 text-center text-sm">{quantity}</span><button className="flex h-11 w-11 items-center justify-center" aria-label="Aumentar cantidad" disabled={available !== null && quantity >= available} onClick={() => setQuantity(q => q + 1)}><Plus size={14} /></button></div>}<button onClick={add} disabled={cart.isLoading || busy || !product.purchasable || !chosenVariant || (!isDonation && !picker.canAddToCart) || (!isDonation && available === 0)} className="primary-button flex-1">{busy ? 'Agregando…' : added ? 'Agregar otro' : !product.purchasable ? 'No disponible' : !chosenVariant ? 'Elige tus opciones' : !isDonation && available === 0 ? 'Sin más existencias' : 'Agregar al carrito'}{added ? <Check size={17} /> : <Plus size={17} />}</button></div>{error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}{added && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-primary"><Check size={16} /> Agregado. <Link to="/carrito" className="underline">Ver mi carrito</Link><ArrowUpRight size={14} /></p>}
        {!added && !error && (!product.purchasable || (!isDonation && available === 0)) && <p role="status" className="mt-4 text-sm text-muted-foreground">{existingQuantity > 0 ? 'Ya tienes las unidades disponibles en tu carrito.' : 'Este producto no tiene existencias disponibles por el momento.'}</p>}
        <p className="mt-5 text-[11px] text-muted-foreground">{settings.payments.cash || settings.payments.transfer ? 'Los métodos informados se coordinan directamente con la tienda.' : 'Puedes guardar tus favoritos en el carrito aunque los pagos todavía no estén habilitados.'}</p><div className="mt-7 whitespace-pre-line border-t border-border pt-5 text-xs leading-6 text-muted-foreground">{publicPaymentNotice(settings)}{settings.payments.transfer && settings.payments.transferDetails ? `\n${settings.payments.transferDetails}` : ''}</div>{[...product.additional_info].sort((a, b) => a.order - b.order).map(info => <details key={info.id} className="border-b border-border py-5"><summary className="cursor-pointer text-sm font-medium">{info.title}</summary><div className="prose-store mt-3 text-sm" dangerouslySetInnerHTML={{ __html: info.description }} /></details>)}</div></div></section>;
}
