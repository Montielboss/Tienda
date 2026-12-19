export const COLOR_PALETTE_FIELDS = [
    { key: 'color1', cssVariable: '--color-1', label: 'Color 1', description: 'Fondo principal, tarjetas y texto claro de botones.' },
    { key: 'color2', cssVariable: '--color-2', label: 'Color 2', description: 'Bordes y fondos secundarios.' },
    { key: 'color3', cssVariable: '--color-3', label: 'Color 3', description: 'Acentos y detalles decorativos.' },
    { key: 'color4', cssVariable: '--color-4', label: 'Color 4', description: 'Texto secundario y hover de botones.' },
    { key: 'color5', cssVariable: '--color-5', label: 'Color 5', description: 'Texto principal y botones principales.' },
] as const;

export type ColorPaletteKey = (typeof COLOR_PALETTE_FIELDS)[number]['key'];
export type ColorPalette = Record<ColorPaletteKey, string>;

export const DEFAULT_COLOR_PALETTE: ColorPalette = {
    color1: '#E4D5B7',
    color2: '#C9B79C',
    color3: '#A78A7F',
    color4: '#6E5B5B',
    color5: '#3F3A3A',
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidPaletteColor(value: string): boolean {
    const color = value.trim();
    return Boolean(color)
        && color.length <= 64
        && color.toLowerCase() !== 'transparent'
        && color.toLowerCase() !== 'currentcolor'
        && typeof CSS !== 'undefined'
        && CSS.supports('color', color);
}

export function normalizeColorPalette(value: unknown): ColorPalette {
    const paletteData = isRecord(value) ? value : {};

    return COLOR_PALETTE_FIELDS.reduce((palette, field) => {
        const color = paletteData[field.key];
        palette[field.key] = typeof color === 'string' && isValidPaletteColor(color)
            ? color.trim()
            : DEFAULT_COLOR_PALETTE[field.key];
        return palette;
    }, { ...DEFAULT_COLOR_PALETTE });
}

export function applyColorPalette(palette: ColorPalette): void {
    for (const field of COLOR_PALETTE_FIELDS) {
        document.documentElement.style.setProperty(field.cssVariable, palette[field.key]);
    }
}
