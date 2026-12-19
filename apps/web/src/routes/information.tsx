import type { Route } from './+types/information';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { StoreInformation } from '@/components/information/store-information';
export function meta({ matches, location }: Route.MetaArgs) { return seo({ matches, location }, { title: 'Información, pagos y privacidad — Impulso Market', description: 'Consulta el estado de la tienda, los próximos métodos de pago, la información de envíos y nuestras preferencias de privacidad y cookies.', image: HERO_IMAGE }); }
export default function Information() { return <main><StoreInformation /></main>; }
