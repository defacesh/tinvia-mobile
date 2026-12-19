import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const MAX_CACHED_LYRICS = 200;
const memory = new Map();

const fallbackStorage = {
  getItem: (name) => memory.get(name) ?? null,
  setItem: (name, value) => {
    memory.set(name, value);
  },
  removeItem: (name) => {
    memory.delete(name);
  },
};

function getStorage() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createMMKV } = require('react-native-mmkv');
    const mmkv = createMMKV({ id: 'tinvia-lyrics' });
    return {
      getItem: (name) => mmkv.getString(name) ?? null,
      setItem: (name, value) => {
        mmkv.set(name, value);
      },
      removeItem: (name) => {
        mmkv.remove(name);
      },
    };
  } catch {
    return fallbackStorage;
  }
}

export const useLyricsStore = create()(
  persist(
    (set, get) => ({
      byTrackId: {},

      setLyrics: (trackId, value) =>
        set((s) => {
          if (!trackId) return s;
          const next = {};
          for (const [k, v] of Object.entries(s.byTrackId)) {
            if (k !== trackId) next[k] = v;
          }
          next[trackId] = value;

          const keys = Object.keys(next);
          if (keys.length > MAX_CACHED_LYRICS) {
            const dropCount = keys.length - MAX_CACHED_LYRICS;
            for (let i = 0; i < dropCount; i += 1) {
              delete next[keys[i]];
            }
          }

          return { byTrackId: next };
        }),

      getCached: (trackId) => (trackId ? get().byTrackId[trackId] : undefined),

      removeLyrics: (trackId) =>
        set((s) => {
          if (!trackId || !(trackId in s.byTrackId)) return s;
          const next = { ...s.byTrackId };
          delete next[trackId];
          return { byTrackId: next };
        }),

      clearLyrics: () => set({ byTrackId: {} }),
    }),
    {
      name: 'tinvia-lyrics',
      storage: createJSONStorage(() => getStorage()),
      partialize: (s) => ({ byTrackId: s.byTrackId }),
    }
  )
);
