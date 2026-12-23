import { useState } from 'react';
import { Link, useNavigation } from 'react-router';
import { Search, ShoppingBag, UserRound } from 'lucide-react';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreText, StoreTextCustomBlocks } from '@/components/store-text';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

export function SiteHeader() {
    const cart = useCart();
    const { settings } = useStoreSettings();
    const navigation = useNavigation();
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="sticky top-0 z-30 bg-white text-black rounded-t-[28px]">
            <div className="relative mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:h-[72px] sm:px-8 lg:px-12">
                <div className="flex items-center gap-2 sm:gap-4">
                    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                        <SheetTrigger asChild>
                            <button type="button" aria-label="Abrir menú" className="flex h-11 w-10 items-center justify-center rounded-sm hover:bg-black/5 focus-visible:outline-black">
                                <span aria-hidden="true" className="flex w-[22px] flex-col gap-[6px]">
                                    <span className="h-[2px] w-full bg-current" />
                                    <span className="h-[2px] w-full bg-current" />
                                </span>
                            </button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-[min(86vw,360px)] bg-white p-6 text-black shadow-xl">
                            <SheetTitle className="mb-8 text-left text-xl font-black tracking-tight text-black">{settings.store.name}</SheetTitle>
                            <nav aria-label="Menú principal" className="flex flex-col text-[15px]">
                                {[
                                    { to: '/', label: 'Inicio' },
                                    { to: '/tienda', label: 'Productos' },
                                    { to: '/tienda?categoria=Proteínas', label: 'Proteínas' },
                                    { to: '/#proximamente', label: 'Próximamente' },
                                    { to: '/informacion', label: 'Información' },
                                ].map(item => (
                                    <Link key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className="border-b border-black/10 py-4 font-medium hover:text-black/60">{item.label}</Link>
                                ))}
                                <StoreTextCustomBlocks section="header-nav" className="flex flex-col gap-3 pt-4" />
                            </nav>
                        </SheetContent>
                    </Sheet>
                    <Link to="/tienda?buscar=1" aria-label="Buscar productos" className="flex h-11 w-10 items-center justify-center rounded-sm hover:bg-black/5">
                        <Search size={24} strokeWidth={1.75} />
                    </Link>
                </div>
                <Link to="/" aria-label={`${settings.store.name}, inicio`} className="absolute left-1/2 flex max-w-[32%] -translate-x-1/2 items-center justify-center">
                    <span className="home-wordmark hidden" aria-hidden="true">ESTAMAR</span>
                    {settings.store.logoUrl ? (
                        <img src={settings.store.logoUrl} alt={`Logo de ${settings.store.name}`} className="h-[clamp(28px,7vw,42px)] w-auto object-contain" />
                    ) : (
                        <span className="whitespace-nowrap text-[clamp(19px,4.7vw,30px)] font-bold leading-none tracking-tight text-black"><StoreText id="store-name" fallback={settings.store.name} /></span>
                    )}
                </Link>
                <div className="flex items-center gap-2 sm:gap-4">
                    <Link to="/admin" aria-label="Administración" className="flex h-11 w-10 items-center justify-center rounded-sm hover:bg-black/5">
                        <UserRound size={24} strokeWidth={1.75} />
                    </Link>
                    <Link to="/carrito" aria-label={`Carrito, ${cart.isLoading ? 'cargando' : cart.itemCount + ' productos'}`} className="relative flex h-11 w-10 items-center justify-center rounded-sm hover:bg-black/5">
                        <ShoppingBag size={24} strokeWidth={1.75} />
                        {!cart.isLoading && cart.itemCount > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white">{cart.itemCount}</span>}
                    </Link>
                </div>
                {navigation.state !== 'idle' && <div className="absolute bottom-0 left-0 h-0.5 w-full animate-pulse bg-[#151515]" role="status" aria-label="Cargando página" />}
            </div>
        </header>
    );
}
