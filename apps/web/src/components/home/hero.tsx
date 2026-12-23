import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreText } from '@/components/store-text';

function shippingMessage(freeShippingFrom: number | null, shippingCost: number | null) {
    if (freeShippingFrom !== null) return `Envío gratis en compras desde $${freeShippingFrom.toFixed(2)} MXN.`;
    if (shippingCost !== null) return `Envíos desde $${shippingCost.toFixed(2)} MXN.`;
    return 'Consulta las opciones de envío por WhatsApp.';
}

export function Hero() {
    const { settings } = useStoreSettings();
    const cover = settings.store.coverUrl;
    const [loadedCover, setLoadedCover] = useState('');
    const [failedCover, setFailedCover] = useState('');

    return (
        <section className="home-hero relative w-full overflow-hidden">
            <div className={`home-hero-photo w-full ${cover && failedCover !== cover && loadedCover !== cover ? 'is-loading' : ''}`}>
                {cover && failedCover !== cover && <img
                    key={cover}
                    src={cover}
                    onLoad={() => setLoadedCover(cover)}
                    onError={() => { setFailedCover(cover); setLoadedCover(''); }}
                    alt={`Portada de ${settings.store.name}`}
                    fetchPriority="high"
                    className="block h-[270px] w-full object-cover sm:h-[360px] lg:h-[430px]"
                />}
            </div>

            <div className="home-hero-copy relative overflow-hidden bg-gradient-to-b from-[#EFEBE2] via-[#E9E5DB] to-white">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-[#E3DDCE] blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-20 right-0 h-64 w-[28rem] rounded-full bg-[#E2DDD1] blur-3xl"
                />

                <div className="home-hero-heading site-width relative py-12 md:py-18">
                    <p className="home-hero-kicker eyebrow mb-3 text-neutral-500">
                        LA SELECCIÓN {settings.store.name.toLocaleUpperCase()}
                    </p>
                    <h1
                        className="home-products-title text-4xl font-black leading-none tracking-tight text-[#151515] md:text-6xl"
                        style={{ '--home-cover-image': loadedCover === cover && cover ? `url(${JSON.stringify(cover)})` : 'none' } as CSSProperties}
                    >
                        Productos
                    </h1>
                    <div className="home-hero-actions mt-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-3">
                        <Link to="/tienda" className="primary-button">
                            <StoreText id="hero-cta" fallback="Explorar la tienda" />{' '}
                            <ArrowUpRight size={17} />
                        </Link>
                        <p className="text-xs text-[#6E6A61] leading-6 max-w-sm sm:mt-0">
                            {shippingMessage(settings.orders.freeShippingFrom, settings.orders.shippingCost)}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
