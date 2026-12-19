import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, collection, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { ImagePlus, LogIn, LogOut, LoaderCircle, PackageCheck } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { CATEGORIES } from '@/constants/store';
import { PaletteSettings } from '@/components/admin/palette-settings';

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase() ?? '';
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const OTHER_CATEGORY = '__create_category__';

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

async function uploadProductImage(file: File): Promise<string> {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
        throw new Error('Falta configurar Cloudinary en las variables de entorno de Netlify.');
    }
    if (!file.type.startsWith('image/')) {
        throw new Error('Elige un archivo de imagen.');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        throw new Error('La foto debe pesar menos de 10 MB.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`, {
        method: 'POST',
        body: formData,
    });

    let payload: unknown;
    try {
        payload = await response.json();
    } catch {
        throw new Error('Cloudinary respondió con un formato inesperado. Inténtalo de nuevo.');
    }
    if (typeof payload !== 'object' || payload === null) {
        throw new Error('Cloudinary respondió con un formato inesperado. Inténtalo de nuevo.');
    }

    const result = payload as Record<string, unknown>;
    if (!response.ok) {
        const uploadError = result.error;
        const errorMessage = typeof uploadError === 'object'
            && uploadError !== null
            && 'message' in uploadError
            && typeof uploadError.message === 'string'
            ? uploadError.message
            : 'No se pudo subir la foto a Cloudinary.';
        throw new Error(errorMessage);
    }
    if (typeof result.secure_url !== 'string') {
        throw new Error('Cloudinary no devolvió el enlace de la foto.');
    }

    return result.secure_url;
}

