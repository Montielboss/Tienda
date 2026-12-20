/**
 * `href`s for the ways a visitor reaches the business: call, email, WhatsApp,
 * directions. WhatsApp numbers without a country prefix default to Mexico (+52).
 */

const digitsOnly = (value: string) => value.replace(/\D/g, '');

export const normalizeWhatsAppPhone = (phone: string): string => {
    const digits = digitsOnly(phone);
    if (!digits) return '';
    return phone.trim().startsWith('+') || digits.length > 10 ? digits : `52${digits}`;
};

/** `telHref('+370 612 34567')` → `"tel:+37061234567"` */
export const telHref = (phone: string): string => {
    const isInternational = phone.trim().startsWith('+');

    return `tel:${isInternational ? '+' : ''}${digitsOnly(phone)}`;
};

/**
 * Encoded with `encodeURIComponent`, not `URLSearchParams`: mail clients show the
 * `+` that `URLSearchParams` uses for spaces literally.
 */
export const mailtoHref = ({ email, subject, body }: { email: string; subject?: string; body?: string }): string => {
    const params = [
        subject && `subject=${encodeURIComponent(subject)}`,
        body && `body=${encodeURIComponent(body)}`,
    ].filter(Boolean);

    return `mailto:${email}${params.length ? `?${params.join('&')}` : ''}`;
};

/**
 * Opens a WhatsApp chat with an optional prefilled message.
 *
 * `whatsappUrl({ phone: '+370 612 34567', text: 'Hi! I would like to book a table.' })`
 */
export const whatsappUrl = ({ phone, text }: { phone: string; text?: string }): string =>
    `https://wa.me/${normalizeWhatsAppPhone(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/** Directions or a pin for an address or place name, in whatever maps app the visitor uses. */
export const mapsUrl = ({ query }: { query: string }): string =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
