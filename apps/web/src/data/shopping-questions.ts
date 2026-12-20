import type { StoreSettings } from '@/lib/store-settings';

export function publicPaymentNotice(settings: StoreSettings): string {
    const paymentMethods = [
        settings.payments.cash ? 'efectivo' : '',
        settings.payments.transfer ? 'transferencia' : '',
    ].filter(Boolean);

    if (paymentMethods.length === 2) {
        return 'Pide por WhatsApp y paga como prefieras: efectivo al entregar o transferencia.';
    }
    if (paymentMethods[0] === 'efectivo') {
        return 'Pide por WhatsApp y paga en efectivo al entregar.';
    }
    if (paymentMethods[0] === 'transferencia') {
        return 'Pide por WhatsApp y paga por transferencia.';
    }
    return 'Pide por WhatsApp y confirma con la tienda las opciones de pago disponibles.';
}

export function shoppingQuestionsFor(settings: StoreSettings) {
    const deliveryDetails = [
        settings.orders.shippingCost !== null ? `Costo de envío: $${settings.orders.shippingCost.toFixed(2)} MXN` : '',
        settings.orders.freeShippingFrom !== null ? `Envío gratis desde $${settings.orders.freeShippingFrom.toFixed(2)} MXN` : '',
        settings.orders.deliveryHours ? `Horario: ${settings.orders.deliveryHours}` : '',
        settings.orders.deliveryZones ? `Zonas: ${settings.orders.deliveryZones}` : '',
    ].filter(Boolean);
    const deliveryAnswer = deliveryDetails.length
        ? `${deliveryDetails.join('. ')}. Confirma la disponibilidad de entrega directamente con la tienda.`
        : 'Las zonas de entrega, los costos y los horarios todavía no están definidos.';

    return [
        { id: 'payment', q: '¿Cómo podré pagar?', a: publicPaymentNotice(settings) },
        { id: 'clothing', q: '¿La ropa ya está disponible?', a: 'Consulta los productos disponibles y confirma por WhatsApp cualquier detalle antes de completar tu pedido.' },
        { id: 'shipping', q: '¿Cómo funcionan los envíos?', a: deliveryAnswer },
        { id: 'supplements', q: '¿Qué debo saber sobre las proteínas?', a: 'Consulta los ingredientes, alérgenos, porciones y recomendaciones del fabricante. Los suplementos no sustituyen una alimentación equilibrada; si tienes dudas, consulta a un profesional de salud.' },
    ];
}
