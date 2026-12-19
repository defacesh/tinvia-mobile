import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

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
    const mmkv = createMMKV({ id: 'tinvia-playlists' });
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

let seq = 0;

function newId() {
  seq += 1;
  return `pl_${Date.now().toString(36)}_${seq}`;
}

export const usePlaylistStore = create()(
  persist(
    (set) => ({
      playlists: [],

      create: (name) => {
        const now = Date.now();
        const title = String(name ?? '').trim() || 'Playlist';
        const playlist = {
          id: newId(),
          name: title,
          trackIds: [],
          coverUri: null,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ playlists: [playlist, ...s.playlists] }));
        return playlist;
      },

      rename: (id, name) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id
              ? { ...p, name: String(name ?? '').trim() || p.name, updatedAt: Date.now() }
              : p
          ),
        })),

      remove: (id) =>
        set((s) => ({
          playlists: s.playlists.filter((p) => p.id !== id),
        })),

      addTracks: (id, trackIds) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== id) return p;
            const seen = new Set(p.trackIds);
            const next = [...p.trackIds];
            for (const tid of trackIds ?? []) {
              if (tid && !seen.has(tid)) {
                seen.add(tid);
                next.push(tid);
              }
            }
            return { ...p, trackIds: next, updatedAt: Date.now() };
          }),
        })),

      setCover: (id, coverUri) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id ? { ...p, coverUri: coverUri ?? null, updatedAt: Date.now() } : p
          ),
        })),

      removeTrack: (id, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id
              ? {
                  ...p,
                  trackIds: p.trackIds.filter((x) => x !== trackId),
                  updatedAt: Date.now(),
                }
              : p
          ),
        })),
    }),
    {
      name: 'tinvia-playlists',
      storage: createJSONStorage(() => getStorage()),
      partialize: (s) => ({ playlists: s.playlists }),
    }
  )
);
