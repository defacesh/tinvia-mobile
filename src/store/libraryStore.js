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
    const mmkv = createMMKV({ id: 'tinvia-library' });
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

function buildAlbums(tracks) {
  const map = new Map();
  for (const t of tracks) {
    const albumTitle = t.album || 'Unknown Album';
    const artistName = t.artist || 'Unknown Artist';
    const key = `${albumTitle}__${artistName}`;
    const existing = map.get(key);
    if (existing) {
      existing.trackCount += 1;
      if (!existing.artworkUri && t.artworkUri) {
        existing.artworkUri = t.artworkUri;
      }
    } else {
      map.set(key, {
        id: key,
        title: albumTitle,
        artist: artistName,
        artworkUri: t.artworkUri ?? null,
        trackCount: 1,
      });
    }
  }
  return [...map.values()].sort((a, b) =>
    a.title.localeCompare(b.title, 'tr', { sensitivity: 'base' })
  );
}

function buildArtists(tracks, artistImages = {}) {
  const map = new Map();
  for (const t of tracks) {
    const name = t.artist || 'Unknown Artist';
    const albumKey = t.album || 'Unknown Album';
    const existing = map.get(name);
    if (existing) {
      existing.trackCount += 1;
      existing.albums.add(albumKey);
      if (!existing.artworkUri && t.artworkUri) {
        existing.artworkUri = t.artworkUri;
      }
    } else {
      map.set(name, {
        id: name,
        name,
        artworkUri: t.artworkUri ?? null,
        trackCount: 1,
        albumCount: 1,
        albums: new Set([albumKey]),
      });
    }
  }
  return [...map.values()]
    .map(({ albums, ...a }) => ({
      ...a,
      albumCount: albums.size,
      artworkUri: artistImages[a.name] || a.artworkUri || null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' }));
}

export const useLibraryStore = create()(
  persist(
    (set, get) => ({
      tracks: [],
      albums: [],
      artists: [],
      likedIds: {},
      recentlyPlayedIds: [],
      playCounts: {},
      artistImages: {},
      isScanning: false,
      hasPermission: null,
      canAskAgain: true,
      scanError: null,
      lastScanAt: null,

      setTracks: (tracks) => {
        const { likedIds, artistImages } = get();
        const safeTracks = Array.isArray(tracks) ? tracks : [];
        const withLiked = safeTracks.map((t) =>
          likedIds[t.id] ? { ...t, liked: true } : { ...t, liked: false }
        );
        set({
          tracks: withLiked,
          albums: buildAlbums(withLiked),
          artists: buildArtists(withLiked, artistImages),
        });
      },

      setScanning: (isScanning) => set({ isScanning }),

      setPermission: (hasPermission, canAskAgain) =>
        set({
          hasPermission,
          ...(typeof canAskAgain === 'boolean' ? { canAskAgain } : {}),
        }),

      setScanError: (scanError) => set({ scanError }),
      setLastScanAt: (lastScanAt) => set({ lastScanAt }),

      setArtistImage: (name, url) =>
        set((s) => {
          if (!name || !url || s.artistImages[name] === url) return s;
          const artistImages = { ...s.artistImages, [name]: url };
          return {
            artistImages,
            artists: buildArtists(s.tracks, artistImages),
          };
        }),

      toggleLike: (id) =>
        set((s) => {
          if (!id) return s;
          const likedIds = { ...s.likedIds };
          if (likedIds[id]) delete likedIds[id];
          else likedIds[id] = true;
          const tracks = s.tracks.map((t) =>
            t.id === id ? { ...t, liked: !!likedIds[id] } : t
          );
          return { likedIds, tracks };
        }),

      markPlayed: (id) =>
        set((s) => {
          if (!id) return s;
          const next = [id, ...s.recentlyPlayedIds.filter((x) => x !== id)].slice(0, 100);
          const playCounts = {
            ...s.playCounts,
            [id]: (s.playCounts[id] ?? 0) + 1,
          };
          return { recentlyPlayedIds: next, playCounts };
        }),

      clearFavorites: () =>
        set((s) => {
          const tracks = s.tracks.map((t) => ({ ...t, liked: false }));
          return {
            likedIds: {},
            tracks,
            albums: buildAlbums(tracks),
            artists: buildArtists(tracks, s.artistImages),
          };
        }),

      clearRecentlyPlayed: () => set({ recentlyPlayedIds: [] }),

      clearLibrary: () => set({ tracks: [], albums: [], artists: [], lastScanAt: null }),
    }),
    {
      name: 'tinvia-library',
      storage: createJSONStorage(() => getStorage()),
      partialize: (s) => ({
        likedIds: s.likedIds,
        recentlyPlayedIds: s.recentlyPlayedIds,
        playCounts: s.playCounts,
        lastScanAt: s.lastScanAt,
        artistImages: s.artistImages,
      }),
    }
  )
);
