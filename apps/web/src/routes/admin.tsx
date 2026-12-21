import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Timestamp, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, BadgeCheck, Bell, Check, ChevronDown, Copy, Eye, EyeOff, Home, ImagePlus, LogIn, LogOut, LoaderCircle, Menu, Minus, Package, PackageCheck, Pencil, Play, Plus, Settings, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { uploadImageToCloudinary, uploadFileToCloudinary, checkVideoDuration } from '@/lib/cloudinary';
import { CATEGORIES } from '@/constants/store';
import { StoreSettingsPanel } from '@/components/admin/store-settings';
import { StoreVisualEditor } from '@/components/admin/store-visual-editor';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { trackedProductUnits } from '@/api/ecommerce-api';
import { PromotionManager } from '@/components/admin/promotion-manager';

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
    stockAvailable: number | null;
    createdAt: number | null;
};

type GalleryItem = {
    id: string;
    url: string;
    type: 'image' | 'video';
    isPrimary: boolean;
    file?: File;
    isUploading?: boolean;
};

type AdminTab = 'inicio' | 'productos' | 'tienda' | 'ventas' | 'ajustes';
type ProductSection = 'productos' | 'combos' | 'ofertas';
type SettingsSection = 'principal' | 'imagen' | 'apariencia' | 'cuenta';
type StoreOrderProduct = {
    productId: string;
    name: string;
    quantity: number;
    price: number;
    comboItems?: { productId: string; name: string; quantity: number }[];
};
type StoreOrder = {
    id: string;
    folio: string;
    products: StoreOrderProduct[];
    subtotal: number;
    shipping: number | null;
    total: number | null;
    status: string;
    source: string;
    createdAt: number | null;
};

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

function firstImageUrl(data: Record<string, unknown>): string {
    const images = data.images;
    if (Array.isArray(images)) {
        for (const item of images) {
            const url = typeof item === 'string' ? item.trim() : isRecord(item) ? firstString(item, ['url', 'image_url']) : '';
            const type = isRecord(item) ? firstString(item, ['type']) : '';
            if (url && type !== 'video') return url;
        }
    }
    return firstString(data, ['image', 'image_url', 'imagen']);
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
        image: firstImageUrl(data),
        category: firstString(data, ['category', 'categoria']),
        stockAvailable: trackedProductUnits(data),
        createdAt: productTimestamp(data.createdAt),
    };
}

function productUpdatePatch(product: AdminProduct, fields: {
    title: string;
    description: string;
    price: number;
    image: string;
    category: string;
    stockAvailable: number | null;
    images?: { url: string; order: number; type: string }[];
}): Record<string, unknown> {
    const data = product.data;
    const existingKey = (keys: string[], fallback: string) => keys.find(key => key in data) ?? fallback;
    const priceKey = existingKey(['price_in_cents', 'price', 'precio'], 'price');
    const inventory = isRecord(data.inventory) ? data.inventory : {};

    return {
        [existingKey(['title', 'name', 'nombre'], 'title')]: fields.title,
        [existingKey(['description', 'descripcion'], 'description')]: fields.description,
        [priceKey]: priceKey === 'price_in_cents' ? Math.round(fields.price * 100) : fields.price,
        [existingKey(['image', 'image_url', 'imagen'], 'image')]: fields.image,
        [existingKey(['category', 'categoria'], 'category')]: fields.category,
        ...(fields.images ? { images: fields.images } : {}),
        ...(fields.stockAvailable === null ? {} : {
            inventory: { ...inventory, unitsAvailable: fields.stockAvailable },
        }),
    };
}

function toStoreOrder(id: string, value: unknown): StoreOrder {
    const data = isRecord(value) ? value : {};
    const products = Array.isArray(data.productos) ? data.productos.flatMap(value => {
        const product = isRecord(value) ? value : {};
        const productId = firstString(product, ['productoId', 'productId']);
        const name = firstString(product, ['nombre', 'name']);
        const quantity = finiteNumber(product.cantidad ?? product.quantity);
        const price = finiteNumber(product.precio ?? product.price);
        const comboItems = Array.isArray(product.comboProductos) ? product.comboProductos.flatMap(item => {
            const comboItem = isRecord(item) ? item : {};
            const comboProductId = firstString(comboItem, ['productoId', 'productId']);
            const comboName = firstString(comboItem, ['nombre', 'name']);
            const comboQuantity = finiteNumber(comboItem.cantidad ?? comboItem.quantity);
            return comboProductId && comboName && comboQuantity !== null && Number.isInteger(comboQuantity) && comboQuantity > 0
                ? [{ productId: comboProductId, name: comboName, quantity: comboQuantity }]
                : [];
        }) : [];
        return productId && name && quantity !== null && Number.isInteger(quantity) && quantity > 0 && price !== null && price >= 0
            ? [{ productId, name, quantity, price, ...(comboItems.length ? { comboItems } : {}) }]
            : [];
    }) : [];

    return {
        id,
        folio: firstString(data, ['folio']) || id,
        products,
        subtotal: finiteNumber(data.subtotal) ?? 0,
        shipping: finiteNumber(data.envio),
        total: finiteNumber(data.total),
        status: firstString(data, ['estado']),
        source: firstString(data, ['origen']),
        createdAt: productTimestamp(data.fecha),
    };
}

