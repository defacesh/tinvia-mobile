import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
const memory = new Map();
const fallbackStorage = {
    getItem: (name) => memory.get(name) ?? null,
    setItem: (name, value) => { memory.set(name, value); },
    removeItem: (name) => { memory.delete(name); },
};
function getStorage() {
    try {
        // MMKV is fastest for small key-value settings.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { createMMKV } = require('react-native-mmkv');
        const mmkv = createMMKV({ id: 'tinvia-settings' });
        return {
            getItem: (name) => mmkv.getString(name) ?? null,
            setItem: (name, value) => { mmkv.set(name, value); },
            removeItem: (name) => { mmkv.remove(name); },
        };
    }
    catch {
        return fallbackStorage;
    }
}
export const useSettingsStore = create()(persist((set) => ({
    themeMode: 'dark',
    accentId: 'rose',
    language: 'tr',
    hasOnboarded: false,
    miniPlayerStyle: 'bar',
    libraryViewMode: 'list',
    navBarStyle: 'default',
    sleepTimerEndsAt: null,
    playbackRate: 1,
    setThemeMode: (themeMode) => set({ themeMode }),
    setAccentId: (accentId) => set({ accentId }),
    setLanguage: (language) => set({ language }),
    setOnboarded: (hasOnboarded) => set({ hasOnboarded }),
    setMiniPlayerStyle: (miniPlayerStyle) => set({ miniPlayerStyle }),
    setLibraryViewMode: (libraryViewMode) => set({ libraryViewMode }),
    setNavBarStyle: (navBarStyle) => set({ navBarStyle }),
    setSleepTimer: (minutes) => set({ sleepTimerEndsAt: minutes ? Date.now() + minutes * 60_000 : null }),
    setPlaybackRate: (playbackRate) => set({ playbackRate }),
}), {
    name: 'tinvia-settings',
    storage: createJSONStorage(() => getStorage()),
    partialize: (s) => ({
        themeMode: s.themeMode,
        accentId: s.accentId,
        language: s.language,
        hasOnboarded: s.hasOnboarded,
        miniPlayerStyle: s.miniPlayerStyle,
        libraryViewMode: s.libraryViewMode,
        navBarStyle: s.navBarStyle,
        playbackRate: s.playbackRate,
    }),
}));
