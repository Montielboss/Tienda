import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { DEFAULT_STORE_SETTINGS, normalizeStoreSettings, type StoreSettings } from '@/lib/store-settings';

type StoreSettingsContextValue = {
    settings: StoreSettings;
    settingsLoading: boolean;
    error: string;
};

const StoreSettingsContext = createContext<StoreSettingsContextValue | null>(null);

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS);
    const [settingsLoading, setSettingsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => onSnapshot(
        doc(db, 'settings', 'store-config'),
        snapshot => {
            setSettings(normalizeStoreSettings(snapshot.exists() ? snapshot.data() : undefined));
            setError('');
            setSettingsLoading(false);
        },
        loadError => {
            console.error('No se pudo sincronizar la configuración de la tienda:', loadError);
            setError(loadError instanceof Error ? loadError.message : 'No se pudo cargar la configuración de la tienda.');
            setSettingsLoading(false);
        },
    ), []);

    const value = useMemo(() => ({ settings, settingsLoading, error }), [settings, settingsLoading, error]);
    return <StoreSettingsContext.Provider value={value}>{children}</StoreSettingsContext.Provider>;
}

export function StoreSettingsPreviewProvider({ settings, children }: { settings: StoreSettings; children: ReactNode }) {
    const value = useMemo(() => ({ settings, settingsLoading: false, error: '' }), [settings]);
    return <StoreSettingsContext.Provider value={value}>{children}</StoreSettingsContext.Provider>;
}

export function useStoreSettings(): StoreSettingsContextValue {
    const context = useContext(StoreSettingsContext);
    if (!context) throw new Error('useStoreSettings() necesita StoreSettingsProvider en src/root.tsx');
    return context;
}
