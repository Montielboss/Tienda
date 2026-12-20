export const COLOR_PALETTE_FIELDS = [
    { key: 'color1', cssVariable: '--color-1', label: 'Color 1', description: 'Fondo principal, tarjetas y texto claro de botones.' },
    { key: 'color2', cssVariable: '--color-2', label: 'Color 2', description: 'Bordes y fondos secundarios.' },
    { key: 'color3', cssVariable: '--color-3', label: 'Color 3', description: 'Acentos y detalles decorativos.' },
    { key: 'color4', cssVariable: '--color-4', label: 'Color 4', description: 'Texto secundario y hover de botones.' },
    { key: 'color5', cssVariable: '--color-5', label: 'Color 5', description: 'Texto principal y botones principales.' },
] as const;

export type ColorPaletteKey = (typeof COLOR_PALETTE_FIELDS)[number]['key'];
export type ColorPalette = Record<ColorPaletteKey, string>;
export type BuiltInStorePaletteId = 'verde-impulso' | 'azul-marino' | 'negro-dorado' | 'rojo-deportivo';
export type StorePaletteId = BuiltInStorePaletteId | 'custom' | `custom:${string}`;

export const DEFAULT_COLOR_PALETTE: ColorPalette = {
    color1: '#E4D5B7',
    color2: '#C9B79C',
    color3: '#A78A7F',
    color4: '#6E5B5B',
    color5: '#3F3A3A',
};

export const STORE_PALETTES: Record<BuiltInStorePaletteId, { name: string; colors: ColorPalette }> = {
    'verde-impulso': {
        name: 'Verde Impulso',
        colors: { color1: '#F3F7F1', color2: '#DCE8D8', color3: '#8EAD91', color4: '#4C7051', color5: '#285235' },
    },
    'azul-marino': {
        name: 'Azul Marino',
        colors: { color1: '#EAF2F8', color2: '#C9DCE8', color3: '#8AA9C4', color4: '#3E5C76', color5: '#1D2D44' },
    },
    'negro-dorado': {
        name: 'Negro y Dorado',
        colors: { color1: '#F7F4EC', color2: '#E7DFC9', color3: '#B99B54', color4: '#66552B', color5: '#211E18' },
    },
    'rojo-deportivo': {
        name: 'Rojo Deportivo',
        colors: { color1: '#FFF6F4', color2: '#F3DAD7', color3: '#E37B73', color4: '#A5363A', color5: '#741D29' },
    },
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
