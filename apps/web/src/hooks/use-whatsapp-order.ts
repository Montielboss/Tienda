import { useCallback, useState } from 'react';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { normalizeWhatsAppPhone } from '@/lib/contact-links';
import {
    calculateOrderTotals,
    createPendingWhatsAppOrder,
    createWhatsAppOrderMessage,
    type WhatsAppOrderLine,
    type WhatsAppOrderSource,
} from '@/lib/whatsapp-orders';

export function useWhatsAppOrder() {
    const { settings } = useStoreSettings();
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState('');

    const placeOrder = useCallback(async (lines: WhatsAppOrderLine[], source: WhatsAppOrderSource) => {
        setError('');
        const phone = normalizeWhatsAppPhone(settings.orders.whatsappPhone);
        if (!phone) {
            setError('La tienda aún no configura su WhatsApp de pedidos.');
            return false;
        }
        if (!lines.length) {
            setError('Agrega al menos un producto antes de realizar el pedido.');
            return false;
        }

        const totals = calculateOrderTotals(lines, settings.orders);
        const whatsappWindow = window.open('about:blank', '_blank');
        setIsBusy(true);
        let folio: string;
        try {
            folio = await createPendingWhatsAppOrder(lines, source, totals);
        } catch (orderError) {
            whatsappWindow?.close();
            setError(orderError instanceof Error ? orderError.message : 'No se pudo registrar el pedido. Inténtalo otra vez.');
            return false;
        } finally {
            setIsBusy(false);
        }

        const message = createWhatsAppOrderMessage(folio, lines, totals, source);
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        if (whatsappWindow) {
            whatsappWindow.opener = null;
            whatsappWindow.location.href = url;
        } else {
            window.location.assign(url);
        }
        return true;
    }, [settings.orders]);

    return { isBusy, error, placeOrder, clearError: () => setError('') };
}
