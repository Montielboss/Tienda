import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type RefObject } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { ArrowLeft, ImagePlus, LoaderCircle, LogOut, Plus, Save, X } from 'lucide-react';
import { db } from '@/lib/firebase';
import { uploadImageToCloudinary } from '@/lib/cloudinary';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
    applyColorPalette,
    COLOR_PALETTE_FIELDS,
    isValidPaletteColor,
    STORE_PALETTES,
    type BuiltInStorePaletteId,
    type ColorPalette,
    type ColorPaletteKey,
    type StorePaletteId,
} from '@/lib/color-palette';
import {
    DEFAULT_STORE_SETTINGS,
    normalizeStoreSettings,
    type CustomStorePalette,
    type StoreSettings,
} from '@/lib/store-settings';
import { useStoreSettings } from '@/hooks/use-store-settings';

type StoreSettingsPanelProps = {
    userEmail: string;
    onSignOut: () => void;
    section: 'principal' | 'imagen' | 'apariencia' | 'cuenta';
    onReturn: () => void;
};

type ImageSetting = 'logoUrl' | 'coverUrl';

function isValidOptionalUrl(value: string): boolean {
    if (!value.trim()) return true;
    try {
        const url = new URL(value.trim());
        return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
        return false;
    }
}

function amountValue(value: string): number | null {
    if (!value.trim()) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function StoreSettingsPanel({ userEmail, onSignOut, section, onReturn }: StoreSettingsPanelProps) {
    const { settings: savedSettings, paletteLoading, error: settingsLoadError } = useStoreSettings();
    const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState<ImageSetting | null>(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isPaletteDialogOpen, setIsPaletteDialogOpen] = useState(false);
    const [newPaletteName, setNewPaletteName] = useState('');
    const [newPaletteColors, setNewPaletteColors] = useState<ColorPalette>(DEFAULT_STORE_SETTINGS.appearance.colors);
    const [paletteDialogError, setPaletteDialogError] = useState('');
    const [isSavingPalette, setIsSavingPalette] = useState(false);
    const [deletingPaletteId, setDeletingPaletteId] = useState<string | null>(null);
    const logoInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);
    const savedPaletteRef = useRef(savedSettings.appearance.colors);
    const hasLoadedSettingsRef = useRef(false);

    useEffect(() => {
        if (paletteLoading || hasLoadedSettingsRef.current) return;
        hasLoadedSettingsRef.current = true;
        setSettings(savedSettings);
        savedPaletteRef.current = savedSettings.appearance.colors;
    }, [paletteLoading, savedSettings]);

    useEffect(() => () => applyColorPalette(savedPaletteRef.current), []);

    const newPaletteColorsAreValid = COLOR_PALETTE_FIELDS.every(field => (
        isValidPaletteColor(newPaletteColors[field.key])
    ));

    function updateStore(field: keyof StoreSettings['store'], value: string) {
        setSettings(current => ({
            ...current,
            store: { ...current.store, [field]: value },
            ...(field === 'name' || field === 'description' ? {
                contentBlocks: current.contentBlocks.map(block => block.id === (field === 'name' ? 'store-name' : 'store-description')
                    ? { ...block, text: value, customized: true }
                    : block),
            } : {}),
        }));
    }

    function updateOrders(field: keyof StoreSettings['orders'], value: string) {
        setSettings(current => ({
            ...current,
            orders: {
                ...current.orders,
                [field]: field === 'shippingCost' || field === 'freeShippingFrom' ? amountValue(value) : value,
            },
        }));
    }

    function updatePayment(field: 'cash' | 'transfer', checked: boolean) {
        setSettings(current => ({ ...current, payments: { ...current.payments, [field]: checked } }));
    }

    function selectPalette(paletteId: StorePaletteId) {
        const colors = Object.hasOwn(STORE_PALETTES, paletteId)
            ? STORE_PALETTES[paletteId as BuiltInStorePaletteId].colors
            : settings.appearance.customPalettes.find(palette => palette.id === paletteId)?.colors;
        if (!colors) return;
        setSettings(current => ({ ...current, appearance: { ...current.appearance, paletteId, colors } }));
        applyColorPalette(colors);
        setError('');
        setMessage('');
    }

    function openNewPaletteDialog() {
        setNewPaletteName('');
        setNewPaletteColors(settings.appearance.colors);
        setPaletteDialogError('');
        setIsPaletteDialogOpen(true);
    }

    function updateNewPaletteColor(key: ColorPaletteKey, value: string) {
        setNewPaletteColors(current => ({ ...current, [key]: value }));
        setPaletteDialogError('');
    }

    async function saveCustomPalette() {
        const name = newPaletteName.trim();
        if (!name) {
            setPaletteDialogError('Escribe el nombre de la paleta.');
            return;
        }
        if (name.length > 40) {
            setPaletteDialogError('El nombre puede tener hasta 40 caracteres.');
            return;
        }
        if (!COLOR_PALETTE_FIELDS.every(field => isValidPaletteColor(newPaletteColors[field.key]))) {
            setPaletteDialogError('Corrige los colores marcados antes de guardar.');
            return;
        }

        const palette: CustomStorePalette = {
            id: `custom:${crypto.randomUUID()}`,
            name,
            colors: { ...newPaletteColors },
        };
        const appearance: StoreSettings['appearance'] = {
            paletteId: palette.id,
            colors: palette.colors,
            customPalettes: [...settings.appearance.customPalettes, palette],
        };

        setIsSavingPalette(true);
        setPaletteDialogError('');
        setError('');
        setMessage('');
        try {
            await setDoc(doc(db, 'settings', 'store-config'), { appearance }, { merge: true });
            setSettings(current => ({ ...current, appearance }));
            savedPaletteRef.current = appearance.colors;
            applyColorPalette(appearance.colors);
            setMessage('Paleta guardada y aplicada.');
            setIsPaletteDialogOpen(false);
        } catch (saveError) {
            setPaletteDialogError(saveError instanceof Error ? saveError.message : 'No se pudo guardar la paleta.');
        } finally {
            setIsSavingPalette(false);
        }
    }

    async function deleteCustomPalette(paletteId: CustomStorePalette['id']) {
        const appearance: StoreSettings['appearance'] = {
            ...settings.appearance,
            paletteId: settings.appearance.paletteId === paletteId ? 'custom' : settings.appearance.paletteId,
            customPalettes: settings.appearance.customPalettes.filter(palette => palette.id !== paletteId),
        };

        setDeletingPaletteId(paletteId);
        setError('');
        setMessage('');
        try {
            await setDoc(doc(db, 'settings', 'store-config'), { appearance }, { merge: true });
            setSettings(current => ({ ...current, appearance }));
            if (settings.appearance.paletteId === paletteId) {
                savedPaletteRef.current = appearance.colors;
                applyColorPalette(appearance.colors);
            }
            setMessage('Paleta eliminada.');
        } catch (deleteError) {
            setError(deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar la paleta.');
        } finally {
            setDeletingPaletteId(null);
        }
    }

    async function uploadSettingImage(event: ChangeEvent<HTMLInputElement>, field: ImageSetting) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;

        setError('');
        setMessage('');
        setUploadingImage(field);
        try {
            updateStore(field, await uploadImageToCloudinary(file));
        } catch (uploadError) {
            setError(uploadError instanceof Error ? uploadError.message : 'No se pudo subir la imagen.');
        } finally {
            setUploadingImage(null);
        }
    }

    async function saveSettings(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setMessage('');

        if (!settings.store.name.trim()) {
            setError('Escribe el nombre de la tienda.');
            return;
        }
        if (!isValidOptionalUrl(settings.store.logoUrl) || !isValidOptionalUrl(settings.store.coverUrl)) {
            setError('Las imágenes deben tener un enlace válido que empiece con http o https.');
            return;
        }
        if (settings.payments.transfer && !settings.payments.transferDetails.trim()) {
            setError('Agrega los datos para transferencia o desactiva ese método de pago.');
            return;
        }

        setIsSaving(true);
        try {
            const normalized = normalizeStoreSettings(settings, settings.appearance.colors);
            await setDoc(doc(db, 'settings', 'store-config'), normalized);
            setSettings(normalized);
            savedPaletteRef.current = normalized.appearance.colors;
            applyColorPalette(normalized.appearance.colors);
            setMessage('Ajustes guardados. La tienda pública ya refleja los cambios.');
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'No se pudieron guardar los ajustes.');
        } finally {
            setIsSaving(false);
        }
    }

    if (paletteLoading) {
        return <p role="status" className="flex items-center gap-2 rounded-xl border border-border bg-background p-5 text-sm text-muted-foreground"><LoaderCircle size={17} className="animate-spin" /> Cargando ajustes…</p>;
    }

    return (
        <form className="grid gap-5" onSubmit={saveSettings}>
            {section !== 'cuenta' && settingsLoadError && <p role="alert" className="rounded-xl border border-destructive/40 bg-background p-4 text-sm">No se pudo cargar la configuración de Firebase: {settingsLoadError}</p>}

            {section === 'imagen' && <section className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <div>
                    <h3 className="text-lg font-bold">Mi tienda</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Esta información se muestra a tus visitantes.</p>
                </div>
                <label className="grid gap-2 text-sm font-medium">Nombre de la tienda
                    <input required value={settings.store.name} onChange={event => updateStore('name', event.target.value)} className="h-12 rounded-lg border border-border bg-background px-3" />
                </label>
                <ImageSettingField
                    title="Logo"
                    recommendation="Recomendado: 600 × 200 px en horizontal y PNG transparente. Si es solo un símbolo, usa 512 × 512 px."
                    value={settings.store.logoUrl}
                    previewAlt={`Logo de ${settings.store.name}`}
                    busy={uploadingImage === 'logoUrl'}
                    inputRef={logoInputRef}
                    onChange={value => updateStore('logoUrl', value)}
                    onUpload={event => uploadSettingImage(event, 'logoUrl')}
                />
                <ImageSettingField
                    title="Portada"
                    recommendation="Recomendado: 1920 × 1080 px (16:9). Centra lo importante porque se recorta distinto en celular y escritorio."
                    value={settings.store.coverUrl}
                    previewAlt={`Portada de ${settings.store.name}`}
                    busy={uploadingImage === 'coverUrl'}
                    inputRef={coverInputRef}
                    onChange={value => updateStore('coverUrl', value)}
                    onUpload={event => uploadSettingImage(event, 'coverUrl')}
                />
                <label className="grid gap-2 text-sm font-medium">Descripción
                    <textarea rows={4} value={settings.store.description} onChange={event => updateStore('description', event.target.value)} className="rounded-lg border border-border bg-background p-3" />
                </label>
            </section>}

            {section === 'principal' && <section className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <div>
                    <h3 className="text-lg font-bold">Pedidos</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Deja vacío lo que todavía no hayas definido.</p>
                </div>
                <label className="grid gap-2 text-sm font-medium">WhatsApp de pedidos
                    <input type="tel" inputMode="tel" value={settings.orders.whatsappPhone} onChange={event => updateOrders('whatsappPhone', event.target.value)} placeholder="+52 55 1234 5678" className="h-12 rounded-lg border border-border bg-background px-3" />
                    <span className="text-xs font-normal text-muted-foreground">Incluye el código de país. Se mostrará como enlace de contacto.</span>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm font-medium">Costo de envío (MXN)
                        <input type="number" min="0" step="0.01" value={settings.orders.shippingCost ?? ''} onChange={event => updateOrders('shippingCost', event.target.value)} placeholder="Sin definir" className="h-12 rounded-lg border border-border bg-background px-3" />
                    </label>
                    <label className="grid gap-2 text-sm font-medium">Envío gratis desde (MXN)
                        <input type="number" min="0" step="0.01" value={settings.orders.freeShippingFrom ?? ''} onChange={event => updateOrders('freeShippingFrom', event.target.value)} placeholder="Sin definir" className="h-12 rounded-lg border border-border bg-background px-3" />
                    </label>
                </div>
                <label className="grid gap-2 text-sm font-medium">Horario de entregas
                    <textarea rows={2} value={settings.orders.deliveryHours} onChange={event => updateOrders('deliveryHours', event.target.value)} placeholder="Ejemplo: Lunes a sábado, 10:00 a 18:00" className="rounded-lg border border-border bg-background p-3" />
                </label>
                <label className="grid gap-2 text-sm font-medium">Zonas de entrega
                    <textarea rows={3} value={settings.orders.deliveryZones} onChange={event => updateOrders('deliveryZones', event.target.value)} placeholder="Escribe las colonias o municipios donde entregas" className="rounded-lg border border-border bg-background p-3" />
                </label>
            </section>}

            {section === 'principal' && <section className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <div>
                    <h3 className="text-lg font-bold">Pagos</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Los métodos que actives se mostrarán en la información pública. Aún no procesan pedidos desde la tienda.</p>
                </div>
                <PaymentToggle label="Aceptar efectivo" checked={settings.payments.cash} onChange={checked => updatePayment('cash', checked)} />
                <PaymentToggle label="Aceptar transferencia" checked={settings.payments.transfer} onChange={checked => updatePayment('transfer', checked)} />
                {settings.payments.transfer && (
                    <label className="grid gap-2 text-sm font-medium">Datos para transferencia
                        <textarea rows={4} value={settings.payments.transferDetails} onChange={event => setSettings(current => ({
                            ...current,
                            payments: { ...current.payments, transferDetails: event.target.value },
                        }))} placeholder="Banco, titular y CLABE o cuenta" className="rounded-lg border border-border bg-background p-3" />
                        <span className="text-xs font-normal text-muted-foreground">Se mostrarán públicamente en la tienda.</span>
                    </label>
                )}
                <div className="flex min-h-14 items-center justify-between rounded-xl border border-border px-3">
                    <span>
                        <strong className="block text-sm">Aceptar tarjeta</strong>
                        <span className="text-xs text-muted-foreground">Desactivado por ahora</span>
                    </span>
                    <input type="checkbox" checked={false} disabled aria-label="Aceptar tarjeta desactivado" className="h-5 w-5 accent-primary" />
                </div>
            </section>}

            {section === 'apariencia' && <section className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Apariencia</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Toca una paleta para verla en toda la página; guarda para publicarla.</p>
                    </div>
                    <button
                        type="button"
                        onClick={openNewPaletteDialog}
                        aria-label="Crear una paleta personalizada"
                        title="Crear paleta"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                        <Plus size={16} aria-hidden="true" />
                    </button>
                </div>
                {settings.appearance.paletteId === 'custom' && (
                    <p className="rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">La paleta actual se conservará hasta que elijas una de las opciones nuevas.</p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                    {(Object.entries(STORE_PALETTES) as [BuiltInStorePaletteId, (typeof STORE_PALETTES)[BuiltInStorePaletteId]][]).map(([id, palette]) => (
                        <button key={id} type="button" onClick={() => selectPalette(id)} aria-pressed={settings.appearance.paletteId === id} className={`min-h-24 rounded-xl border p-3 text-left ${settings.appearance.paletteId === id ? 'border-primary ring-2 ring-primary' : 'border-border'}`}>
                            <span className="mb-3 flex gap-1.5" aria-hidden="true">
                                {Object.values(palette.colors).map((color, index) => <span key={index} className="h-5 flex-1 rounded" style={{ backgroundColor: color }} />)}
                            </span>
                            <strong className="text-sm">{palette.name}</strong>
                            {settings.appearance.paletteId === id && <span className="ml-2 text-xs text-primary">Seleccionada</span>}
                        </button>
                    ))}
                    {settings.appearance.customPalettes.map(palette => (
                        <div key={palette.id} className="relative">
                            <button
                                type="button"
                                onClick={() => selectPalette(palette.id)}
                                aria-pressed={settings.appearance.paletteId === palette.id}
                                className={`min-h-24 w-full rounded-xl border p-3 pr-10 text-left ${settings.appearance.paletteId === palette.id ? 'border-primary ring-2 ring-primary' : 'border-border'}`}
                            >
                                <span className="mb-3 flex gap-1.5" aria-hidden="true">
                                    {Object.values(palette.colors).map((color, index) => <span key={index} className="h-5 flex-1 rounded" style={{ backgroundColor: color }} />)}
                                </span>
                                <strong className="text-sm">{palette.name}</strong>
                                {settings.appearance.paletteId === palette.id && <span className="ml-2 text-xs text-primary">Seleccionada</span>}
                            </button>
                            <button
                                type="button"
                                onClick={() => void deleteCustomPalette(palette.id)}
                                disabled={deletingPaletteId === palette.id}
                                aria-label={`Eliminar paleta ${palette.name}`}
                                title={`Eliminar paleta ${palette.name}`}
                                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                            >
                                <X size={14} aria-hidden="true" />
                            </button>
                        </div>
                    ))}
                </div>
                <Dialog open={isPaletteDialogOpen} onOpenChange={setIsPaletteDialogOpen}>
                    <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto p-5 sm:p-6">
                        <DialogTitle>Nueva paleta</DialogTitle>
                        <DialogDescription>Elige un nombre y cinco colores para crear tu combinación.</DialogDescription>
                        <label className="grid gap-2 text-sm font-medium">
                            Nombre de la paleta
                            <input
                                type="text"
                                value={newPaletteName}
                                maxLength={40}
                                onChange={event => {
                                    setNewPaletteName(event.target.value);
                                    setPaletteDialogError('');
                                }}
                                placeholder="Ejemplo: Colores de verano"
                                className="h-12 rounded-lg border border-border bg-background px-3"
                            />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {COLOR_PALETTE_FIELDS.map(field => {
                                const color = newPaletteColors[field.key];
                                const isValid = isValidPaletteColor(color);
                                return (
                                    <label key={field.key} className="grid gap-2 text-sm font-medium">
                                        {field.label}
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={color}
                                                onChange={event => updateNewPaletteColor(field.key, event.target.value)}
                                                placeholder="#1F7A3A o green"
                                                aria-invalid={!isValid}
                                                className={`h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 ${isValid ? 'border-border' : 'border-destructive focus-visible:ring-destructive'}`}
                                            />
                                            <span
                                                role="img"
                                                aria-label={isValid ? `Vista previa ${field.label}` : `${field.label} no válido`}
                                                className={`h-10 w-10 shrink-0 rounded-md border ${isValid ? 'border-border' : 'border-destructive'}`}
                                                style={{ backgroundColor: isValid ? color : 'transparent' }}
                                            />
                                        </span>
                                        {!isValid && <span className="text-xs font-normal text-destructive">Usa un código hexadecimal o un nombre de color válido en inglés.</span>}
                                    </label>
                                );
                            })}
                        </div>
                        {paletteDialogError && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{paletteDialogError}</p>}
                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button type="button" onClick={() => setIsPaletteDialogOpen(false)} disabled={isSavingPalette} className="outline-button w-full sm:w-auto">Cancelar</button>
                            <button type="button" onClick={() => void saveCustomPalette()} disabled={isSavingPalette || !newPaletteColorsAreValid} className="primary-button w-full sm:w-auto">
                                {isSavingPalette && <LoaderCircle size={16} className="animate-spin" />}
                                Guardar paleta
                            </button>
                        </div>
                    </DialogContent>
                </Dialog>
            </section>}

            {section === 'cuenta' && <section className="grid gap-4 rounded-2xl border border-border bg-background p-4 sm:p-6">
                <div>
                    <p className="mt-1 break-all text-sm text-muted-foreground">{userEmail}</p>
                </div>
                <button type="button" onClick={onSignOut} className="outline-button w-full"><LogOut size={17} /> Cerrar sesión</button>
            </section>}

            {section !== 'cuenta' && (error || message) && <p role={error ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${error ? 'border border-destructive/40 text-destructive' : 'border border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error || message}</p>}
            {section !== 'cuenta' && <button type="submit" className="primary-button min-h-14 w-full text-base" disabled={isSaving || uploadingImage !== null}>
                {isSaving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}
                {isSaving ? 'Guardando ajustes…' : 'Guardar ajustes'}
            </button>}
            {section !== 'principal' && <button type="button" className="outline-button w-full" onClick={onReturn}><ArrowLeft size={16} /> Volver a Ajustes</button>}
        </form>
    );
}

function ImageSettingField({
    title,
    recommendation,
    value,
    previewAlt,
    busy,
    inputRef,
    onChange,
    onUpload,
}: {
    title: string;
    recommendation: string;
    value: string;
    previewAlt: string;
    busy: boolean;
    inputRef: RefObject<HTMLInputElement | null>;
    onChange: (value: string) => void;
    onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
    return (
        <div className="grid gap-2 text-sm font-medium">
            <span>{title}</span>
            <span className="text-xs font-normal text-muted-foreground">{recommendation}</span>
            {value ? (
                <img
                    src={value}
                    alt={previewAlt}
                    className={title === 'Portada'
                        ? 'h-40 w-full rounded-lg border border-border object-cover'
                        : 'h-24 w-36 rounded-lg border border-border bg-muted object-contain p-1'}
                />
            ) : (
                <div className={`flex items-center justify-center rounded-lg border border-dashed border-border bg-muted text-xs text-muted-foreground ${title === 'Portada' ? 'h-40 w-full' : 'h-24 w-36'}`}>
                    Sin foto seleccionada
                </div>
            )}
            <input type="url" value={value} onChange={event => onChange(event.target.value)} placeholder="Enlace https:// (opcional)" className="h-12 rounded-lg border border-border bg-background px-3" />
            <input ref={inputRef} type="file" accept="image/*" onChange={onUpload} className="sr-only" />
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="outline-button w-full sm:w-fit">
                {busy ? <LoaderCircle size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                {busy ? 'Subiendo imagen…' : `Elegir ${title.toLowerCase()}`}
            </button>
        </div>
    );
}

function PaymentToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <label className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border px-3 text-sm font-medium">
            {label}
            <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="h-5 w-5 accent-primary" />
        </label>
    );
}
