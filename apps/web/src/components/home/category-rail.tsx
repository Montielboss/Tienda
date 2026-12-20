import { Link } from 'react-router';
import { ArrowUpRight, Dumbbell, Shirt, Cable, Glasses, Footprints } from 'lucide-react';
import { StoreText, StoreTextCustomBlocks } from '@/components/store-text';
const categories = [
    { title: 'Proteínas', sub: 'Tu rutina, bien acompañada', titleId: 'category-proteins-title', subtitleId: 'category-proteins-subtitle', icon: Dumbbell },
    { title: 'Ropa', sub: 'Estilo que se mueve contigo', titleId: 'category-clothing-title', subtitleId: 'category-clothing-subtitle', icon: Shirt },
    { title: 'Tecnología', sub: 'Conecta con lo práctico', titleId: 'category-technology-title', subtitleId: 'category-technology-subtitle', icon: Cable },
    { title: 'Accesorios', sub: 'Los detalles cuentan', titleId: 'category-accessories-title', subtitleId: 'category-accessories-subtitle', icon: Glasses },
    { title: 'Tenis', sub: 'Tu siguiente paso', titleId: 'category-sneakers-title', subtitleId: 'category-sneakers-subtitle', icon: Footprints },
];
export function CategoryRail() {
    return <section className="site-width border-y border-border/70 py-6" aria-label="Comprar por categoría"><div className="grid grid-cols-2 gap-y-6 md:grid-cols-5">{categories.map(({ title, sub, titleId, subtitleId, icon: Icon }, i) => <Link to={`/tienda?categoria=${encodeURIComponent(title)}`} key={title} className={`group flex flex-col gap-3 px-4 first:pl-0 md:border-r md:border-border/70 ${i === 4 ? 'md:border-r-0' : ''}`}><div className="flex items-center justify-between pr-3"><span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon size={23} strokeWidth={1.6} /></span><ArrowUpRight size={14} className="text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" /></div><div><h2 className="text-sm font-semibold"><StoreText id={titleId} fallback={title} /></h2><p className="mt-1 text-[10px] text-muted-foreground"><StoreText id={subtitleId} fallback={sub} /></p></div></Link>)}</div><StoreTextCustomBlocks section="category-rail" className="mt-4" /></section>;
}
