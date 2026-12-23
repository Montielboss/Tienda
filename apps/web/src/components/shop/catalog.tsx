import { Link, useSearchParams } from 'react-router';
import { Search, ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react';
import type { ProductListItem } from '@/api/ecommerce-api';
import { ProductCard } from '@/components/product-card';
import { useListFilter } from '@/hooks/use-list-filter';
import { CATEGORIES } from '@/constants/store';
import { productCategory } from '@/lib/product-category';
import { CATALOG_SORTS, sortCatalog } from '@/lib/catalog-sort';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { StoreCombos } from '@/components/store-combos';
import { useLiveProducts } from '@/hooks/use-live-products';

export function Catalog({ products, unavailable, initialCategory }: { products: ProductListItem[]; unavailable: boolean; initialCategory?: string }) {
    const { settings } = useStoreSettings();
    const liveProducts = useLiveProducts(products);
    const [params, setParams] = useSearchParams();
    const visibleProducts = settings.catalog.showOutOfStock
        ? liveProducts
        : liveProducts.filter(product => product.stockAvailable !== 0);
    const category = params.get('categoria') ?? initialCategory ?? null;
    const sort = CATALOG_SORTS.some(option => option.value === params.get('orden')) ? params.get('orden')! : 'seleccion';
    const categories = [...new Set([...CATEGORIES, ...visibleProducts.map(productCategory)])];
    const inCategory = category ? visibleProducts.filter(product => productCategory(product) === category) : visibleProducts;
    const filter = useListFilter({ items: sortCatalog(inCategory, sort), searchText: product => product.title, pageSize: 12 });
    function changeSort(value: string) {
        const next = new URLSearchParams(params);
        next.set('orden', value);
        filter.setPage(1);
        setParams(next, { preventScrollReset: true });
    }
    const categoryLink = (value: string | null) => {
        const next = new URLSearchParams();
        if (value) next.set('categoria', value);
        next.set('orden', sort);
        return `/tienda?${next}`;
    };
    return <section className="site-width pb-20 pt-12">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground"><ArrowLeft size={13} /> Inicio</Link>
        <div className="mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><p className="eyebrow mb-3 text-primary">LA SELECCIÓN IMPULSO</p><h1 className="section-title">{category || 'Encuentra tu favorito.'}</h1><p className="mt-4 text-sm text-muted-foreground">Para tu rutina, tu estilo y todo lo que viene.</p></div><p className="text-xs text-muted-foreground">{filter.matches.length} productos · Precios en MXN</p></div>
        <div className="mb-8 flex flex-wrap gap-2 border-b border-border pb-6">{[null, ...categories].map(value => <Link key={value || 'todo'} to={categoryLink(value)} aria-current={category === value ? 'page' : undefined} className={`rounded-md px-4 py-3 text-xs font-medium ${category === value ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-secondary'}`}>{value || 'Ver todo'}</Link>)}</div>
        <div className="catalog-toolbar mb-5 flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-4 sm:flex-row">
            <label className="relative block sm:w-80"><span className="sr-only">Buscar en el catálogo</span><Search size={16} className="absolute left-3 top-4 text-muted-foreground" /><input type="search" placeholder="¿Qué estás buscando?" value={filter.query} onChange={event => filter.setQuery(event.target.value)} className="h-12 w-full rounded-md border border-border bg-background pl-10 pr-4 text-sm" /></label>
            <label htmlFor="catalog-sort" className="flex flex-col gap-2 text-xs font-medium sm:flex-row sm:items-center"><span className="flex items-center gap-2"><SlidersHorizontal size={16} />Ordenar por</span><select id="catalog-sort" value={sort} onChange={event => changeSort(event.target.value)} className="h-12 cursor-pointer rounded-md border border-border bg-background px-3 text-sm text-foreground"><option value="seleccion">Nuestra selección</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option><option value="nombre">Nombre: A a Z</option></select></label>
        </div>
        <p role="status" aria-live="polite" className="mb-8 text-xs text-muted-foreground">{filter.matches.length} resultados · {CATALOG_SORTS.find(option => option.value === sort)?.label}{filter.query && ` · Búsqueda: ${filter.query}`}</p>
        <StoreCombos products={visibleProducts} />
        {unavailable ? <div className="py-20 text-center"><h2 className="text-xl font-semibold">No pudimos cargar el catálogo</h2><p className="my-4 text-sm text-muted-foreground">El servicio no está disponible en este momento.</p><Link to="/tienda" reloadDocument className="outline-button">Volver a intentar</Link></div> : filter.results.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{filter.results.map(product => <ProductCard product={product} key={product.id} />)}</div> : <div className="py-20 text-center"><h2 className="text-2xl font-semibold">Lo nuevo está en camino.</h2><p className="mb-6 mt-3 text-sm text-muted-foreground">{filter.query ? 'No encontramos productos con esa búsqueda.' : 'Estamos preparando más productos para esta categoría.'}</p>{filter.query && <button className="outline-button mr-3" onClick={filter.reset}>Limpiar búsqueda</button>}<Link to="/tienda" className="primary-button">Explorar todo</Link></div>}
        {filter.pageCount > 1 && <div className="mt-10 flex items-center justify-center gap-5 text-xs"><button className="outline-button" disabled={filter.page === 1} onClick={() => filter.setPage(filter.page - 1)}><ArrowLeft size={14} />Anterior</button><span>{filter.page} de {filter.pageCount}</span><button className="outline-button" disabled={filter.page === filter.pageCount} onClick={() => filter.setPage(filter.page + 1)}>Siguiente<ArrowRight size={14} /></button></div>}
    </section>;
}
