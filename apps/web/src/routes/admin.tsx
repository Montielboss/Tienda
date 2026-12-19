import { useEffect, useState, type FormEvent } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, collection, setDoc } from 'firebase/firestore';
import { LogIn, LogOut, LoaderCircle, PackageCheck } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { CATEGORIES } from '@/constants/store';

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase() ?? '';

export default function AdminProducts() {
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [imageUrl, setImageUrl] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [formError, setFormError] = useState('');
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

    return (
        <main className="site-width min-h-[65dvh] py-12">
            <div className="mx-auto max-w-2xl">
                <p className="eyebrow mb-3 text-primary">ADMINISTRACIÓN</p>
                <h1 className="section-title mb-3">Productos</h1>
                <p className="mb-8 text-sm text-muted-foreground">Agrega productos, elige su categoría y pega un enlace a la foto.</p>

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
                            <label className="grid gap-2 text-sm">Enlace público de la foto (opcional)
                                <input type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="https://..." className="h-12 rounded-md border border-border bg-background px-3" />
                                <span className="text-xs text-muted-foreground">Pega un enlace directo y público a la imagen. Si lo dejas vacío, se mostrará una imagen de reemplazo.</span>
                            </label>
                            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                            {message && <p role="status" className="text-sm text-primary">{message}</p>}
                            <button type="submit" className="primary-button w-fit" disabled={isSaving}>
                                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <PackageCheck size={16} />}
                                {isSaving ? 'Guardando…' : 'Guardar producto'}
                            </button>
                        </form>
                    </section>
                )}
            </div>
        </main>
    );
}
