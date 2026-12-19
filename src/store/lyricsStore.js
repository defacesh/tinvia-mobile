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
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { createMMKV } = require('react-native-mmkv');
        const mmkv = createMMKV({ id: 'tinvia-lyrics' });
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
export const useLyricsStore = create()(persist((set, get) => ({
    byTrackId: {},
    setLyrics: (trackId, value) => set((s) => {
        const byTrackId = { ...s.byTrackId, [trackId]: value };
        const keys = Object.keys(byTrackId);
        // Bounded cache: drop the oldest entries.
        for (let i = 0; i < keys.length - 200; i++)
            delete byTrackId[keys[i]];
        return { byTrackId };
    }),
    getCached: (trackId) => get().byTrackId[trackId],
}), {
    name: 'tinvia-lyrics',
    storage: createJSONStorage(() => getStorage()),
    partialize: (s) => ({ byTrackId: s.byTrackId }),
}));
