import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { normalizeStoreCombo, normalizeStoreOffer, type StoreCombo, type StoreOffer } from '@/lib/store-promotions';

type StorePromotionsContextValue = {
    offers: StoreOffer[];
    combos: StoreCombo[];
    loading: boolean;
    error: string;
};

const StorePromotionsContext = createContext<StorePromotionsContextValue | null>(null);

export function StorePromotionsProvider({ children }: { children: ReactNode }) {
    const [offers, setOffers] = useState<StoreOffer[]>([]);
    const [combos, setCombos] = useState<StoreCombo[]>([]);
    const [offersReady, setOffersReady] = useState(false);
    const [combosReady, setCombosReady] = useState(false);
    const [error, setError] = useState('');
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 60_000);
        const stopOffers = onSnapshot(collection(db, 'ofertas'), snapshot => {
            setOffers(snapshot.docs.flatMap(item => {
                const offer = normalizeStoreOffer(item.id, item.data());
                return offer ? [offer] : [];
            }));
            setOffersReady(true);
            setError('');
        }, loadError => {
            console.error('No se pudieron sincronizar las ofertas:', loadError);
            setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las ofertas.');
            setOffersReady(true);
        });
        const stopCombos = onSnapshot(collection(db, 'combos'), snapshot => {
            setCombos(snapshot.docs.flatMap(item => {
                const combo = normalizeStoreCombo(item.id, item.data());
                return combo ? [combo] : [];
            }));
            setCombosReady(true);
            setError('');
        }, loadError => {
            console.error('No se pudieron sincronizar los combos:', loadError);
            setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los combos.');
            setCombosReady(true);
        });
        return () => {
            window.clearInterval(timer);
            stopOffers();
            stopCombos();
        };
    }, []);

    const value = useMemo(() => ({
        offers,
        combos,
        loading: !offersReady || !combosReady,
        error,
        now,
    }), [offers, combos, offersReady, combosReady, error, now]);

    return <StorePromotionsContext.Provider value={value}>{children}</StorePromotionsContext.Provider>;
}

export function useStorePromotions(): StorePromotionsContextValue {
    const context = useContext(StorePromotionsContext);
    if (!context) throw new Error('useStorePromotions() necesita StorePromotionsProvider en src/root.tsx');
    return context;
}
