import { Link } from 'react-router';
import { legalResponsible } from '@/constants/legal';

export type LegalKind = 'privacy' | 'terms' | 'shipping';
const titles: Record<LegalKind, string> = {
    privacy: 'Aviso de privacidad',
    terms: 'Términos y condiciones',
    shipping: 'Envíos y devoluciones',
};

export function LegalPage({ kind }: { kind: LegalKind }) {
    const { name, email, city, address } = legalResponsible;
    const contact = <a className="underline" href={'mailto:' + email}>{email}</a>;
    return (
        <main className="site-width py-12 sm:py-16">
            <article className="max-w-3xl space-y-6 text-sm leading-7 text-foreground sm:text-base">
                <Link to="/" className="inline-block text-sm underline">Volver al inicio</Link>
                <h1 className="section-title">{titles[kind]}</h1>
                <p className="border border-border p-3 text-sm">Texto base. Los datos del responsable son de prueba y deben sustituirse antes de su uso definitivo.</p>
                {kind === 'privacy' && <>
                    <section><h2 className="mb-2 text-xl font-bold">Responsable</h2><p>{name}, con domicilio en {address}, {city}, México, es responsable del tratamiento de los datos personales que nos compartes. Puedes contactarnos en {contact}.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Datos y finalidades</h2><p>Al solicitar un pedido por WhatsApp podemos recibir tu nombre, número de teléfono y los datos de entrega que decidas proporcionar. Tratamos estos datos para atender consultas, confirmar y entregar pedidos, gestionar pagos, devoluciones y cumplir obligaciones legales. El registro del pedido puede incluir folio, productos e importes.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Servicios y conservación</h2><p>WhatsApp interviene cuando decides abrir la conversación. Utilizamos servicios de alojamiento y almacenamiento para operar la tienda. Los datos se conservan durante el tiempo necesario para atender el pedido y cumplir las obligaciones aplicables. Cualquier comunicación a terceros se limitará a lo necesario y a los supuestos permitidos por la ley.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Derechos ARCO</h2><p>Puedes solicitar acceso, rectificación, cancelación u oposición, así como la revocación del consentimiento cuando proceda, escribiendo a {contact}. Indica tu nombre, un medio de respuesta, el derecho que deseas ejercer y la información necesaria para localizar tus datos. Te responderemos conforme a los plazos legales y podremos solicitar acreditación de identidad por un medio adecuado.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Cookies y cambios</h2><p>La tienda utiliza almacenamiento local para recordar preferencias y mantener el carrito. Puedes gestionarlo desde tu navegador. Publicaremos los cambios de este aviso en esta página.</p></section>
                </>}
                {kind === 'terms' && <>
                    <section><h2 className="mb-2 text-xl font-bold">Proveedor y pedidos</h2><p>La tienda es operada por {name}, en {address}, {city}, México. Contacto {contact}. Puedes seleccionar productos y enviar tu solicitud por WhatsApp. Antes de confirmar se informarán disponibilidad, precio total en MXN, envío y forma de pago.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Precios y pagos</h2><p>Los precios se muestran en el catálogo. Los costos adicionales aplicables se comunicarán antes de confirmar la compra. Las formas de pago disponibles se informarán durante la atención del pedido. Si existe una diferencia de precio o disponibilidad, te pediremos confirmar las condiciones antes de continuar.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Entrega y atención</h2><p>Las condiciones de entrega se acuerdan al confirmar el pedido. Consulta <Link className="underline" to="/envios-y-devoluciones">Envíos y devoluciones</Link> para solicitar ayuda, cambios o reembolsos cuando correspondan.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Derechos del consumidor</h2><p>Estas condiciones se interpretan conforme a la legislación mexicana y respetan los derechos irrenunciables de las personas consumidoras. Puedes presentar una reclamación ante la tienda o acudir a la Procuraduría Federal del Consumidor.</p></section>
                </>}
                {kind === 'shipping' && <>
                    <section><h2 className="mb-2 text-xl font-bold">Envíos</h2><p>{name}, en {address}, {city}, México, coordina las entregas por WhatsApp. Antes de confirmar tu pedido te informaremos la cobertura, el costo de envío y el plazo estimado según tu ubicación y disponibilidad.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Problemas con la entrega</h2><p>Si recibes un producto distinto, dañado o incompleto, comunícate a {contact} con tu folio y una descripción del problema. Si es posible, adjunta fotografías para facilitar la revisión.</p></section>
                    <section><h2 className="mb-2 text-xl font-bold">Devoluciones y reembolsos</h2><p>Solicita atención a {contact} indicando tu folio y motivo. Revisaremos el caso y te comunicaremos el procedimiento, incluidos los costos que legalmente correspondan. Se respetarán los derechos de revocación, garantía, reposición y devolución aplicables conforme a la legislación mexicana. Ninguna condición limita tus derechos ante PROFECO.</p></section>
                </>}
                <nav aria-label="Documentos legales" className="flex flex-wrap gap-4 border-t border-border pt-4 text-sm">
                    <Link className="underline" to="/aviso-de-privacidad">Aviso de privacidad</Link>
                    <Link className="underline" to="/terminos-y-condiciones">Términos y condiciones</Link>
                    <Link className="underline" to="/envios-y-devoluciones">Envíos y devoluciones</Link>
                </nav>
            </article>
        </main>
    );
}
