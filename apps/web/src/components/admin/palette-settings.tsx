import { useEffect, useState, type FormEvent } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { LoaderCircle, Save } from 'lucide-react';
import { db } from '@/lib/firebase';
import {
    applyColorPalette,
    COLOR_PALETTE_FIELDS,
    DEFAULT_COLOR_PALETTE,
    isValidPaletteColor,
    normalizeColorPalette,
    type ColorPalette,
} from '@/lib/color-palette';

export function PaletteSettings() {
    const [palette, setPalette] = useState<ColorPalette>(DEFAULT_COLOR_PALETTE);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let isActive = true;
        getDoc(doc(db, 'settings', 'theme'))
            .then(snapshot => {
                if (isActive && snapshot.exists()) {
                    setPalette(normalizeColorPalette(snapshot.data().colors));
                }
            })
            .catch(loadError => {
                if (isActive) {
                    setError(loadError instanceof Error
                        ? `No se pudo cargar la paleta: ${loadError.message}`
                        : 'No se pudo cargar la paleta de colores.');
                }
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, []);

    async function savePalette(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage('');
        setError('');

        const invalidField = COLOR_PALETTE_FIELDS.find(field => !isValidPaletteColor(palette[field.key]));
        if (invalidField) {
            setError(`${invalidField.label}: escribe un color válido, por ejemplo #E4D5B7 o beige.`);
            return;
        }

        setIsSaving(true);
        try {
            const colors = normalizeColorPalette(palette);
            await setDoc(doc(db, 'settings', 'theme'), { colors }, { merge: true });
            setPalette(colors);
            applyColorPalette(colors);
            setMessage('Paleta guardada. Los visitantes verán los cambios en su página.');
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'No se pudo guardar la paleta.');
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="rounded-lg border border-border p-6 md:p-8">
            <h2 className="mb-2 text-xl font-semibold">Paleta de colores</h2>
            <p className="mb-6 text-sm text-muted-foreground">Escribe un código hexadecimal o un nombre de color CSS, como #E4D5B7 o beige.</p>
            <form className="grid gap-4" onSubmit={savePalette}>
                {COLOR_PALETTE_FIELDS.map(field => (
                    <label key={field.key} className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                        <span className="grid gap-1">
                            <strong>{field.label}</strong>
                            <span className="text-xs text-muted-foreground">{field.description}</span>
                        </span>
                        <span className="flex items-center gap-3">
                            <span
                                aria-hidden="true"
                                className="h-10 w-10 shrink-0 rounded-md border border-border"
                                style={{ backgroundColor: palette[field.key] }}
                            />
                            <input
                                value={palette[field.key]}
                                onChange={event => setPalette(current => ({ ...current, [field.key]: event.target.value }))}
                                aria-label={`${field.label}: ${field.description}`}
                                maxLength={64}
                                placeholder="#E4D5B7 o beige"
                                className="h-10 w-40 rounded-md border border-border bg-background px-3 text-sm"
                            />
                        </span>
                    </label>
                ))}
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                {message && <p role="status" className="text-sm text-primary">{message}</p>}
                <button type="submit" className="primary-button w-fit" disabled={isLoading || isSaving}>
                    {isLoading || isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                    {isLoading ? 'Cargando colores…' : isSaving ? 'Guardando…' : 'Guardar paleta'}
                </button>
            </form>
        </section>
    );
}
