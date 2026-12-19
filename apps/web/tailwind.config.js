import tailwindAnimate from 'tailwindcss-animate';

const themeColor = variable => ({ opacityValue = 1 }) =>
    `color-mix(in srgb, var(${variable}) calc(${opacityValue} * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ['class'],
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    theme: {
        container: {
            center: true,
            padding: '2rem',
            screens: {
                '2xl': '1400px',
            },
        },
        extend: {
            colors: {
                border: themeColor('--border'),
                input: themeColor('--input'),
                ring: themeColor('--ring'),
                background: themeColor('--background'),
                foreground: themeColor('--foreground'),
                primary: {
                    DEFAULT: themeColor('--primary'),
                    foreground: themeColor('--primary-foreground'),
                },
                secondary: {
                    DEFAULT: themeColor('--secondary'),
                    foreground: themeColor('--secondary-foreground'),
                },
                destructive: {
                    DEFAULT: themeColor('--destructive'),
                    foreground: themeColor('--destructive-foreground'),
                },
                muted: {
                    DEFAULT: themeColor('--muted'),
                    foreground: themeColor('--muted-foreground'),
                },
                accent: {
                    DEFAULT: themeColor('--accent'),
                    foreground: themeColor('--accent-foreground'),
                },
                popover: {
                    DEFAULT: themeColor('--popover'),
                    foreground: themeColor('--popover-foreground'),
                },
                card: {
                    DEFAULT: themeColor('--card'),
                    foreground: themeColor('--card-foreground'),
                },
                sidebar: {
                    DEFAULT: themeColor('--sidebar-background'),
                    foreground: themeColor('--sidebar-foreground'),
                    primary: themeColor('--sidebar-primary'),
                    'primary-foreground': themeColor('--sidebar-primary-foreground'),
                    accent: themeColor('--sidebar-accent'),
                    'accent-foreground': themeColor('--sidebar-accent-foreground'),
                    border: themeColor('--sidebar-border'),
                    ring: themeColor('--sidebar-ring'),
                },
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)',
            },
            keyframes: {
                'accordion-down': {
                    from: { height: '0' },
                    to: { height: 'var(--radix-accordion-content-height)' },
                },
                'accordion-up': {
                    from: { height: 'var(--radix-accordion-content-height)' },
                    to: { height: '0' },
                },
            },
            animation: {
                'accordion-down': 'accordion-down 0.2s ease-out',
                'accordion-up': 'accordion-up 0.2s ease-out',
            },
        },
    },
    plugins: [tailwindAnimate],
};
