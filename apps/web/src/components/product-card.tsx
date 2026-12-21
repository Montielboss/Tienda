import { Link } from 'react-router';
import { Plus, Package, LoaderCircle } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { type ProductListItem, formatCurrency } from '@/api/ecommerce-api';
import { cartLineFromVariant, cartLineKey, useCart } from '@/hooks/use-ecommerce-cart';
import { productCategory } from '@/lib/product-category';
import { useWhatsAppOrder } from '@/hooks/use-whatsapp-order';
import { WhatsAppIcon } from '@/components/whatsapp-icon';
import { StoreText, useOptionalStoreTextEditor } from '@/components/store-text';
import { useStorePromotions } from '@/hooks/use-store-promotions';
import { activeCategoryOffer, discountedPrice } from '@/lib/store-promotions';
import { useStoreSettings } from '@/hooks/use-store-settings';

export function ProductCard({ product }: { product: ProductListItem }) {
    const cart = useCart();
    const order = useWhatsAppOrder();
    const { settings } = useStoreSettings();
    const { offers } = useStorePromotions();
    const editor = useOptionalStoreTextEditor();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const quickAdd = product.variants.length === 1 && !product.options.length && !product.variants[0]?.donation && product.type.value !== 'booking' && !product.custom_fields.length;
    const availableStock = cart.getAvailableStock({ productId: product.id, stockAvailable: product.stockAvailable });
    const soldOut = availableStock === 0;
    const offer = activeCategoryOffer(offers, productCategory(product));
    const originalPrice = product.variants[0]?.sale_price_in_cents ?? product.variants[0]?.price_in_cents ?? product.price_in_cents;
    const offeredPrice = offer ? discountedPrice(originalPrice, offer.discountPercent) : originalPrice;

    function offerDurationLabel(): string {
        if (!offer?.endsAt) return '';
        if (offer.duration === 'hours') {
            const hours = Math.max(1, Math.ceil((offer.endsAt - Date.now()) / 3_600_000));
            return `Termina en ${hours} h`;
        }
        if (offer.duration === 'date') {
            return `Oferta hasta el ${new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' }).format(new Date(offer.endsAt))}`;
        }
        return '';
    }

    async function add() {
        if (busy || cart.isLoading) return;
        setBusy(true);
        setError('');
        try {
            const variant = product.variants[0];
            if (!product.purchasable || !variant) { setError('Este producto no está disponible ahora.'); return; }
            if (!quickAdd) { setError('Abre el producto para elegir sus opciones.'); return; }
            const addedLine = cart.addLine({
                ...cartLineFromVariant({ product, variant }),
                priceInCents: offer ? discountedPrice(variant.sale_price_in_cents ?? variant.price_in_cents, offer.discountPercent) : variant.sale_price_in_cents ?? variant.price_in_cents,
            });
            if (!addedLine) {
                setError('No hay suficientes existencias disponibles.');
                return;
            }
            cart.showAddedToCart(cartLineKey(addedLine));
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
            priceInCents: offer ? discountedPrice(variant.sale_price_in_cents ?? variant.price_in_cents, offer.discountPercent) : variant.sale_price_in_cents ?? variant.price_in_cents,
        }], 'compra directa');
    }

    const photoUrls = (product.images?.filter(i => i.type === 'image').map(i => i.url) ?? []).filter(Boolean);
    const allImages = product.image ? [product.image, ...photoUrls.filter(u => u !== product.image)] : photoUrls;
    const [carouselIndex, setCarouselIndex] = useState(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isReducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nextCarousel = useCallback(() => {
        if (allImages.length <= 1) return;
        setCarouselIndex(prev => (prev + 1) % allImages.length);
    }, [allImages.length]);

    useEffect(() => {
        if (isReducedMotion || allImages.length <= 1) return;
        timerRef.current = setInterval(nextCarousel, 3000);
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [allImages.length, isReducedMotion, nextCarousel]);

    return <article className="product-card relative">
        <Link className="product-image relative block" to={`/producto/${product.url_handle}`} aria-label={`Ver ${product.title}`} onMouseEnter={() => { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null; }} onMouseLeave={() => { if (!isReducedMotion && allImages.length > 1) timerRef.current = setInterval(nextCarousel, 3000); }} onTouchStart={() => { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null; }} onTouchEnd={() => { if (!isReducedMotion && allImages.length > 1) timerRef.current = setInterval(nextCarousel, 3000); }}>
            {allImages.length === 0 ? <div className="flex h-full items-center justify-center text-muted-foreground"><Package size={48} strokeWidth={1} /></div> : (
                <div className="relative aspect-square overflow-hidden bg-muted">
                    {allImages.length > 1 ? <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 0 ? 1 : 0 }}><img src={allImages[0]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div> : <img src={allImages[0]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} />}
                    {allImages.length > 1 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 1 ? 1 : 0 }}><img src={allImages[1]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 2 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 2 ? 1 : 0 }}><img src={allImages[2]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 3 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 3 ? 1 : 0 }}><img src={allImages[3]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 4 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 4 ? 1 : 0 }}><img src={allImages[4]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 5 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 5 ? 1 : 0 }}><img src={allImages[5]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 6 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 6 ? 1 : 0 }}><img src={allImages[6]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 7 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 7 ? 1 : 0 }}><img src={allImages[7]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 8 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 8 ? 1 : 0 }}><img src={allImages[8]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 9 && <div className="absolute inset-0 transition-opacity duration-300 ease-in-out" style={{ opacity: carouselIndex === 9 ? 1 : 0 }}><img src={allImages[9]} alt={product.title} loading="lazy" className={`h-full w-full object-cover ${soldOut && settings.catalog.showOutOfStock ? 'grayscale opacity-60' : ''}`} /></div>}
                    {allImages.length > 1 && <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">{allImages.map((_, i) => <button key={i} type="button" onClick={() => setCarouselIndex(i)} aria-label={`Imagen ${i + 1}`} aria-pressed={carouselIndex === i} className={`h-1.5 w-1.5 rounded-full transition-all ${carouselIndex === i ? 'bg-primary' : 'bg-white/60'}`} />)}</div>}
                </div>
            )}
            <span className="absolute left-3 top-3 rounded-md bg-background/95 px-2 py-1.5 text-[10px] font-medium">{soldOut && settings.catalog.showOutOfStock ? 'Agotado' : product.ribbon_text || productCategory(product)}</span>
        </Link>
        <div className="mt-4">
            <Link to={`/producto/${product.url_handle}`} className="text-sm font-semibold">{product.title}</Link>
            {product.variants.length > 0 && product.variants.every(variant => variant.donation)
                ? <p className="mt-2 text-sm font-semibold text-primary">Elige tu aportación</p>
                : offer
                    ? <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-xs text-muted-foreground line-through">{formatCurrency(originalPrice, product.currency_info)}</span><span className="text-sm font-bold text-rose-600">{formatCurrency(offeredPrice, product.currency_info)}</span><span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">-{offer.discountPercent}%</span></div>
                    : <p className="mt-2 text-sm font-semibold text-primary">{product.price_formatted || formatCurrency(product.price_in_cents, product.currency_info)}</p>}
            {offer && offerDurationLabel() && <p className="mt-1 text-[10px] text-muted-foreground">{offerDurationLabel()}</p>}
            {availableStock !== null && availableStock > 0 && availableStock <= 5 && <p className="mb-3 mt-2 text-[11px] font-semibold text-amber-700"><StoreText id="product-stock-prefix" fallback="¡Quedan solo" /> {availableStock}!</p>}
            <div className="mt-3 grid grid-cols-4 gap-1.5">
                {quickAdd ? (
                    editor ? (
                        <div className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-center text-[10px] font-semibold leading-4 text-primary-foreground sm:text-xs">
                            <Plus size={15} className="shrink-0" /><StoreText id="product-add-to-cart" fallback="Agregar al carrito" as="span" />
                        </div>
                    ) : <button type="button" className={`col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md px-2 text-center text-[10px] font-semibold leading-4 disabled:opacity-50 sm:text-xs ${soldOut ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground'}`} aria-label={`Agregar ${product.title} al carrito`} disabled={cart.isLoading || busy || !product.purchasable || soldOut} aria-busy={busy} onClick={add}>
                        {busy ? <LoaderCircle size={15} className="shrink-0 animate-spin" /> : <Plus size={15} className="shrink-0" />}
                        <span>{soldOut ? 'Agotado' : busy ? 'Agregando…' : <StoreText id="product-add-to-cart" fallback="Agregar al carrito" as="span" />}</span>
                    </button>
                ) : (
                    editor
                        ? <div className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-center text-[10px] font-semibold leading-4 text-primary-foreground sm:text-xs"><Plus size={15} className="shrink-0" /><StoreText id="product-add-to-cart" fallback="Agregar al carrito" as="span" /></div>
                        : soldOut
                            ? <button type="button" className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-muted px-2 text-center text-[10px] font-semibold leading-4 text-muted-foreground sm:text-xs" disabled><Package size={15} /><span>Agotado</span></button>
                            : <Link to={`/producto/${product.url_handle}`} className="col-span-3 flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-center text-[10px] font-semibold leading-4 text-primary-foreground sm:text-xs"><Plus size={15} className="shrink-0" /><span><StoreText id="product-add-to-cart" fallback="Agregar al carrito" as="span" /></span></Link>
                )}
                {editor
                    ? <div className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md bg-[#25D366] px-0.5 text-[9px] font-semibold leading-3 text-white sm:flex-row sm:gap-1 sm:px-1.5 sm:text-xs"><WhatsAppIcon className="h-4 w-4 shrink-0" /><StoreText id="product-buy-now" fallback="Comprar" as="span" /></div>
                    : <button type="button" className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md px-0.5 text-[9px] font-semibold leading-3 text-white disabled:opacity-50 sm:flex-row sm:gap-1 sm:px-1.5 sm:text-xs ${soldOut ? 'bg-muted text-muted-foreground' : 'bg-[#25D366] hover:bg-[#20BD5A]'}`} aria-label={`Comprar ${product.title} por WhatsApp`} disabled={order.isBusy || !product.purchasable || soldOut} onClick={() => void buyNow()}>{soldOut ? <Package size={16} /> : <WhatsAppIcon className="h-4 w-4 shrink-0" />}<span>{soldOut ? 'Agotado' : <StoreText id="product-buy-now" fallback="Comprar" as="span" />}</span></button>}
            </div>
        </div>
        {error && <p className="mt-3 text-xs text-destructive" role="alert">{error} <Link to={`/producto/${product.url_handle}`} className="underline">Ver producto</Link></p>}
        {order.error && <p className="mt-3 text-xs text-destructive" role="alert">{order.error}</p>}
    </article>;
}
