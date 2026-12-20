import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { openCookiePreferences } from '@/lib/cookie-consent';
import { PAYMENT_NOTICE } from '@/constants/store';
import { whatsappUrl } from '@/lib/contact-links';
import { useStoreSettings } from '@/hooks/use-store-settings';

export function StoreInformation() {
    const { settings, error } = useStoreSettings();
    const paymentMethods = [
        settings.payments.cash ? 'Efectivo' : '',
        settings.payments.transfer ? 'Transferencia' : '',
    ].filter(Boolean);
    const orderDetails = [
        settings.orders.shippingCost !== null ? `Costo de envío: $${settings.orders.shippingCost.toFixed(2)} MXN.` : '',
        settings.orders.freeShippingFrom !== null ? `Envío gratis desde $${settings.orders.freeShippingFrom.toFixed(2)} MXN.` : '',
        settings.orders.deliveryHours ? `Horario: ${settings.orders.deliveryHours}.` : '',
        settings.orders.deliveryZones ? `Zonas de entrega: ${settings.orders.deliveryZones}.` : '',
    ].filter(Boolean);

    return (
        <section className="site-width py-14">
            <div className="max-w-3xl">
                <Link to="/" className="mb-8 inline-flex min-h-11 items-center gap-2 text-xs text-muted-foreground"><ArrowLeft size={14} /> Volver al inicio</Link>
                <p className="eyebrow mb-4 text-muted-foreground">ANTES DE COMPRAR</p>
                <h1 className="section-title mb-10">Información de {settings.store.name}.</h1>
                <div className="space-y-8 text-sm leading-7 text-muted-foreground">
                    {error && <p role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm">No se pudo cargar la información actualizada de la tienda.</p>}
                    <section>
                        <h2 className="mb-3 text-xl font-semibold text-foreground">La tienda</h2>
                        <p>{settings.store.description}</p>
                    </section>
                    <section>
                        <h2 className="mb-3 text-xl font-semibold text-foreground">Pedidos y entregas</h2>
                        {orderDetails.length ? <ul className="list-disc space-y-1 pl-5">{orderDetails.map(detail => <li key={detail}>{detail}</li>)}</ul> : <p>La información de entregas todavía no está disponible.</p>}
                        {settings.orders.whatsappPhone && <a className="outline-button mt-4" href={whatsappUrl({ phone: settings.orders.whatsappPhone, text: `Hola, quiero hacer un pedido en ${settings.store.name}.` })} target="_blank" rel="noreferrer">Pedir por WhatsApp</a>}
                    </section>
                    <section>
                        <h2 className="mb-3 text-xl font-semibold text-foreground">Pagos</h2>
                        {paymentMethods.length ? (
                            <>
                                <p>Métodos informados por la tienda: {paymentMethods.join(' y ')}.</p>
                                {settings.payments.transfer && settings.payments.transferDetails && <p className="mt-3 whitespace-pre-line">{settings.payments.transferDetails}</p>}
                                <p className="mt-3">La tienda todavía no procesa pedidos ni pagos desde el carrito. Confirma los detalles directamente con la tienda antes de realizar un pago.</p>
                            </>
                        ) : <p>{PAYMENT_NOTICE}</p>}
                    </section>
                    <section>
                        <h2 className="mb-3 text-xl font-semibold text-foreground">Privacidad y cookies</h2>
                        <p>El carrito se guarda en tu navegador para conservar tu selección. Al realizar una compra, el checkout de la tienda solicitará los datos necesarios para procesar el pedido. Los datos de tarjeta se introducen en el checkout, no en las páginas de esta tienda.</p>
                        <p className="mt-3">Puedes aceptar o rechazar las cookies opcionales de analítica, marketing y analítica de la plataforma. Hostinger utiliza Amplitude para entender y mejorar la tienda y el pago sin identificarte directamente.</p>
                        <button className="outline-button mt-4" onClick={openCookiePreferences}>Configurar cookies</button>
                    </section>
                    <section>
                        <h2 className="mb-3 text-xl font-semibold text-foreground">Uso de suplementos</h2>
                        <p>Revisa los ingredientes, alérgenos y advertencias del fabricante. Los suplementos no sustituyen una dieta equilibrada. Consulta con un profesional de salud si tienes alguna condición médica o duda sobre su uso.</p>
                    </section>
                </div>
            </div>
        </section>
    );
}
