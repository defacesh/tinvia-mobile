import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { resolveColors } from './tokens';
import { useSettingsStore } from '../store/settingsStore';
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
    const system = useColorScheme();
    const mode = useSettingsStore((s) => s.themeMode);
    const accentId = useSettingsStore((s) => s.accentId);
    const value = useMemo(() => {
        const isDark = mode === 'system' ? system !== 'light' : mode === 'dark';
        return {
            colors: resolveColors(isDark ? 'dark' : 'light', accentId),
            isDark,
            mode,
            accentId,
        };
    }, [mode, system, accentId]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx)
        throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}
