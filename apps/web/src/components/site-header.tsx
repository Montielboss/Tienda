import { Link, NavLink, useNavigation } from 'react-router';
import { ArrowUpRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { useDisclosure } from '@/hooks/use-disclosure';
import { useStoreSettings } from '@/hooks/use-store-settings';
export function SiteHeader() {
    const cart = useCart();
    const { settings } = useStoreSettings();
    const menu = useDisclosure({ closeOnNavigate: true });
    const navigation = useNavigation();
    return <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md">
        <div className="bg-primary py-2 text-center text-[10px] tracking-[.12em] text-primary-foreground">TU RUTINA. TU ESTILO. TU SIGUIENTE IMPULSO.</div>
        <div className="site-width flex h-[83px] items-center justify-between gap-6 border-b border-border/70">
            <Link to="/" className="flex items-center gap-2.5" aria-label={`${settings.store.name}, inicio`}>{settings.store.logoUrl ? <img src={settings.store.logoUrl} alt="" className="h-10 max-w-24 object-contain" /> : <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-primary text-primary-foreground"><ArrowUpRight size={26} /></span>}<span className="max-w-40 truncate text-base font-extrabold tracking-tight sm:text-lg">{settings.store.name}</span></Link>
            <nav aria-label="Navegación principal" className="hidden items-center gap-8 text-[12px] md:flex"><NavLink to="/" end className={({ isActive }) => isActive ? 'text-primary' : ''}>Inicio</NavLink><NavLink to="/tienda">Explorar tienda</NavLink><Link to="/tienda?categoria=Proteínas">Proteínas</Link><Link to="/#proximamente">Próximamente <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-primary" /></Link></nav>
            <div className="flex items-center gap-4"><Link to="/tienda?buscar=1" aria-label="Buscar productos" className="flex min-h-11 min-w-8 items-center justify-center"><Search size={19} /></Link><Link to="/carrito" className="flex min-h-11 items-center gap-2 text-xs" aria-label={`Carrito, ${cart.isLoading ? 'cargando' : cart.lines.length + ' productos'}`}><ShoppingBag size={19} /><span className="hidden lg:inline">Mi carrito</span><span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">{cart.isLoading ? '—' : cart.lines.length}</span></Link><button className="flex h-11 w-8 items-center justify-center md:hidden" {...menu.triggerProps} aria-label={menu.isOpen ? 'Cerrar menú' : 'Abrir menú'}>{menu.isOpen ? <X size={22} /> : <Menu size={22} />}</button></div>
        </div>
        {menu.isOpen && <nav {...menu.panelProps} aria-label="Menú móvil" className="site-width flex flex-col gap-1 py-4 text-sm md:hidden"><Link className="py-3" to="/" onClick={menu.close}>Inicio</Link><Link className="py-3" to="/tienda" onClick={menu.close}>Explorar tienda</Link><Link className="py-3" to="/tienda?categoria=Proteínas" onClick={menu.close}>Proteínas</Link><Link className="py-3" to="/#proximamente" onClick={menu.close}>Próximamente</Link></nav>}
        {navigation.state !== 'idle' && <div className="absolute bottom-0 h-0.5 w-full animate-pulse bg-primary" role="status" aria-label="Cargando página" />}
    </header>;
}
