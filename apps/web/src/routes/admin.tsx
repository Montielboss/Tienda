import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, collection, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { ImagePlus, LogIn, LogOut, LoaderCircle, PackageCheck } from 'lucide-react';
import { auth, db, storage } from '@/lib/firebase';
import { CATEGORIES } from '@/constants/store';

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase() ?? '';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function AdminProducts() {
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [image, setImage] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [formError, setFormError] = useState('');
    const imageInput = useRef<HTMLInputElement>(null);

    useEffect(() => onAuthStateChanged(auth, nextUser => {
        setUser(nextUser);
        setAuthReady(true);
        setAuthError('');
    }, error => {
        setAuthError(error.message);
        setAuthReady(true);
    }), []);

    const isAdmin = Boolean(ADMIN_EMAIL) && user?.email?.toLowerCase() === ADMIN_EMAIL;

    async function signIn() {
        setAuthError('');
        try {
            await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (error) {
            setAuthError(error instanceof Error ? error.message : 'No se pudo iniciar sesión con Google.');
        }
    }

    async function saveProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage('');
        setFormError('');

        const numericPrice = Number(price);
        if (!title.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
            setFormError('Escribe un nombre y un precio válido en pesos.');
            return;
        }
        if (image && (!image.type.startsWith('image/') || image.size > MAX_IMAGE_SIZE)) {
            setFormError('La imagen debe ser válida y pesar menos de 5 MB.');
            return;
        }

        setIsSaving(true);
        try {
            const productRef = doc(collection(db, 'products'));
            let imageUrl = '';
            if (image) {
                const imageRef = ref(storage, `products/${productRef.id}/${image.name}`);
                const uploaded = await uploadBytes(imageRef, image, { contentType: image.type });
                imageUrl = await getDownloadURL(uploaded.ref);
            }

            await setDoc(productRef, {
                title: title.trim(),
                description: description.trim(),
                price: numericPrice,
                image: imageUrl,
                category,
            });

            setTitle('');
            setDescription('');
            setPrice('');
            setCategory(CATEGORIES[0]);
            setImage(null);
            if (imageInput.current) imageInput.current.value = '';
            setMessage('Producto guardado. Ya puede aparecer en la tienda.');
        } catch (error) {
            setFormError(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="site-width min-h-[65dvh] py-12">
            <div className="mx-auto max-w-2xl">
                <p className="eyebrow mb-3 text-primary">ADMINISTRACIÓN</p>
                <h1 className="section-title mb-3">Productos</h1>
                <p className="mb-8 text-sm text-muted-foreground">Agrega productos, elige su categoría y sube una foto.</p>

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
                                <select value={category} onChange={event => setCategory(event.target.value)} className="h-12 rounded-md border border-border bg-background px-3">
                                    {CATEGORIES.map(item => <option key={item} value={item}>{item}</option>)}
                                </select>
                            </label>
                            <label className="grid gap-2 text-sm">Foto (opcional)
                                <input ref={imageInput} type="file" accept="image/*" onChange={event => setImage(event.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-4 file:py-3 file:text-sm" />
                                <span className="text-xs text-muted-foreground">Máximo 5 MB. Se subirá a Firebase Storage automáticamente.</span>
                            </label>
                            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                            {message && <p role="status" className="text-sm text-primary">{message}</p>}
                            <button type="submit" className="primary-button w-fit" disabled={isSaving}>
                                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <PackageCheck size={16} />}
                                {isSaving ? 'Guardando…' : 'Guardar producto'}
                            </button>
                        </form>
                        {!image && <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground"><ImagePlus size={15} /> También puedes guardar el producto sin foto y agregarla después.</div>}
                    </section>
                )}
            </div>
        </main>
    );
}