function formatOrderDate(timestamp: number | null): string {
    if (timestamp === null) return 'Fecha no disponible';
    const parts = new Intl.DateTimeFormat('es-MX', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).formatToParts(new Date(timestamp));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value ?? '';
    const dayPeriod = part('dayPeriod').replace(/\./g, '').replace(/\s/g, '').toLowerCase();
    return `${part('day')} ${part('month').replace('.', '')}, ${part('hour')}:${part('minute')} ${dayPeriod}`;
}

function playOrderNotification() {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([140, 70, 140]);
    }
    if (typeof window === 'undefined' || !('AudioContext' in window)) return;

    let context: AudioContext;
    try {
        context = new window.AudioContext();
    } catch (error) {
        console.warn('No se pudo iniciar el sonido de pedido nuevo:', error);
        return;
    }

    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.frequency.value = 880;
    volume.gain.value = 0.12;
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.onended = () => { void context.close(); };
    void context.resume().then(() => {
        oscillator.start();
        oscillator.stop(context.currentTime + 0.2);
    }).catch(error => {
        console.warn('No se pudo reproducir el sonido de pedido nuevo:', error);
        void context.close();
    });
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
    const { settings, paletteLoading } = useStoreSettings();
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
    const [activeTab, setActiveTab] = useState<AdminTab>('inicio');
    const [productSection, setProductSection] = useState<ProductSection>('productos');
    const [settingsSection, setSettingsSection] = useState<SettingsSection>('principal');
    const [productMenuOpen, setProductMenuOpen] = useState(false);
    const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
    const [updatingOutOfStock, setUpdatingOutOfStock] = useState(false);
    const [storeEditorDirty, setStoreEditorDirty] = useState(false);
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
    const [stockUnits, setStockUnits] = useState<number | null>(1);
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [customCategories, setCustomCategories] = useState<string[]>([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const [categoryError, setCategoryError] = useState('');
    const [categoryMessage, setCategoryMessage] = useState('');
    const [gallery, setGallery] = useState<GalleryItem[]>([]);
    const [isUploadingGallery, setIsUploadingGallery] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [formError, setFormError] = useState('');
    const [filterCategory, setFilterCategory] = useState<string | null>(null);
    const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
    const [clipboardMessage, setClipboardMessage] = useState('');
    const [orders, setOrders] = useState<StoreOrder[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [ordersError, setOrdersError] = useState('');
    const [orderActionError, setOrderActionError] = useState('');
    const [resolvingOrderId, setResolvingOrderId] = useState<string | null>(null);
    const [alertedOrderId, setAlertedOrderId] = useState<string | null>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const categoryMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (categoryMenuOpen && categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
                setCategoryMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [categoryMenuOpen]);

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
        if (!isAdmin) {
            setOrders([]);
            setOrdersLoading(false);
            return;
        }

        setOrdersLoading(true);
        setOrdersError('');
        let hasServerBaseline = false;
        const unsubscribe = onSnapshot(
            collection(db, 'pedidos'),
            { includeMetadataChanges: true },
            snapshot => {
                const nextOrders = snapshot.docs
                    .map(orderDoc => toStoreOrder(orderDoc.id, orderDoc.data()))
                    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
                const pendingIds = new Set(nextOrders.filter(order => order.status === 'pendiente').map(order => order.id));
                setOrders(nextOrders);
                setOrdersLoading(false);
                setAlertedOrderId(current => current && pendingIds.has(current) ? current : null);

                if (snapshot.metadata.fromCache) return;
                if (!hasServerBaseline) {
                    hasServerBaseline = true;
                    return;
                }

                const newlyCreated = snapshot.docChanges().find(change => (
                    change.type === 'added' && change.doc.data().estado === 'pendiente'
                ));
                if (newlyCreated) {
                    setAlertedOrderId(newlyCreated.doc.id);
                    playOrderNotification();
                }
            },
            error => {
                setOrdersError(error instanceof Error ? error.message : 'No se pudieron sincronizar los pedidos.');
                setOrdersLoading(false);
            },
        );

        return () => unsubscribe();
    }, [isAdmin]);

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
        setStockUnits(1);
        setCategory(CATEGORIES[0]);
        setGallery([]);
        setNewCategoryName('');
        setCategoryError('');
        setCategoryMessage('');
        setFormError('');
        setMessage('');
    }

    function openProductEditor(product?: AdminProduct) {
        setActiveTab('productos');
        setProductSection('productos');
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
        setStockUnits(product.stockAvailable);
        setCategory(product.category || CATEGORIES[0]);
        const existingImages: GalleryItem[] = [];
        if (product.image) {
            existingImages.push({
                id: `main-${product.id}`,
                url: product.image,
                type: 'image',
                isPrimary: true,
            });
        }
        (product.data.images as { url: string; order: number; type?: string }[] ?? []).forEach((img, index) => {
            if (product.image && img.url === product.image) return;
            existingImages.push({
                id: `img-${index}-${product.id}`,
                url: img.url,
                type: (img.type as 'image' | 'video') ?? 'image',
                isPrimary: false,
            });
        });
        setGallery(existingImages);
        if (product.category) {
            setCustomCategories(current => uniqueCategoryNames([...current, product.category])
                .filter(name => !CATEGORIES.some(item => normalizeCategoryName(item) === normalizeCategoryName(name))));
        }
    }

    async function toggleOutOfStockVisibility() {
        setUpdatingOutOfStock(true);
        setDashboardError('');
        try {
            const configRef = doc(db, 'settings', 'store-config');
            const configSnapshot = await getDoc(configRef);
            if (configSnapshot.exists()) {
                await updateDoc(configRef, { 'catalog.showOutOfStock': !settings.catalog.showOutOfStock });
            } else {
                await setDoc(configRef, {
                    ...settings,
                    catalog: { showOutOfStock: !settings.catalog.showOutOfStock },
                }, { merge: true });
            }
        } catch (error) {
            setDashboardError(error instanceof Error ? error.message : 'No se pudo guardar la preferencia de productos agotados.');
        } finally {
            setUpdatingOutOfStock(false);
        }
    }

    async function deleteProduct(product: AdminProduct) {
        if (!window.confirm(`¿Eliminar "${product.title}"? Esta acción no se puede deshacer.`)) return;
        setDashboardError('');
        try {
            await deleteDoc(doc(db, 'products', product.id));
            setRefreshKey(current => current + 1);
        } catch (error) {
            setDashboardError(error instanceof Error ? error.message : 'No se pudo eliminar el producto.');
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

    async function handleGallerySelection(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = '';
        if (!files.length) return;

        setMessage('');
        setFormError('');
        setIsUploadingGallery(true);

        try {
            const wasEmpty = gallery.length === 0;
            const currentPhotos = gallery.filter(item => item.type === 'image').length;
            const currentVideos = gallery.filter(item => item.type === 'video').length;

            let nextPhotos = currentPhotos;
            let nextVideos = currentVideos;
            const newItems: GalleryItem[] = [];

            for (const file of files) {
                if (file.type.startsWith('image/')) {
                    if (nextPhotos >= 10) {
                        setFormError('Máximo 10 fotos por producto.');
                        continue;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                        setFormError('Cada foto debe pesar menos de 5 MB.');
                        continue;
                    }
                    nextPhotos++;
                } else if (file.type.startsWith('video/')) {
                    if (nextVideos >= 2) {
                        setFormError('Máximo 2 videos por producto.');
                        continue;
                    }
                    if (file.size > 25 * 1024 * 1024) {
                        setFormError('Cada video debe pesar menos de 25 MB.');
                        continue;
                    }
                    try {
                        const duration = await checkVideoDuration(file);
                        if (duration > 30) {
                            setFormError(`El video dura ${Math.round(duration)} segundos. Máximo 30 segundos.`);
                            continue;
                        }
                    } catch {
                        setFormError('No se pudo leer la duración del video.');
                        continue;
                    }
                    nextVideos++;
                } else {
                    setFormError('Solo se permiten imágenes y videos.');
                    continue;
                }

                newItems.push({
                    id: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                    url: URL.createObjectURL(file),
                    type: file.type.startsWith('image/') ? 'image' : 'video',
                    isPrimary: false,
                    file,
                });
            }

            setGallery(current => [...current, ...newItems]);

            if (wasEmpty && newItems.length > 0) {
                setGallery(current => {
                    if (current.length === 0) return current;
                    return current.map((item, index) => ({
                        ...item,
                        isPrimary: index === 0 && item.type === 'image',
                    }));
                });
            }
        } catch (error) {
            setFormError(error instanceof Error ? error.message : 'No se pudo procesar la selección.');
        } finally {
            setIsUploadingGallery(false);
        }
    }

    function removeGalleryItem(itemId: string) {
        setGallery(current => current.filter(item => item.id !== itemId));
    }

    function setPrimaryGalleryItem(itemId: string) {
        setGallery(current =>
            current.map(item => ({
                ...item,
                isPrimary: item.id === itemId && item.type === 'image',
            })),
        );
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

        setIsSaving(true);
        try {
            const primaryItem = gallery.find(item => item.isPrimary);
            const mainImage = primaryItem?.url ?? '';

            const uploadPromises = gallery
                .filter(item => item.file)
                .map(async (item) => {
                    const result = await uploadFileToCloudinary(item.file);
                    return { itemId: item.id, url: result.url, type: result.type as 'image' | 'video' };
                });

            const uploadResults = await Promise.all(uploadPromises);
            const uploadMap = new Map(uploadResults.map(r => [r.itemId, r]));

            const finalGallery = gallery.map((item, index) => {
                const uploaded = uploadMap.get(item.id);
                if (uploaded && item.file) {
                    return { url: uploaded.url, order: index, type: uploaded.type };
                }
                return { url: item.url, order: index, type: item.type };
            });

            const finalMainImage = primaryItem ? (uploadMap.get(primaryItem.id)?.url ?? primaryItem.url) : '';

            if (editingProductId) {
                const product = dashboardProducts.find(item => item.id === editingProductId);
                if (!product) throw new Error('No encontramos el producto que intentas editar. Recarga la lista e inténtalo de nuevo.');
                await updateDoc(doc(db, 'products', editingProductId), productUpdatePatch(product, {
                    title: title.trim(),
                    description: description.trim(),
                    price: numericPrice,
                    image: finalMainImage,
                    category,
                    stockAvailable: stockUnits,
                    images: finalGallery,
                }));
                setMessage('Producto actualizado.');
            } else {
                const productRef = doc(collection(db, 'products'));
                await setDoc(productRef, {
                    title: title.trim(),
                    description: description.trim(),
                    price: numericPrice,
                    image: finalMainImage,
                    category,
                    images: finalGallery,
                    inventory: { unitsAvailable: stockUnits ?? 1 },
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

    async function resolveOrder(order: StoreOrder, nextStatus: 'aceptado' | 'rechazado') {
        setOrderActionError('');
        setResolvingOrderId(order.id);
        try {
            await runTransaction(db, async transaction => {
                const orderRef = doc(db, 'pedidos', order.id);
                const orderSnapshot = await transaction.get(orderRef);
                if (!orderSnapshot.exists()) throw new Error('El pedido ya no existe.');
                const currentOrder = toStoreOrder(orderSnapshot.id, orderSnapshot.data());
                if (currentOrder.status !== 'pendiente') throw new Error('Este pedido ya fue atendido.');

                if (nextStatus === 'rechazado') {
                    transaction.update(orderRef, { estado: 'rechazado' });
                    return;
                }

                if (!currentOrder.products.length) throw new Error('El pedido no contiene productos válidos.');
                const requiredUnits = new Map<string, { name: string; quantity: number }>();
                for (const product of currentOrder.products) {
                    const components = product.comboItems?.length
                        ? product.comboItems.map(item => ({ ...item, quantity: item.quantity * product.quantity }))
                        : [{ productId: product.productId, name: product.name, quantity: product.quantity }];
                    for (const component of components) {
                        const existing = requiredUnits.get(component.productId);
                        requiredUnits.set(component.productId, {
                            name: component.name,
                            quantity: (existing?.quantity ?? 0) + component.quantity,
                        });
                    }
                }

                const requestedProducts = [...requiredUnits];
                const productReferences = requestedProducts.map(([productId]) => doc(db, 'products', productId));
                const productSnapshots = await Promise.all(productReferences.map(reference => transaction.get(reference)));
                const stockUpdates: { reference: typeof productReferences[number]; inventory: Record<string, unknown>; units: number }[] = [];

                productSnapshots.forEach((productSnapshot, index) => {
                    const required = requestedProducts[index]?.[1];
                    const reference = productReferences[index];
                    if (!required || !reference) throw new Error('No pudimos comprobar todas las existencias del pedido.');
                    if (!productSnapshot.exists()) throw new Error(`No encontramos el producto "${required.name}".`);
                    const data = productSnapshot.data();
                    const available = trackedProductUnits(data);
                    if (available === null) return;
                    if (available < required.quantity) {
                        throw new Error(`No hay suficientes unidades de "${required.name}": quedan ${available}. No se descontó el pedido.`);
                    }
                    stockUpdates.push({
                        reference,
                        inventory: isRecord(data.inventory) ? data.inventory : {},
                        units: available - required.quantity,
                    });
                });

                for (const stockUpdate of stockUpdates) {
                    transaction.update(stockUpdate.reference, {
                        inventory: { ...stockUpdate.inventory, unitsAvailable: stockUpdate.units },
                    });
                }
                transaction.update(orderRef, { estado: 'aceptado' });
            });
            if (nextStatus === 'aceptado') setRefreshKey(current => current + 1);
        } catch (error) {
            setOrderActionError(error instanceof Error ? error.message : 'No se pudo actualizar el pedido.');
        } finally {
            setResolvingOrderId(null);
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
    const pendingOrders = orders.filter(order => order.status === 'pendiente');
    const salesOrders = orders.filter(order => order.status === 'aceptado' || order.status === 'rechazado');
    const totalSales = orders
        .filter(order => order.status === 'aceptado')
        .reduce((total, order) => total + (order.total ?? 0), 0);
    const alertedOrder = orders.find(order => order.id === alertedOrderId && order.status === 'pendiente');

    return (
        <main className="min-h-[100dvh] bg-muted/30 pb-24">
            <div className={`mx-auto w-full pb-8 ${activeTab === 'tienda' ? 'max-w-7xl px-2 pt-16 sm:px-4' : 'max-w-3xl px-4 pt-6 sm:px-6'}`}>
                {!ADMIN_EMAIL ? (
                    <p role="alert" className="rounded-xl border border-destructive/40 bg-background p-4 text-sm">
                        Falta configurar VITE_ADMIN_EMAIL antes de compilar la aplicación.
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
                            <div className="flex min-w-0 items-center gap-3">
                                {settings.store.logoUrl ? (
                                    <img src={settings.store.logoUrl} alt={`Logo de ${settings.store.name}`} className="h-12 w-12 shrink-0 rounded-xl border border-border object-cover" />
                                ) : (
                                    <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{settings.store.name.charAt(0).toLocaleUpperCase()}</span>
                                )}
                                <div className="min-w-0">
                                    <p className="eyebrow mb-1 truncate text-muted-foreground">{settings.store.name.toLocaleUpperCase()}</p>
                                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hola, {adminName}</h1>
                                </div>
                            </div>
                            <div className="relative flex shrink-0 items-center gap-2">
                                {activeTab === 'productos' && <>
                                    <button type="button" aria-label={settings.catalog.showOutOfStock ? 'Ocultar productos agotados en la tienda' : 'Mostrar productos agotados en la tienda'} aria-pressed={settings.catalog.showOutOfStock} disabled={updatingOutOfStock} title={settings.catalog.showOutOfStock ? 'Los agotados se muestran en la tienda' : 'Los agotados se ocultan en la tienda'} onClick={() => void toggleOutOfStockVisibility()} className={`flex h-11 w-11 items-center justify-center rounded-xl border ${settings.catalog.showOutOfStock ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-border bg-background text-muted-foreground'} disabled:opacity-50`}>
                                        {settings.catalog.showOutOfStock ? <Eye size={19} /> : <EyeOff size={19} />}
                                    </button>
                                    <button type="button" aria-label="Menú de Productos" aria-expanded={productMenuOpen} onClick={() => { setProductMenuOpen(open => !open); setSettingsMenuOpen(false); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background"><Menu size={20} /></button>
                                    {productMenuOpen && <div className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-border bg-background p-1.5 shadow-xl" role="menu">
                                        {([
                                            ['productos', 'Productos'],
                                            ['combos', 'Combos'],
                                            ['ofertas', 'Ofertas'],
                                        ] as const).map(([id, label]) => <button key={id} type="button" role="menuitemradio" aria-checked={productSection === id} onClick={() => { setProductSection(id); setEditorOpen(false); setProductMenuOpen(false); }} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-muted">{label}{productSection === id && <Check size={16} className="text-primary" />}</button>)}
                                    </div>}
                                </>}
                                {activeTab === 'ajustes' && <>
                                    <button type="button" aria-label="Menú de Ajustes" aria-expanded={settingsMenuOpen} onClick={() => { setSettingsMenuOpen(open => !open); setProductMenuOpen(false); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background"><Menu size={20} /></button>
                                    {settingsMenuOpen && <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-border bg-background p-1.5 shadow-xl" role="menu">
                                        {([
                                            ['imagen', 'Imagen de la tienda'],
                                            ['apariencia', 'Apariencia'],
                                            ['cuenta', 'Cuenta'],
                                        ] as const).map(([id, label]) => <button key={id} type="button" role="menuitemradio" aria-checked={settingsSection === id} onClick={() => { setSettingsSection(id); setSettingsMenuOpen(false); }} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-muted">{label}{settingsSection === id && <Check size={16} className="text-primary" />}</button>)}
                                    </div>}
                                </>}
                            </div>
                        </header>

                        {activeTab !== 'tienda' && message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
                        {activeTab !== 'tienda' && clipboardMessage && <p role="status" className="mb-4 rounded-lg border border-border bg-background p-3 text-sm">{clipboardMessage}</p>}
                        {activeTab !== 'tienda' && dashboardError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-background p-4 text-sm">{dashboardError}</div>}
                        {activeTab !== 'tienda' && ordersError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-background p-4 text-sm">No se pudieron cargar los pedidos: {ordersError}</div>}
                        {activeTab !== 'tienda' && orderActionError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-background p-4 text-sm">{orderActionError}</div>}

                        {activeTab !== 'tienda' && alertedOrder && (
                            <div role="alert" aria-live="assertive" className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-background p-3 shadow-xl sm:px-5">
                                <p className="flex min-w-0 items-center gap-2 text-sm font-semibold"><Bell size={18} className="shrink-0 text-emerald-600" /><span className="truncate">Pedido pendiente, Folio: {alertedOrder.folio}</span></p>
                                <button type="button" className="min-h-10 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground" onClick={() => document.getElementById('pending-orders')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Ver</button>
                            </div>
                        )}

                        {activeTab !== 'tienda' && pendingOrders.length > 0 && (
                            <section id="pending-orders" className="mb-6 scroll-mt-4 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 sm:p-5">
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold text-amber-950">Pedidos por confirmar ({pendingOrders.length})</h2>
                                        <p className="mt-1 text-xs text-amber-900">Confirma cada pedido para actualizar las existencias.</p>
                                    </div>
                                    {ordersLoading && <LoaderCircle size={18} className="animate-spin text-amber-800" />}
                                </div>
                                <div className="grid gap-3">
                                    {pendingOrders.map(order => (
                                        <article key={order.id} className="rounded-xl border border-amber-200 bg-background p-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <strong className="text-sm font-bold">{order.folio}</strong>
                                                <time className="shrink-0 text-[10px] text-muted-foreground">{formatOrderDate(order.createdAt)}</time>
                                            </div>
                                            <ul className="mt-3 grid gap-1 text-sm">
                                                {order.products.map((product, index) => <li key={`${product.productId}-${index}`}><span>{product.quantity} × {product.name}</span>{product.comboItems?.length ? <ul className="ml-4 mt-1 text-xs text-muted-foreground">{product.comboItems.map(item => <li key={`${item.productId}-${item.name}`}>· {item.quantity * product.quantity} × {item.name}</li>)}</ul> : null}</li>)}
                                            </ul>
                                            <p className="mt-3 text-xl font-bold">{order.total === null ? 'Total por confirmar' : formatProductPrice(order.total)}</p>
                                            {order.shipping === null && <p className="mt-1 text-xs text-muted-foreground">Envío por confirmar</p>}
                                            <div className="mt-4 grid grid-cols-2 gap-2">
                                                <button type="button" className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-bold text-white disabled:opacity-50" disabled={resolvingOrderId === order.id} onClick={() => void resolveOrder(order, 'aceptado')}>
                                                    {resolvingOrderId === order.id ? <LoaderCircle size={16} className="animate-spin" /> : <BadgeCheck size={17} />} Aceptar
                                                </button>
                                                <button type="button" className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 text-sm font-bold text-white disabled:opacity-50" disabled={resolvingOrderId === order.id} onClick={() => void resolveOrder(order, 'rechazado')}>
                                                    {resolvingOrderId === order.id ? <LoaderCircle size={16} className="animate-spin" /> : <X size={17} />} Rechazar
                                                </button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}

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

                        {activeTab === 'productos' && productSection === 'productos' && (
                            <section className="grid gap-4">
                                {(() => {
                                    const allCategories = uniqueCategoryNames([...CATEGORIES, ...customCategories, ...dashboardProducts.map(p => p.category)]);
                                    const filteredProducts = filterCategory === null ? dashboardProducts : dashboardProducts.filter(p => p.category === filterCategory);
                                    const filterLabel = filterCategory === null ? 'Todas' : filterCategory;
                                    return (
                                        <>
                                            <div className="flex items-center justify-between gap-3">
                                                <div>
                                                    <h2 className="text-xl font-bold">Productos</h2>
                                                    <p className="mt-1 text-sm text-muted-foreground">{filteredProducts.length} publicados{filterCategory !== null ? ` · ${filteredProducts.length} de ${dashboardProducts.length}` : ''}</p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                     <div ref={categoryMenuRef} className="relative inline-block" onClick={e => e.stopPropagation()}>
                                                        <button type="button" onClick={() => setCategoryMenuOpen(open => !open)} className="flex h-11 w-32 items-center justify-between rounded-xl border border-border bg-background px-3 text-sm text-left hover:bg-muted focus:outline-none"><span>{filterLabel}</span><ChevronDown size={14} className="text-muted-foreground" /></button>
                                                        {categoryMenuOpen && <div className="absolute z-50 mt-1 w-32 rounded-xl border border-border bg-background shadow-lg py-2 animate-in fade-in slide-in-from-top-2 duration-200"><button type="button" onClick={() => { setFilterCategory(null); setCategoryMenuOpen(false); }} className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted {filterCategory === null ? 'bg-primary text-primary-foreground' : ''}"><span>Todas</span>{filterCategory === null && <Check size={14} />}</button>{allCategories.map(cat => <button key={cat} type="button" onClick={() => { setFilterCategory(cat); setCategoryMenuOpen(false); }} className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted {filterCategory === cat ? 'bg-primary text-primary-foreground' : ''}"><span>{cat}</span>{filterCategory === cat && <Check size={14} />}</button>)}</div>}
                                                    </div>
                                                    <button type="button" onClick={() => openProductEditor()} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700"><Plus size={18} /> Agregar</button>
                                                </div>
                                            </div>

                                            {filteredProducts.length === 0 && filterCategory !== null && <p className="text-sm text-muted-foreground">No hay productos en la categoría "{filterCategory}".</p>}
                                        </>
                                    );
                                })()}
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
                                            <div className="grid gap-2 text-sm font-medium">
                                                <span>Unidades disponibles</span>
                                                <div className="flex w-fit items-center rounded-lg border border-border bg-background">
                                                    <button type="button" aria-label="Restar una unidad" className="flex h-11 w-11 items-center justify-center disabled:opacity-40" disabled={stockUnits === null || stockUnits <= 0} onClick={() => setStockUnits(current => current === null ? null : Math.max(0, current - 1))}><Minus size={16} /></button>
                                                    {stockUnits === null ? (
                                                        <span aria-live="polite" className="min-w-20 px-3 text-center font-semibold">Sin límite</span>
                                                    ) : (
                                                        <input
                                                            aria-label="Unidades disponibles"
                                                            type="number"
                                                            min="0"
                                                            step="1"
                                                            inputMode="numeric"
                                                            value={stockUnits}
                                                            onFocus={event => event.currentTarget.select()}
                                                            onChange={event => {
                                                                const rawValue = event.currentTarget.value;
                                                                if (rawValue === '') return;
                                                                const value = Number(rawValue);
                                                                if (Number.isSafeInteger(value) && value >= 0) setStockUnits(value);
                                                            }}
                                                            className="h-11 w-20 border-0 bg-transparent px-2 text-center font-semibold outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                                                        />
                                                    )}
                                                    <button type="button" aria-label="Agregar una unidad" className="flex h-11 w-11 items-center justify-center" onClick={() => setStockUnits(current => current === null ? 1 : current + 1)}><Plus size={16} /></button>
                                                </div>
                                                <span className="text-xs font-normal text-muted-foreground">Los productos antiguos sin unidades registradas se consideran disponibles.</span>
                                            </div>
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
                                            <label className="grid gap-2 text-sm font-medium">Fotos y videos del producto
                                                <span className="text-xs font-normal text-muted-foreground">
                                                    Máximo 10 fotos (5 MB c/u) y 2 videos (25 MB, 30 s c/u)
                                                </span>
                                            </label>
                                            <input ref={galleryInputRef} type="file" accept="image/*,video/*" multiple onChange={handleGallerySelection} className="sr-only" />
                                            <div className="flex flex-wrap items-center gap-3">
                                                <button type="button" className="outline-button w-full sm:w-fit" onClick={() => galleryInputRef.current?.click()} disabled={isUploadingGallery || isSaving}>
                                                    {isUploadingGallery ? <LoaderCircle size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                                                    {isUploadingGallery ? 'Subiendo…' : 'Subir fotos y videos'}
                                                </button>
                                                {gallery.length > 0 && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {gallery.map((item, index) => (
                                                            <div key={item.id} className="relative flex flex-col items-center gap-1">
                                                                {item.type === 'video' ? (
                                                                    <video src={item.url} alt="" className="h-20 w-24 rounded-lg border border-border object-cover" muted />
                                                                ) : (
                                                                    <img src={item.url} alt="" className="h-20 w-24 rounded-lg border border-border object-cover" />
                                                                )}
                                                                {item.type === 'video' && <div className="absolute -top-2 -right-2 bg-background p-1 rounded-full"><Play size={10} /></div>}
                                                                {item.isPrimary && <span className="text-[10px] font-semibold text-primary">Principal</span>}
                                                                {!item.isPrimary && item.type === 'image' && (
                                                                    <button type="button" onClick={() => setPrimaryGalleryItem(item.id)} className="text-[10px] font-medium text-primary hover:underline" size="sm">Principal</button>
                                                                )}
                                                                <button type="button" onClick={() => removeGalleryItem(item.id)} className="absolute -top-2 -right-2 rounded-full bg-destructive/90 p-1 text-white hover:bg-destructive" aria-label="Eliminar"><X size={12} /></button>
                                                                <div className="text-[10px] text-muted-foreground truncate w-24">{index + 1}</div>
                                                            </div>
                                                        ))}
                                                        {gallery.filter(i => i.type === 'image').length >= 10 && gallery.filter(i => i.type === 'image').length > 0 &&
                                                            <span className="text-xs text-muted-foreground">Límite de fotos alcanzado</span>}
                                                        {gallery.filter(i => i.type === 'video').length >= 2 &&
                                                            <span className="text-xs text-muted-foreground">Límite de videos alcanzado</span>}
                                                    </div>
                                                )}
                                            </div>
                                            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                                            {message && <p role="status" className="text-sm text-primary">{message}</p>}
                                            <button type="submit" className="primary-button w-full" disabled={isSaving || isUploadingGallery}>
                                                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <PackageCheck size={17} />}
                                                {isSaving ? 'Guardando…' : editingProductId ? 'Guardar cambios' : 'Guardar producto'}
                                            </button>
                                        </form>
                                    </section>
                                )}

                                {dashboardLoading ? (
                                    <p role="status" className="rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground">Cargando productos…</p>
                                ) : filteredProducts.length ? (
                                    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
                                        {filteredProducts.map(product => (
                                            <article key={product.id} className="flex items-center gap-3 p-3">
                                                {product.image ? <img src={product.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-muted object-cover" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Package size={22} /></div>}
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="truncate text-sm font-semibold">{product.title}</h3>
                                                    <p className="mt-1 text-xs text-muted-foreground">{product.price === null ? 'Sin precio' : formatProductPrice(product.price)}{product.category ? ` · ${product.category}` : ''}</p>
                                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                                                        {product.stockAvailable === 0 && <span className="rounded-full bg-rose-100 px-2 py-1 font-semibold text-rose-800">Agotado</span>}
                                                        <span className={product.stockAvailable === 0 ? 'text-rose-700' : 'text-muted-foreground'}>{product.stockAvailable === null ? 'Unidades: sin límite' : `Unidades: ${product.stockAvailable}`}</span>
                                                    </div>
                                                </div>
                                                <button type="button" onClick={() => openProductEditor(product)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border" aria-label={`Editar ${product.title}`}><Pencil size={17} /></button>
                                                <button type="button" onClick={() => void deleteProduct(product)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-destructive" aria-label={`Eliminar ${product.title}`}><Trash2 size={17} /></button>
                                            </article>
                                        ))}
                                    </div>
                                ) : filterCategory === null && !editorOpen ? (
                                    <p className="rounded-xl border border-dashed border-border bg-background p-5 text-sm text-muted-foreground">Aún no hay productos.</p>
                                ) : null}
                            </section>
                        )}

                        {activeTab === 'productos' && productSection !== 'productos' && (
                            <PromotionManager
                                section={productSection}
                                categories={[...CATEGORIES, ...customCategories, ...dashboardProducts.map(product => product.category)]}
                            />
                        )}

                        {activeTab === 'ventas' && (
                            <section className="grid gap-4">
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                                    <p className="text-sm font-semibold text-emerald-900">Total vendido</p>
                                    <p className="mt-2 text-3xl font-bold text-emerald-950">{formatProductPrice(totalSales)}</p>
                                    <p className="mt-1 text-xs text-emerald-800">Suma únicamente pedidos aceptados.</p>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <h2 className="text-xl font-bold">Historial de pedidos</h2>
                                    {ordersLoading && <LoaderCircle size={18} className="animate-spin text-muted-foreground" />}
                                </div>
                                {salesOrders.length ? (
                                    <div className="grid gap-3">
                                        {salesOrders.map(order => (
                                            <article key={order.id} className={`rounded-xl border bg-background p-4 ${order.status === 'aceptado' ? 'border-emerald-200' : 'border-border'}`}>
                                                <div className="flex items-start justify-between gap-3">
                                                    <strong className="text-sm font-bold">{order.folio}</strong>
                                                    <time className="shrink-0 text-[10px] text-muted-foreground">{formatOrderDate(order.createdAt)}</time>
                                                </div>
                                                <ul className="mt-3 grid gap-1 text-sm">
                                                    {order.products.map((product, index) => <li key={`${product.productId}-${index}`}><span>{product.quantity} × {product.name}</span>{product.comboItems?.length ? <ul className="ml-4 mt-1 text-xs text-muted-foreground">{product.comboItems.map(item => <li key={`${item.productId}-${item.name}`}>· {item.quantity * product.quantity} × {item.name}</li>)}</ul> : null}</li>)}
                                                </ul>
                                                <div className="mt-3 flex items-center justify-between gap-3">
                                                    <p className="text-xl font-bold">{order.total === null ? 'Total por confirmar' : formatProductPrice(order.total)}</p>
                                                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${order.status === 'aceptado' ? 'bg-emerald-100 text-emerald-800' : 'bg-muted text-muted-foreground'}`}>
                                                        {order.status === 'aceptado' ? <BadgeCheck size={14} /> : <X size={14} />}
                                                        {order.status === 'aceptado' ? 'Aceptado' : 'Rechazado'}
                                                    </span>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                ) : ordersLoading ? (
                                    <p role="status" className="rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground">Cargando ventas…</p>
                                ) : (
                                    <p className="rounded-xl border border-dashed border-border bg-background p-5 text-sm text-muted-foreground">Todavía no hay pedidos aceptados o rechazados.</p>
                                )}
                            </section>
                        )}

                        {activeTab === 'ajustes' && (
                            <section className="grid gap-4">
                                <h2 className="text-xl font-bold">{settingsSection === 'principal' ? 'Ajustes' : `Ajustes / ${settingsSection === 'imagen' ? 'Imagen de la tienda' : settingsSection === 'apariencia' ? 'Apariencia' : 'Cuenta'}`}</h2>
                                {settingsSection === 'principal' && <div className="grid gap-4">
                                    <StoreSettingsPanel userEmail={user.email ?? ''} onSignOut={() => signOut(auth)} section="principal" onReturn={() => setSettingsSection('principal')} />
                                </div>}
                                {settingsSection !== 'principal' && <StoreSettingsPanel
                                    userEmail={user.email ?? ''}
                                    onSignOut={() => signOut(auth)}
                                    section={settingsSection}
                                    onReturn={() => setSettingsSection('principal')}
                                />}
                            </section>
                        )}

                        {activeTab === 'tienda' && (
                            <section aria-label="Editor visual de la tienda">
                                {paletteLoading ? (
                                    <p role="status" className="rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground">Cargando la tienda…</p>
                                ) : (
                                    <StoreVisualEditor settings={settings} onDirtyChange={setStoreEditorDirty} />
                                )}
                            </section>
                        )}
                    </>
                )}
            </div>

            {isAdmin && (
                <nav aria-label="Navegación de administración" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur [padding-bottom:calc(0.5rem+env(safe-area-inset-bottom))]">
                    <div className="mx-auto grid max-w-xl grid-cols-5">
                        {([
                            { id: 'inicio', label: 'Inicio', Icon: Home },
                            { id: 'productos', label: 'Productos', Icon: Package },
                            { id: 'tienda', label: 'Tienda', Icon: Store },
                            { id: 'ventas', label: 'Ventas', Icon: ShoppingBag },
                            { id: 'ajustes', label: 'Ajustes', Icon: Settings },
                        ] as const).map(({ id, label, Icon }) => (
                            <button key={id} type="button" onClick={() => {
                                if (activeTab === 'tienda' && id !== 'tienda' && storeEditorDirty && !window.confirm('Tienes cambios sin guardar. ¿Quieres salir y descartarlos?')) return;
                                if (activeTab === 'tienda' && id !== 'tienda') setStoreEditorDirty(false);
                                setActiveTab(id);
                                setProductMenuOpen(false);
                                setSettingsMenuOpen(false);
                                if (id !== 'productos') setEditorOpen(false);
                                setClipboardMessage('');
                            }} aria-current={activeTab === id ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${activeTab === id ? 'text-primary' : 'text-muted-foreground'}`}>
                                <span className="relative">
                                    <Icon size={20} strokeWidth={activeTab === id ? 2.5 : 1.8} />
                                    {id === 'ventas' && pendingOrders.length > 0 && <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">{pendingOrders.length}</span>}
                                </span>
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
