/**
 * Tinvia Mobile design tokens.
 * Same design language as Tinvia Desktop (semantic colors, radius, spacing),
 * intentionally simplified (no glass/blur/layout-preset engine).
 */
export const ACCENT_PRESETS = [
    { id: 'rose', label: 'Rose', value: '#f43f5e' },
    { id: 'amber', label: 'Amber', value: '#e2b485' },
    { id: 'emerald', label: 'Emerald', value: '#34d399' },
    { id: 'violet', label: 'Violet', value: '#a78bfa' },
    { id: 'sky', label: 'Sky', value: '#38bdf8' },
    { id: 'mono', label: 'Mono', value: '#e4e4e7' },
];
const darkBase = {
    bg: '#0e0e10',
    bgSurface: '#161619',
    surface1: '#1a1a1e',
    surface2: '#232328',
    surface3: '#2d2d33',
    border: 'rgba(244,244,246,0.13)',
    borderSubtle: 'rgba(244,244,246,0.08)',
    text: '#f4f4f6',
    textSecondary: 'rgba(244,244,246,0.72)',
    textTertiary: 'rgba(244,244,246,0.45)',
    danger: '#ff7a8a',
    success: '#5fd4a0',
};
const lightBase = {
    bg: '#f6f6f7',
    bgSurface: '#ffffff',
    surface1: '#f0f0f2',
    surface2: '#e8e8eb',
    surface3: '#dddee2',
    border: 'rgba(20,20,24,0.12)',
    borderSubtle: 'rgba(20,20,24,0.08)',
    text: '#18181b',
    textSecondary: 'rgba(24,24,27,0.72)',
    textTertiary: 'rgba(24,24,27,0.46)',
    danger: '#dc3a4a',
    success: '#1f9d67',
};
function hexToRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m)
        return [244, 63, 94];
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}
function contrastOn(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return L > 0.45 ? '#18181b' : '#f4f4f6';
}
export function resolveColors(mode, accentId) {
    const base = mode === 'dark' ? darkBase : lightBase;
    const accent = ACCENT_PRESETS.find((a) => a.id === accentId)?.value ?? ACCENT_PRESETS[0].value;
    const [r, g, b] = hexToRgb(accent);
    return {
        ...base,
        accent,
        accentSoft: `rgba(${r},${g},${b},0.16)`,
        accentContrast: contrastOn(accent),
    };
}
export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
};
export const radius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 22,
    pill: 999,
};
export const type = {
    title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
    h2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
    h3: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
    body: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
    bodyMedium: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
    small: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
    caption: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
};
