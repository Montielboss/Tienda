import { PAYMENT_NOTICE } from '@/constants/store';
import type { StoreSettings } from '@/lib/store-settings';

export function publicPaymentNotice(settings: StoreSettings): string {
    const paymentMethods = [
        settings.payments.cash ? 'efectivo' : '',
        settings.payments.transfer ? 'transferencia' : '',
    ].filter(Boolean);

    return paymentMethods.length
        ? `La tienda informa que acepta ${paymentMethods.join(' y ')}. Confirma los detalles directamente con la tienda; el carrito todavía no procesa pagos.`
        : PAYMENT_NOTICE + ' Cuando estén activas, verás los métodos disponibles aquí.';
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
        { q: '¿Cómo podré pagar?', a: publicPaymentNotice(settings) },
        { q: '¿La ropa ya está disponible?', a: 'Estamos preparando una colección más amplia. Los artículos y precios actuales son ejemplos; confirmaremos la disponibilidad real antes de abrir los pagos.' },
        { q: '¿Cómo funcionan los envíos?', a: deliveryAnswer },
        { q: '¿Qué debo saber sobre las proteínas?', a: 'Consulta los ingredientes, alérgenos, porciones y recomendaciones del fabricante. Los suplementos no sustituyen una alimentación equilibrada; si tienes dudas, consulta a un profesional de salud.' },
    ];
}
