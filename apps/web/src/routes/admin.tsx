import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Timestamp, collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, Copy, Home, ImagePlus, LogIn, LogOut, LoaderCircle, Package, PackageCheck, Pencil, Plus, Settings, ShoppingBag, Store } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { uploadImageToCloudinary } from '@/lib/cloudinary';
import { CATEGORIES } from '@/constants/store';
import { StoreSettingsPanel } from '@/components/admin/store-settings';

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase() ?? '';
const OTHER_CATEGORY = '__create_category__';

type AdminProduct = {
    id: string;
    data: Record<string, unknown>;
    title: string;
    description: string;
    price: number | null;
    image: string;
    category: string;
    createdAt: number | null;
};

type AdminTab = 'inicio' | 'productos' | 'ventas' | 'ajustes';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstString(data: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
        const value = data[key];
        if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return '';
}

function finiteNumber(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function productTimestamp(value: unknown): number | null {
    if (value instanceof Timestamp) return value.toMillis();
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function toAdminProduct(id: string, value: unknown): AdminProduct {
    const data = isRecord(value) ? value : {};
    const cents = finiteNumber(data.price_in_cents);
    const price = cents !== null ? cents / 100 : finiteNumber(data.price) ?? finiteNumber(data.precio);

    return {
        id,
        data,
        title: firstString(data, ['title', 'name', 'nombre']) || 'Producto sin nombre',
        description: firstString(data, ['description', 'descripcion']),
        price,
        image: firstString(data, ['image', 'image_url', 'imagen']),
        category: firstString(data, ['category', 'categoria']),
        createdAt: productTimestamp(data.createdAt),
    };
}

function productUpdatePatch(product: AdminProduct, fields: {
    title: string;
    description: string;
    price: number;
    image: string;
    category: string;
}): Record<string, unknown> {
    const data = product.data;
    const existingKey = (keys: string[], fallback: string) => keys.find(key => key in data) ?? fallback;
    const priceKey = existingKey(['price_in_cents', 'price', 'precio'], 'price');

    return {
        [existingKey(['title', 'name', 'nombre'], 'title')]: fields.title,
        [existingKey(['description', 'descripcion'], 'description')]: fields.description,
        [priceKey]: priceKey === 'price_in_cents' ? Math.round(fields.price * 100) : fields.price,
        [existingKey(['image', 'image_url', 'imagen'], 'image')]: fields.image,
        [existingKey(['category', 'categoria'], 'category')]: fields.category,
    };
}

function normalizeCategoryName(value: string): string {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLocaleLowerCase();
}

function uniqueCategoryNames(values: unknown[]): string[] {
    const categories: string[] = [];
    for (const value of values) {
        if (typeof value !== 'string' || !value.trim()) continue;
        const name = value.trim();
        if (!categories.some(item => normalizeCategoryName(item) === normalizeCategoryName(name))) {
            categories.push(name);
        }
    }
    return categories;
}

export default function AdminProducts() {
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
    const [activeTab, setActiveTab] = useState<AdminTab>('inicio');
    const [dashboardProducts, setDashboardProducts] = useState<AdminProduct[]>([]);
    const [categoryCount, setCategoryCount] = useState(0);
    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingProductId, setEditingProductId] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [customCategories, setCustomCategories] = useState<string[]>([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const [categoryError, setCategoryError] = useState('');
    const [categoryMessage, setCategoryMessage] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [formError, setFormError] = useState('');
    const [clipboardMessage, setClipboardMessage] = useState('');
    const imageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => onAuthStateChanged(auth, nextUser => {
        setUser(nextUser);
        setAuthReady(true);
        setAuthError('');
    }, error => {
        setAuthError(error.message);
        setAuthReady(true);
    }), []);

    const isAdmin = Boolean(ADMIN_EMAIL) && user?.email?.toLowerCase() === ADMIN_EMAIL;

    useEffect(() => {
        if (!isAdmin) return;
        let isActive = true;

        setDashboardLoading(true);
        setDashboardError('');
        Promise.all([
            getDoc(doc(db, 'settings', 'categories')),
            getDocs(collection(db, 'categories')),
            getDocs(collection(db, 'products')),
        ])
            .then(async ([settingsSnapshot, legacySnapshot, productsSnapshot]) => {
                if (!isActive) return;

                const savedCategories = settingsSnapshot.exists() && Array.isArray(settingsSnapshot.data().categories)
                    ? settingsSnapshot.data().categories as unknown[]
                    : [];
                const legacyCategories = legacySnapshot.docs.map(categoryDoc => categoryDoc.data().name);
                const products = productsSnapshot.docs.map(productDoc => toAdminProduct(productDoc.id, productDoc.data()));
                const productCategories = products.map(product => product.category);
                const allCategories = uniqueCategoryNames([...CATEGORIES, ...savedCategories, ...legacyCategories, ...productCategories]);

                setCustomCategories(allCategories.filter(name =>
                    !CATEGORIES.some(item => normalizeCategoryName(item) === normalizeCategoryName(name)),
                ));
                setCategoryCount(allCategories.length);
                setDashboardProducts(products.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)));
                setDashboardLoading(false);

                if (!settingsSnapshot.exists() || JSON.stringify(settingsSnapshot.data().categories) !== JSON.stringify(allCategories)) {
                    try {
                        await setDoc(doc(db, 'settings', 'categories'), { categories: allCategories }, { merge: true });
                    } catch (error) {
                        if (isActive) setCategoryError(error instanceof Error ? error.message : 'No se pudieron guardar las categorías.');
                    }
                }
            })
            .catch(error => {
                if (!isActive) return;
                const errorMessage = error instanceof Error ? error.message : 'No se pudieron cargar los datos del panel.';
                setDashboardError(errorMessage);
                setCategoryError(errorMessage);
                setDashboardLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [isAdmin, refreshKey]);

    function resetProductForm() {
        setEditingProductId(null);
        setTitle('');
        setDescription('');
        setPrice('');
        setCategory(CATEGORIES[0]);
        setImageUrl('');
        setNewCategoryName('');
        setCategoryError('');
        setCategoryMessage('');
        setFormError('');
        setMessage('');
    }

    function openProductEditor(product?: AdminProduct) {
        setActiveTab('productos');
        setEditorOpen(true);
        setDashboardError('');
        setMessage('');
        setFormError('');

        if (!product) {
            resetProductForm();
            return;
        }

        setEditingProductId(product.id);
        setTitle(product.title === 'Producto sin nombre' ? '' : product.title);
        setDescription(product.description);
        setPrice(product.price === null ? '' : String(product.price));
        setCategory(product.category || CATEGORIES[0]);
        setImageUrl(product.image);
        if (product.category) {
            setCustomCategories(current => uniqueCategoryNames([...current, product.category])
                .filter(name => !CATEGORIES.some(item => normalizeCategoryName(item) === normalizeCategoryName(name))));
        }
    }

    async function copyStoreLink() {
        setClipboardMessage('');
        try {
            await navigator.clipboard.writeText(window.location.origin);
            setClipboardMessage('Link copiado');
        } catch {
            setClipboardMessage('No se pudo copiar el link. Inténtalo de nuevo.');
        }
    }

    async function signIn() {
        setAuthError('');
        try {
            await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (error) {
            setAuthError(error instanceof Error ? error.message : 'No se pudo iniciar sesión con Google.');
        }
    }

    async function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;

        setMessage('');
        setFormError('');
        setIsUploadingImage(true);
        try {
            setImageUrl(await uploadImageToCloudinary(file));
            setMessage('Foto subida. Guarda el producto para mostrarla en la tienda.');
        } catch (error) {
            setFormError(error instanceof Error ? error.message : 'No se pudo subir la foto.');
        } finally {
            setIsUploadingImage(false);
        }
    }

    async function saveProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage('');
        setFormError('');

        if (category === OTHER_CATEGORY) {
            setFormError('Primero crea la categoría nueva. Esta acción no guarda el producto.');
            return;
        }

        const numericPrice = Number(price);
        if (!title.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
            setFormError('Escribe un nombre y un precio válido en pesos.');
            return;
        }
        const image = imageUrl.trim();
        if (image) {
            try {
                const parsedImageUrl = new URL(image);
                if (parsedImageUrl.protocol !== 'https:' && parsedImageUrl.protocol !== 'http:') {
                    setFormError('La foto debe tener un enlace público que empiece con http o https.');
                    return;
                }
            } catch {
                setFormError('Escribe un enlace válido para la foto o deja el campo vacío.');
                return;
            }
        }

        setIsSaving(true);
        try {
            if (editingProductId) {
                const product = dashboardProducts.find(item => item.id === editingProductId);
                if (!product) throw new Error('No encontramos el producto que intentas editar. Recarga la lista e inténtalo de nuevo.');
                await updateDoc(doc(db, 'products', editingProductId), productUpdatePatch(product, {
                    title: title.trim(),
                    description: description.trim(),
                    price: numericPrice,
                    image,
                    category,
                }));
                setMessage('Producto actualizado.');
            } else {
                const productRef = doc(collection(db, 'products'));
                await setDoc(productRef, {
                    title: title.trim(),
                    description: description.trim(),
                    price: numericPrice,
                    image,
                    category,
                    createdAt: serverTimestamp(),
                });
                setMessage('Producto guardado. Ya puede aparecer en la tienda.');
            }
            setEditingProductId(null);
            setEditorOpen(false);
            setRefreshKey(current => current + 1);
        } catch (error) {
            setFormError(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
        } finally {
            setIsSaving(false);
        }
    }

    async function createCategory() {
        const name = newCategoryName.trim();
        setCategoryError('');
        setCategoryMessage('');

        if (!name) {
            setCategoryError('Escribe el nombre de la categoría.');
            return;
        }
        if (name.length > 40) {
            setCategoryError('El nombre de la categoría debe tener 40 caracteres o menos.');
            return;
        }

        const existingCategory = [...CATEGORIES, ...customCategories]
            .find(item => normalizeCategoryName(item) === normalizeCategoryName(name));
        if (existingCategory) {
            setCategoryError(`La categoría "${existingCategory}" ya existe.`);
            return;
        }

        setIsCreatingCategory(true);
        try {
            const allCategories = uniqueCategoryNames([...CATEGORIES, ...customCategories, name]);
            await setDoc(doc(db, 'settings', 'categories'), { categories: allCategories }, { merge: true });
            setCustomCategories(current => [...current, name]);
            setCategory(name);
            setNewCategoryName('');
            setCategoryMessage(`Categoría "${name}" creada. No se creó ningún producto.`);
        } catch (error) {
            setCategoryError(error instanceof Error ? error.message : 'No se pudo crear la categoría.');
        } finally {
            setIsCreatingCategory(false);
        }
    }

    const incompleteProductCount = dashboardProducts.filter(product => !product.image || product.price === null || product.price < 0).length;
    const adminName = user?.displayName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'admin';
    const recentProducts = dashboardProducts.slice(0, 5);

    return (
        <main className="min-h-[100dvh] bg-muted/30 pb-24">
            <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-6 sm:px-6">
                {!ADMIN_EMAIL ? (
                    <p role="alert" className="rounded-xl border border-destructive/40 bg-background p-4 text-sm">
                        Falta configurar VITE_ADMIN_EMAIL en las variables de entorno de Netlify.
                    </p>
                ) : !authReady ? (
                    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle size={16} className="animate-spin" /> Comprobando sesión…</p>
                ) : authError ? (
                    <div className="rounded-xl border border-destructive/40 bg-background p-4 text-sm" role="alert">{authError}</div>
                ) : !user ? (
                    <section className="mx-auto mt-12 max-w-md rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8">
                        <p className="eyebrow mb-3 text-primary">ADMINISTRACIÓN</p>
                        <h1 className="mb-3 text-2xl font-bold">Inicia sesión</h1>
                        <p className="mb-6 text-sm leading-6 text-muted-foreground">Usa la cuenta Google autorizada para administrar Impulso Market.</p>
                        <button type="button" className="primary-button w-full" onClick={signIn}><LogIn size={18} /> Entrar con Google</button>
                    </section>
                ) : !isAdmin ? (
                    <section className="mx-auto mt-12 max-w-md rounded-2xl border border-border bg-background p-6">
                        <h1 className="mb-3 text-xl font-bold">Cuenta no autorizada</h1>
                        <p className="mb-5 text-sm" role="alert">La cuenta {user.email || 'actual'} no está autorizada como administradora.</p>
                        <button type="button" className="outline-button w-full" onClick={() => signOut(auth)}><LogOut size={16} /> Cerrar sesión</button>
                    </section>
                ) : (
                    <>
                        <header className="mb-6 flex items-start justify-between gap-3">
                            <div>
                                <p className="eyebrow mb-2 text-muted-foreground">IMPULSO MARKET</p>
                                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hola, {adminName}</h1>
                            </div>
                            <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-background" aria-label="Cerrar sesión" onClick={() => signOut(auth)}><LogOut size={18} /></button>
                        </header>

                        {message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
                        {clipboardMessage && <p role="status" className="mb-4 rounded-lg border border-border bg-background p-3 text-sm">{clipboardMessage}</p>}
                        {dashboardError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-background p-4 text-sm">{dashboardError}</div>}

                        {activeTab === 'inicio' && (
                            <div className="grid gap-6">
                                <button type="button" onClick={() => openProductEditor()} className="flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-5 py-4 text-lg font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[.99]">
                                    <Plus size={23} strokeWidth={2.5} /> Agregar producto
                                </button>
                                <div className="grid grid-cols-2 gap-3">
                                    <a href="/" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-sm font-semibold"><Store size={17} /> Ver tienda</a>
                                    <button type="button" onClick={copyStoreLink} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-sm font-semibold"><Copy size={17} /> Copiar link</button>
                                </div>

                                <section aria-label="Resumen de la tienda" className="grid grid-cols-3 gap-3">
                                    {[{
                                        label: 'Productos publicados',
                                        value: dashboardLoading ? null : dashboardProducts.length,
                                    }, {
                                        label: 'Categorías',
                                        value: dashboardLoading ? null : categoryCount,
                                    }, {
                                        label: 'Incompletos',
                                        value: dashboardLoading ? null : incompleteProductCount,
                                    }].map(card => (
                                        <article key={card.label} className="min-h-28 rounded-xl border border-border bg-background p-3 sm:p-4">
                                            <p className="text-2xl font-bold">{card.value === null ? <LoaderCircle size={20} className="animate-spin" /> : card.value}</p>
                                            <p className="mt-2 text-xs leading-4 text-muted-foreground">{card.label}</p>
                                            {card.label === 'Incompletos' && <p className="mt-1 text-[10px] leading-4 text-muted-foreground">Sin foto o precio</p>}
                                        </article>
                                    ))}
                                </section>

                                <section>
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                        <h2 className="text-lg font-bold">Productos recientes</h2>
                                        <button type="button" onClick={() => setActiveTab('productos')} className="min-h-11 px-2 text-sm font-semibold text-primary">Ver todos</button>
                                    </div>
                                    {dashboardLoading ? (
                                        <p role="status" className="rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground">Cargando productos…</p>
                                    ) : recentProducts.length ? (
                                        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
                                            {recentProducts.map(product => (
                                                <article key={product.id} className="flex items-center gap-3 p-3">
                                                    {product.image ? <img src={product.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-muted object-cover" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Package size={22} /></div>}
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="truncate text-sm font-semibold">{product.title}</h3>
                                                        <p className="mt-1 text-sm text-muted-foreground">{product.price === null ? 'Sin precio' : formatProductPrice(product.price)}</p>
                                                    </div>
                                                    <button type="button" onClick={() => openProductEditor(product)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border" aria-label={`Editar ${product.title}`}><Pencil size={17} /></button>
                                                </article>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="rounded-xl border border-dashed border-border bg-background p-5 text-sm text-muted-foreground">Aún no hay productos. Agrega el primero para comenzar.</p>
                                    )}
                                    {dashboardProducts.some(product => product.createdAt === null) && <p className="mt-2 text-xs text-muted-foreground">Los productos anteriores sin fecha aparecen después de los nuevos.</p>}
                                </section>

                                <aside className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                                    <p className="text-sm font-semibold text-emerald-950">Un tip para vender más</p>
                                    <p className="mt-1 text-sm leading-5 text-emerald-900">Comparte tu link en WhatsApp para vender más.</p>
                                </aside>
                            </div>
                        )}

                        {activeTab === 'productos' && (
                            <section className="grid gap-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-bold">Productos</h2>
                                        <p className="mt-1 text-sm text-muted-foreground">{dashboardProducts.length} publicados</p>
                                    </div>
                                    <button type="button" onClick={() => openProductEditor()} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700"><Plus size={18} /> Agregar</button>
                                </div>

                                {editorOpen && (
                                    <section id="product-editor" className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-6">
                                        <div className="mb-5 flex items-center justify-between gap-3">
                                            <div>
                                                <h3 className="text-lg font-bold">{editingProductId ? 'Editar producto' : 'Nuevo producto'}</h3>
                                                {user.email && <p className="mt-1 text-xs text-muted-foreground">Sesión: {user.email}</p>}
                                            </div>
                                            <button type="button" onClick={() => { setEditorOpen(false); resetProductForm(); }} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold"><ArrowLeft size={17} /> Volver</button>
                                        </div>
                                        <form className="grid gap-4" onSubmit={saveProduct}>
                                            <label className="grid gap-2 text-sm font-medium">Nombre del producto
                                                <input required value={title} onChange={event => setTitle(event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3" />
                                            </label>
                                            <label className="grid gap-2 text-sm font-medium">Descripción
                                                <textarea value={description} onChange={event => setDescription(event.target.value)} rows={4} className="rounded-lg border border-border bg-background p-3" />
                                            </label>
                                            <label className="grid gap-2 text-sm font-medium">Precio en pesos
                                                <input required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3" />
                                            </label>
                                            <label className="grid gap-2 text-sm font-medium">Categoría
                                                <select value={category} onChange={event => {
                                                    setCategory(event.target.value);
                                                    setCategoryError('');
                                                    setCategoryMessage('');
                                                }} className="h-12 rounded-lg border border-border bg-background px-3">
                                                    {[...CATEGORIES, ...customCategories].map(item => <option key={item} value={item}>{item}</option>)}
                                                    <option value={OTHER_CATEGORY}>Otros</option>
                                                </select>
                                            </label>
                                            {category === OTHER_CATEGORY && (
                                                <div className="grid gap-3 rounded-lg border border-border p-4">
                                                    <label className="grid gap-2 text-sm">Nombre de la nueva categoría
                                                        <input value={newCategoryName} onChange={event => setNewCategoryName(event.target.value)} maxLength={40} placeholder="Ejemplo: Hogar" className="h-12 rounded-lg border border-border bg-background px-3" />
                                                    </label>
                                                    <p className="text-xs text-muted-foreground">Crear la categoría no guardará ni creará un producto.</p>
                                                    <button type="button" className="outline-button w-full sm:w-fit" onClick={createCategory} disabled={isCreatingCategory}>
                                                        {isCreatingCategory ? <LoaderCircle size={16} className="animate-spin" /> : null}
                                                        {isCreatingCategory ? 'Creando categoría…' : 'Crear categoría'}
                                                    </button>
                                                </div>
                                            )}
                                            {categoryError && <p role="alert" className="text-sm text-destructive">{categoryError}</p>}
                                            {categoryMessage && <p role="status" className="text-sm text-primary">{categoryMessage}</p>}
                                            <label className="grid gap-2 text-sm font-medium">Foto del producto (opcional)
                                                <input type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="https://..." className="h-12 rounded-lg border border-border bg-background px-3" />
                                                <span className="text-xs font-normal text-muted-foreground">Pega un enlace público o elige una foto desde tu teléfono.</span>
                                            </label>
                                            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelection} className="sr-only" />
                                            <div className="flex flex-wrap items-center gap-3">
                                                <button type="button" className="outline-button w-full sm:w-fit" onClick={() => imageInputRef.current?.click()} disabled={isUploadingImage || isSaving}>
                                                    {isUploadingImage ? <LoaderCircle size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                                                    {isUploadingImage ? 'Subiendo foto…' : 'Subir foto'}
                                                </button>
                                                {imageUrl.trim() && <img src={imageUrl.trim()} alt={`Vista previa de ${title.trim() || 'la foto del producto'}`} className="h-20 w-20 rounded-lg border border-border object-cover" />}
                                            </div>
                                            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                                            {message && <p role="status" className="text-sm text-primary">{message}</p>}
                                            <button type="submit" className="primary-button w-full" disabled={isSaving || isUploadingImage}>
                                                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <PackageCheck size={17} />}
                                                {isSaving ? 'Guardando…' : editingProductId ? 'Guardar cambios' : 'Guardar producto'}
                                            </button>
                                        </form>
                                    </section>
                                )}

                                {dashboardLoading ? (
                                    <p role="status" className="rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground">Cargando productos…</p>
                                ) : dashboardProducts.length ? (
                                    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
                                        {dashboardProducts.map(product => (
                                            <article key={product.id} className="flex items-center gap-3 p-3">
                                                {product.image ? <img src={product.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-muted object-cover" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Package size={22} /></div>}
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="truncate text-sm font-semibold">{product.title}</h3>
                                                    <p className="mt-1 text-xs text-muted-foreground">{product.price === null ? 'Sin precio' : formatProductPrice(product.price)}{product.category ? ` · ${product.category}` : ''}</p>
                                                </div>
                                                <button type="button" onClick={() => openProductEditor(product)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border" aria-label={`Editar ${product.title}`}><Pencil size={17} /></button>
                                            </article>
                                        ))}
                                    </div>
                                ) : !editorOpen ? (
                                    <p className="rounded-xl border border-dashed border-border bg-background p-5 text-sm text-muted-foreground">Aún no hay productos.</p>
                                ) : null}
                            </section>
                        )}

                        {activeTab === 'ventas' && (
                            <section className="rounded-2xl border border-border bg-background p-6 text-center sm:p-10">
                                <ShoppingBag size={30} className="mx-auto mb-4 text-muted-foreground" />
                                <h2 className="text-xl font-bold">Ventas</h2>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">Todavía no hay pedidos registrados. Cuando conectemos los pedidos, aparecerán aquí.</p>
                            </section>
                        )}

                        {activeTab === 'ajustes' && (
                            <section className="grid gap-4">
                                <h2 className="text-xl font-bold">Ajustes</h2>
                                <StoreSettingsPanel userEmail={user.email ?? ''} onSignOut={() => signOut(auth)} />
                                <p className="text-center text-xs text-muted-foreground">Las demás opciones de la tienda estarán aquí en el Paso 2.</p>
                            </section>
                        )}
                    </>
                )}
            </div>

            {isAdmin && (
                <nav aria-label="Navegación de administración" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur [padding-bottom:calc(0.5rem+env(safe-area-inset-bottom))]">
                    <div className="mx-auto grid max-w-xl grid-cols-4">
                        {([
                            { id: 'inicio', label: 'Inicio', Icon: Home },
                            { id: 'productos', label: 'Productos', Icon: Package },
                            { id: 'ventas', label: 'Ventas', Icon: ShoppingBag },
                            { id: 'ajustes', label: 'Ajustes', Icon: Settings },
                        ] as const).map(({ id, label, Icon }) => (
                            <button key={id} type="button" onClick={() => {
                                setActiveTab(id);
                                if (id !== 'productos') setEditorOpen(false);
                                setClipboardMessage('');
                            }} aria-current={activeTab === id ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${activeTab === id ? 'text-primary' : 'text-muted-foreground'}`}>
                                <Icon size={20} strokeWidth={activeTab === id ? 2.5 : 1.8} />
                                {label}
                            </button>
                        ))}
                    </div>
                </nav>
            )}
        </main>
    );
}

function formatProductPrice(price: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(price);
}