export default function AdminProducts() {
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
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

        const settingsRef = doc(db, 'settings', 'categories');
        Promise.all([
            getDoc(settingsRef),
            getDocs(collection(db, 'categories')),
        ])
            .then(async ([settingsSnapshot, legacySnapshot]) => {
                if (!isActive) return;

                const savedCategories = settingsSnapshot.exists() && Array.isArray(settingsSnapshot.data().categories)
                    ? settingsSnapshot.data().categories as unknown[]
                    : [];
                const legacyCategories = legacySnapshot.docs.map(categoryDoc => categoryDoc.data().name);
                const allCategories = uniqueCategoryNames([...CATEGORIES, ...savedCategories, ...legacyCategories]);

                if (!settingsSnapshot.exists() || JSON.stringify(settingsSnapshot.data().categories) !== JSON.stringify(allCategories)) {
                    await setDoc(settingsRef, { categories: allCategories }, { merge: true });
                }
                if (!isActive) return;

                setCustomCategories(allCategories.filter(name =>
                    !CATEGORIES.some(item => normalizeCategoryName(item) === normalizeCategoryName(name)),
                ));
            })
            .catch(error => {
                if (isActive) setCategoryError(error instanceof Error ? error.message : 'No se pudieron cargar las categorías.');
            });

        return () => {
            isActive = false;
        };
    }, [isAdmin]);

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
            setImageUrl(await uploadProductImage(file));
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
            const productRef = doc(collection(db, 'products'));
            await setDoc(productRef, {
                title: title.trim(),
                description: description.trim(),
                price: numericPrice,
                image,
                category,
            });

            setTitle('');
            setDescription('');
            setPrice('');
            setCategory(CATEGORIES[0]);
            setImageUrl('');
            setMessage('Producto guardado. Ya puede aparecer en la tienda.');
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

    return (
        <main className="site-width min-h-[65dvh] py-12">
            <div className="mx-auto max-w-2xl">
                <p className="eyebrow mb-3 text-primary">ADMINISTRACIÓN</p>
                <h1 className="section-title mb-3">Productos</h1>
                <p className="mb-8 text-sm text-muted-foreground">Agrega productos, elige su categoría y pega un enlace o sube una foto.</p>

                {!ADMIN_EMAIL ? (
                    <p role="alert" className="rounded-md border border-destructive/40 p-4 text-sm">
                        Falta configurar VITE_ADMIN_EMAIL en las variables de entorno de Netlify.
                    </p>
                ) : !authReady ? (
                    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle size={16} className="animate-spin" /> Comprobando sesión…</p>
                ) : authError ? (
                    <div className="rounded-md border border-destructive/40 p-4 text-sm" role="alert">{authError}</div>
                ) : !user ? (
                    <div className="rounded-lg border border-border p-6">
                        <p className="mb-5 text-sm">Inicia sesión con la cuenta Google autorizada para administrar esta tienda.</p>
                        <button type="button" className="primary-button" onClick={signIn}><LogIn size={16} /> Entrar con Google</button>
                    </div>
                ) : !isAdmin ? (
                    <div className="rounded-lg border border-border p-6">
                        <p className="mb-5 text-sm" role="alert">La cuenta {user.email || 'actual'} no está autorizada como administradora.</p>
                        <button type="button" className="outline-button" onClick={() => signOut(auth)}><LogOut size={16} /> Cerrar sesión</button>
                    </div>
                ) : (
                    <div className="grid gap-8">
                        <section className="rounded-lg border border-border p-6 md:p-8">
                            <div className="mb-6 flex items-center justify-between gap-4">
                                <p className="text-xs text-muted-foreground">Sesión: {user.email}</p>
                                <button type="button" className="outline-button" onClick={() => signOut(auth)}><LogOut size={15} /> Salir</button>
                            </div>
                            <form className="grid gap-5" onSubmit={saveProduct}>
                                <label className="grid gap-2 text-sm">Nombre del producto
                                    <input required value={title} onChange={event => setTitle(event.target.value)} className="h-12 rounded-md border border-border bg-background px-3" />
                                </label>
                                <label className="grid gap-2 text-sm">Descripción
                                    <textarea value={description} onChange={event => setDescription(event.target.value)} rows={4} className="rounded-md border border-border bg-background p-3" />
                                </label>
                                <label className="grid gap-2 text-sm">Precio en pesos
                                    <input required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} className="h-12 rounded-md border border-border bg-background px-3" />
                                </label>
                                <label className="grid gap-2 text-sm">Categoría
                                    <select value={category} onChange={event => {
                                        setCategory(event.target.value);
                                        setCategoryError('');
                                        setCategoryMessage('');
                                    }} className="h-12 rounded-md border border-border bg-background px-3">
                                        {[...CATEGORIES, ...customCategories].map(item => <option key={item} value={item}>{item}</option>)}
                                        <option value={OTHER_CATEGORY}>Otros</option>
                                    </select>
                                </label>
                                {category === OTHER_CATEGORY && (
                                    <div className="grid gap-3 rounded-md border border-border p-4">
                                        <label className="grid gap-2 text-sm">Nombre de la nueva categoría
                                            <input
                                                value={newCategoryName}
                                                onChange={event => setNewCategoryName(event.target.value)}
                                                maxLength={40}
                                                placeholder="Ejemplo: Hogar"
                                                className="h-12 rounded-md border border-border bg-background px-3"
                                            />
                                        </label>
                                        <p className="text-xs text-muted-foreground">Crear la categoría no guardará ni creará un producto.</p>
                                        <button type="button" className="outline-button w-fit" onClick={createCategory} disabled={isCreatingCategory}>
                                            {isCreatingCategory ? <LoaderCircle size={16} className="animate-spin" /> : null}
                                            {isCreatingCategory ? 'Creando categoría…' : 'Crear categoría'}
                                        </button>
                                    </div>
                                )}
                                {categoryError && <p role="alert" className="text-sm text-destructive">{categoryError}</p>}
                                {categoryMessage && <p role="status" className="text-sm text-primary">{categoryMessage}</p>}
                                <label className="grid gap-2 text-sm">Foto del producto (opcional)
                                    <input type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="https://..." className="h-12 rounded-md border border-border bg-background px-3" />
                                    <span className="text-xs text-muted-foreground">Pega un enlace público o elige una foto desde tu computadora. Si lo dejas vacío, se mostrará una imagen de reemplazo.</span>
                                </label>
                                <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelection} className="sr-only" />
                                <div className="flex flex-wrap items-center gap-4">
                                    <button type="button" className="outline-button w-fit" onClick={() => imageInputRef.current?.click()} disabled={isUploadingImage || isSaving}>
                                        {isUploadingImage ? <LoaderCircle size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                                        {isUploadingImage ? 'Subiendo foto…' : 'Subir foto'}
                                    </button>
                                    {imageUrl.trim() && (
                                        <img src={imageUrl.trim()} alt={`Vista previa de ${title.trim() || 'la foto del producto'}`} className="h-24 w-24 rounded-md border border-border object-cover" />
                                    )}
                                </div>
                                {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                                {message && <p role="status" className="text-sm text-primary">{message}</p>}
                                <button type="submit" className="primary-button w-fit" disabled={isSaving || isUploadingImage}>
                                    {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <PackageCheck size={16} />}
                                    {isSaving ? 'Guardando…' : 'Guardar producto'}
                                </button>
                            </form>
                        </section>
                        <PaletteSettings />
                    </div>
                )}
            </div>
        </main>
    );
}
