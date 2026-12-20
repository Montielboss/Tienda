import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
    applyColorPalette,
    DEFAULT_COLOR_PALETTE,
    normalizeColorPalette,
    STORE_PALETTES,
} from '@/lib/color-palette';
import {
    DEFAULT_STORE_SETTINGS,
    normalizeStoreSettings,
    type StoreSettings,
} from '@/lib/store-settings';

type StoreSettingsContextValue = {
    settings: StoreSettings;
    paletteLoading: boolean;
    error: string;
};

const StoreSettingsContext = createContext<StoreSettingsContextValue | null>(null);

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS);
    const [paletteLoading, setPaletteLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isActive = true;
        let hasStoreConfig = false;
        let hasStoreConfigSnapshot = false;
        let hasLegacyPalette = false;
        let legacyPaletteError = '';
        let legacyPalette = DEFAULT_COLOR_PALETTE;

        const updateLoadingState = () => {
            if (isActive && hasStoreConfigSnapshot && hasLegacyPalette) setPaletteLoading(false);
        };

        getDoc(doc(db, 'settings', 'theme'))
            .then(snapshot => {
                if (!isActive) return;
                if (snapshot.exists()) {
                    legacyPalette = normalizeColorPalette(snapshot.data().colors);
                }
                hasLegacyPalette = true;
                if (!hasStoreConfig) {
                    setSettings(normalizeStoreSettings(undefined, legacyPalette));
                    applyColorPalette(legacyPalette);
                }
                updateLoadingState();
            })
            .catch(loadError => {
                if (!isActive) return;
                hasLegacyPalette = true;
                const message = loadError instanceof Error ? loadError.message : 'No se pudo cargar la paleta anterior.';
                legacyPaletteError = message;
                console.error('No se pudo leer la paleta anterior de Firebase:', loadError);
                setError(message);
                updateLoadingState();
            });

        const unsubscribe = onSnapshot(
            doc(db, 'settings', 'store-config'),
            snapshot => {
                if (!isActive) return;
                hasStoreConfigSnapshot = true;
                hasStoreConfig = snapshot.exists();
                const currentSettings = normalizeStoreSettings(snapshot.exists() ? snapshot.data() : undefined, legacyPalette);
                setSettings(currentSettings);

                if (hasStoreConfig && currentSettings.appearance.paletteId !== 'custom') {
                    const selectedPalette = STORE_PALETTES[currentSettings.appearance.paletteId];
                    applyColorPalette(selectedPalette.colors);
                } else {
                    applyColorPalette(currentSettings.appearance.colors);
                }
                setError(hasStoreConfig ? '' : legacyPaletteError);
                updateLoadingState();
            },
            loadError => {
                if (!isActive) return;
                const message = loadError instanceof Error ? loadError.message : 'No se pudo cargar la configuración de la tienda.';
                console.error('No se pudo sincronizar la configuración de la tienda:', loadError);
                setError(message);
                setPaletteLoading(false);
            },
        );

        return () => {
            isActive = false;
            unsubscribe();
        };
    }, []);

    const value = useMemo(() => ({ settings, paletteLoading, error }), [settings, paletteLoading, error]);

    return <StoreSettingsContext.Provider value={value}>{children}</StoreSettingsContext.Provider>;
}

export function useStoreSettings(): StoreSettingsContextValue {
    const context = useContext(StoreSettingsContext);
    if (!context) throw new Error('useStoreSettings() necesita StoreSettingsProvider en src/root.tsx');
    return context;
}
