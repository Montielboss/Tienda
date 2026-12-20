import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, serverTimestamp, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { Check, LoaderCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CATEGORIES } from '@/constants/store';
import { db } from '@/lib/firebase';
import { useStorePromotions } from '@/hooks/use-store-promotions';
import type { StoreOffer, StoreOfferDuration } from '@/lib/store-promotions';

type ManagerSection = 'combos' | 'ofertas';
type OfferDraft = { category: string; discount: string; duration: StoreOfferDuration; hours: string; endDate: string };

const emptyOffer = (): OfferDraft => ({
    category: '',
    discount: '',
    duration: 'manual',
    hours: '',
    endDate: '',
});

function normalizedCategories(categories: string[]): string[] {
    return [...new Set([...CATEGORIES, ...categories].map(category => category.trim()).filter(Boolean))];
}

function localDateTime(value: number | null): string {
    if (value === null) return '';
    const date = new Date(value);
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function offerEndTime(draft: OfferDraft, now: number): number | null {
    if (draft.duration === 'manual') return null;
    if (draft.duration === 'hours') {
        const hours = Number(draft.hours);
        if (!Number.isFinite(hours) || hours <= 0) throw new Error('Escribe una duración en horas mayor que cero.');
        return now + hours * 3_600_000;
    }
    if (!draft.endDate) throw new Error('Elige la fecha en que terminará la oferta.');
    const end = new Date(draft.endDate).getTime();
    if (!Number.isFinite(end) || end <= now) throw new Error('La fecha de término debe estar en el futuro.');
    return end;
}

function draftFromOffer(offer: StoreOffer): OfferDraft {
    return {
        category: offer.category,
        discount: String(offer.discountPercent),
        duration: offer.duration,
        hours: offer.duration === 'hours' && offer.endsAt !== null
            ? String(Math.max(1, Math.ceil((offer.endsAt - offer.startsAt) / 3_600_000)))
            : '',
        endDate: offer.duration === 'date' ? localDateTime(offer.endsAt) : '',
    };
}

export function PromotionManager({
    section,
    categories,
}: {
    section: ManagerSection;
    categories: string[];
}) {
    const { offers, combos, error: promotionLoadError } = useStorePromotions();
    const categoryOptions = useMemo(() => normalizedCategories(categories), [categories]);
    const [offerDrafts, setOfferDrafts] = useState<OfferDraft[]>([emptyOffer()]);
    const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
    const [comboEditorOpen, setComboEditorOpen] = useState(false);
    const [editingComboId, setEditingComboId] = useState<string | null>(null);
    const [category1, setCategory1] = useState('');
    const [category2, setCategory2] = useState('');
    const [comboType, setComboType] = useState<'porcentaje' | '2x1'>('porcentaje');
    const [comboDiscount, setComboDiscount] = useState('');
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        const expiredOffers = offers.filter(offer => offer.status !== 'vencida' && offer.endsAt !== null && offer.endsAt <= now);
        for (const offer of expiredOffers) {
            updateDoc(doc(db, 'ofertas', offer.id), { estado: 'vencida' })
                .catch(saveError => {
                    console.error(`No se pudo marcar como vencida la oferta ${offer.id}:`, saveError);
                    setError(saveError instanceof Error ? saveError.message : 'No se pudo actualizar el estado de una oferta vencida.');
                });
        }
    }, [offers, now]);

    function resetOfferForm() {
        setOfferDrafts([emptyOffer()]);
        setEditingOfferId(null);
        setError('');
        setMessage('');
    }

    async function saveOffers() {
        setError('');
        setMessage('');
        const now = Date.now();
        try {
            const prepared = offerDrafts.map(draft => {
                const discount = Number(draft.discount);
                if (!draft.category || !categoryOptions.includes(draft.category)) throw new Error('Elige una categoría válida para cada oferta.');
                if (!Number.isInteger(discount) || discount < 1 || discount > 99) throw new Error('El descuento debe ser un porcentaje entero entre 1 y 99.');
                return {
                    categoria: draft.category,
                    porcentaje: discount,
                    fechaInicio: Timestamp.fromMillis(now),
                    fechaFin: (() => {
                        const end = offerEndTime(draft, now);
                        return end === null ? null : Timestamp.fromMillis(end);
                    })(),
                    duracion: draft.duration,
                    estado: 'activa',
                };
            });
            setSaving(true);
            if (editingOfferId) {
                await updateDoc(doc(db, 'ofertas', editingOfferId), prepared[0]!);
            } else {
                const batch = writeBatch(db);
                for (const offer of prepared) batch.set(doc(collection(db, 'ofertas')), offer);
                await batch.commit();
            }
            setOfferDrafts([emptyOffer()]);
            setEditingOfferId(null);
            setMessage(editingOfferId ? 'Oferta actualizada.' : 'Ofertas guardadas.');
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'No se pudieron guardar las ofertas.');
        } finally {
            setSaving(false);
        }
    }

    async function saveCombo() {
        setError('');
        setMessage('');
        if (!category1 || !category2) {
            setError('Elige las dos categorías del combo.');
            return;
        }
        if (comboType === 'porcentaje' && category1 === category2) {
            setError('Para un descuento porcentual, elige dos categorías diferentes.');
            return;
        }
        const discount = Number(comboDiscount);
        if (comboType === 'porcentaje' && (!Number.isInteger(discount) || discount < 1 || discount > 99)) {
            setError('El descuento debe ser un porcentaje entero entre 1 y 99.');
            return;
        }
        setSaving(true);
        try {
            const data = {
                categoria1: category1,
                categoria2: category2,
                tipo: comboType,
                descuento: comboType === 'porcentaje' ? discount : 0,
                activo: true,
                ...(editingComboId ? {} : { fechaCreacion: serverTimestamp() }),
            };
            if (editingComboId) await updateDoc(doc(db, 'combos', editingComboId), data);
            else await addDoc(collection(db, 'combos'), data);
            setMessage(editingComboId ? 'Combo actualizado.' : 'Combo agregado.');
            resetComboForm();
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'No se pudo guardar el combo.');
        } finally {
            setSaving(false);
        }
    }

    function resetComboForm() {
        setCategory1('');
        setCategory2('');
        setComboType('porcentaje');
        setComboDiscount('');
        setEditingComboId(null);
        setComboEditorOpen(false);
    }

    async function deleteItem(id: string, collectionName: 'ofertas' | 'combos', title: string) {
        if (!window.confirm(`¿Eliminar ${title}? Esta acción no se puede deshacer.`)) return;
        setDeletingId(id);
        setError('');
        try {
            await deleteDoc(doc(db, collectionName, id));
            setMessage(`${collectionName === 'ofertas' ? 'Oferta' : 'Combo'} eliminado.`);
            if (id === editingOfferId) resetOfferForm();
            if (id === editingComboId) resetComboForm();
        } catch (deleteError) {
            setError(deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar el elemento.');
        } finally {
            setDeletingId(null);
        }
    }

    function editOffer(offer: StoreOffer) {
        setEditingOfferId(offer.id);
        setOfferDrafts([draftFromOffer(offer)]);
        setError('');
        setMessage('');
        document.getElementById('promotion-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function editCombo(combo: typeof combos[number]) {
        setEditingComboId(combo.id);
        setCategory1(combo.category1);
        setCategory2(combo.category2);
        setComboType(combo.type);
        setComboDiscount(combo.type === 'porcentaje' ? String(combo.discountPercent) : '');
        setComboEditorOpen(true);
        setError('');
        document.getElementById('promotion-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (section === 'ofertas') {
        const sortedOffers = [...offers].sort((a, b) => b.startsAt - a.startsAt);
        return (
            <section className="grid gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div><h2 className="text-xl font-bold">Ofertas</h2><p className="mt-1 text-sm text-muted-foreground">Crea descuentos por categoría sin cambiar el precio original.</p></div>
                    <button type="button" className="flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white" onClick={() => { resetOfferForm(); document.getElementById('promotion-editor')?.scrollIntoView({ behavior: 'smooth' }); }}><Plus size={18} /> Agregar oferta</button>
                </div>
                {promotionLoadError && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm">{promotionLoadError}</p>}
                <section id="promotion-editor" className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-5">
                    <h3 className="font-bold">{editingOfferId ? 'Editar oferta' : 'Nueva oferta'}</h3>
                    {offerDrafts.map((draft, index) => (
                        <div key={index} className="grid gap-3 rounded-xl border border-border p-3">
                            <label className="grid gap-2 text-sm font-medium">Categoría
                                <select value={draft.category} onChange={event => setOfferDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, category: event.target.value } : item))} className="h-12 rounded-lg border border-border bg-background px-3">
                                    <option value="">Elige una categoría</option>{categoryOptions.map(item => <option key={item} value={item}>{item}</option>)}
                                </select>
                            </label>
                            <label className="grid gap-2 text-sm font-medium">Descuento (%)
                                <input type="number" min="1" max="99" step="1" value={draft.discount} onChange={event => setOfferDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, discount: event.target.value } : item))} className="h-12 rounded-lg border border-border bg-background px-3" />
                            </label>
                            <label className="grid gap-2 text-sm font-medium">Duración
                                <select value={draft.duration} onChange={event => setOfferDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, duration: event.target.value as StoreOfferDuration } : item))} className="h-12 rounded-lg border border-border bg-background px-3">
                                    <option value="manual">Hasta que la quite a mano</option><option value="hours">Por horas</option><option value="date">Hasta una fecha</option>
                                </select>
                            </label>
                            {draft.duration === 'hours' && <label className="grid gap-2 text-sm font-medium">Horas que dura<input type="number" min="1" step="1" value={draft.hours} onChange={event => setOfferDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, hours: event.target.value } : item))} className="h-12 rounded-lg border border-border bg-background px-3" /></label>}
                            {draft.duration === 'date' && <label className="grid gap-2 text-sm font-medium">Fecha y hora de término<input type="datetime-local" value={draft.endDate} onChange={event => setOfferDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, endDate: event.target.value } : item))} className="h-12 rounded-lg border border-border bg-background px-3" /></label>}
                            {offerDrafts.length > 1 && !editingOfferId && <button type="button" className="flex min-h-10 items-center gap-2 text-sm text-destructive" onClick={() => setOfferDrafts(current => current.filter((_, itemIndex) => itemIndex !== index))}><X size={15} /> Quitar renglón</button>}
                        </div>
                    ))}
                    {!editingOfferId && <button type="button" className="outline-button w-full" disabled={offerDrafts.length >= 30} onClick={() => setOfferDrafts(current => [...current, emptyOffer()])}><Plus size={16} /> Agregar otro renglón</button>}
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" className="outline-button" disabled={saving} onClick={resetOfferForm}>Cancelar</button>
                        <button type="button" className="primary-button" disabled={saving} onClick={() => void saveOffers()}>{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? 'Guardando…' : 'Guardar ofertas'}</button>
                    </div>
                </section>
                {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
                <h3 className="font-bold">Ofertas guardadas</h3>
                {sortedOffers.length ? <div className="grid gap-3">{sortedOffers.map(offer => {
                    const expired = offer.status === 'vencida' || (offer.endsAt !== null && offer.endsAt <= now);
                    return <article key={offer.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                        <div className="min-w-0 flex-1"><h4 className="font-semibold">{offer.category} · {offer.discountPercent}% de descuento</h4><p className="mt-1 text-xs text-muted-foreground">{expired ? 'Vencida' : offer.endsAt === null ? 'Activa sin vencimiento' : `Hasta ${new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(offer.endsAt))}`}</p></div>
                        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-border" aria-label={`Editar oferta de ${offer.category}`} onClick={() => editOffer(offer)}><Pencil size={16} /></button>
                        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-destructive disabled:opacity-50" aria-label={`Eliminar oferta de ${offer.category}`} disabled={deletingId === offer.id} onClick={() => void deleteItem(offer.id, 'ofertas', `la oferta de ${offer.category}`)}><Trash2 size={16} /></button>
                    </article>;
                })}</div> : <p className="rounded-xl border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">Todavía no hay ofertas.</p>}
            </section>
        );
    }

    return (
        <section className="grid gap-4">
            <div className="flex items-center justify-between gap-3">
                <div><h2 className="text-xl font-bold">Combos</h2><p className="mt-1 text-sm text-muted-foreground">Combina productos de dos categorías para ofrecer un precio especial.</p></div>
                <button type="button" className="flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white" onClick={() => { resetComboForm(); setComboEditorOpen(true); }}><Plus size={18} /> Agregar combo</button>
            </div>
            {promotionLoadError && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm">{promotionLoadError}</p>}
            {comboEditorOpen && <section id="promotion-editor" className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-5">
                <h3 className="font-bold">{editingComboId ? 'Editar combo' : 'Nuevo combo'}</h3>
                <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                    <label className="grid gap-2 text-sm font-medium">Categoría 1<select value={category1} onChange={event => setCategory1(event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3"><option value="">Elige categoría</option>{categoryOptions.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
                    <span className="hidden pb-3 text-center text-xl font-bold sm:block">+</span>
                    <label className="grid gap-2 text-sm font-medium">Categoría 2<select value={category2} onChange={event => setCategory2(event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3"><option value="">Elige categoría</option>{categoryOptions.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
                </div>
                <label className="grid gap-2 text-sm font-medium">Tipo de promoción<select value={comboType} onChange={event => setComboType(event.target.value as 'porcentaje' | '2x1')} className="h-12 rounded-lg border border-border bg-background px-3"><option value="porcentaje">Descuento porcentual</option><option value="2x1">2x1 (se cobra el producto más caro)</option></select></label>
                {comboType === 'porcentaje' && <label className="grid gap-2 text-sm font-medium">Descuento (%)<input type="number" min="1" max="99" step="1" value={comboDiscount} onChange={event => setComboDiscount(event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3" /></label>}
                <p className="text-xs text-muted-foreground">{comboType === '2x1' ? 'En el 2x1 puedes usar la misma categoría en ambos lados.' : 'Para aplicar porcentaje, las categorías deben ser diferentes.'}</p>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <div className="grid grid-cols-2 gap-2"><button type="button" className="outline-button" disabled={saving} onClick={resetComboForm}>Cancelar</button><button type="button" className="primary-button" disabled={saving} onClick={() => void saveCombo()}>{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? 'Guardando…' : 'Guardar combo'}</button></div>
            </section>}
            {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
            {combos.length ? <div className="grid gap-3">{combos.map(combo => <article key={combo.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                <div className="min-w-0 flex-1"><h4 className="font-semibold">{combo.category1} + {combo.category2}</h4><p className="mt-1 text-xs text-muted-foreground">{combo.type === '2x1' ? '2x1' : `${combo.discountPercent}% de descuento`} · {combo.active ? 'Activo' : 'Inactivo'}</p></div>
                <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-border" aria-label={`Editar combo ${combo.category1} y ${combo.category2}`} onClick={() => editCombo(combo)}><Pencil size={16} /></button>
                <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-destructive disabled:opacity-50" aria-label={`Eliminar combo ${combo.category1} y ${combo.category2}`} disabled={deletingId === combo.id} onClick={() => void deleteItem(combo.id, 'combos', 'el combo')}><Trash2 size={16} /></button>
            </article>)}</div> : <p className="rounded-xl border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">Todavía no hay combos.</p>}
        </section>
    );
}
