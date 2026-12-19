import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import type { ProductListItem } from '@/api/ecommerce-api';
import { ProductCard } from '@/components/product-card';
export function Featured({ products, unavailable, title = 'Un buen comienzo.' }: { products: ProductListItem[]; unavailable: boolean; title?: string }) {
    return <section id="seleccion" className="site-width py-16 md:py-20"><div className="mb-8 flex items-end justify-between gap-5"><div><p className="eyebrow mb-3 text-muted-foreground">BIEN ELEGIDOS, PARA TI</p><h2 className="section-title">{title}</h2></div><Link className="flex items-center gap-2 text-xs" to="/tienda">Ver todo <ArrowUpRight size={17} /></Link></div>{unavailable ? <div className="border-y border-border py-10 text-sm text-muted-foreground">El catálogo no está disponible en este momento. <Link to="/tienda" className="underline">Volver a intentar</Link></div> : products.length ? <div className="grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">{products.slice(0, 4).map(product => <ProductCard key={product.id} product={product} />)}</div> : <p className="py-10 text-muted-foreground">Estamos preparando nuestra primera selección. Vuelve pronto.</p>}</section>;
}
