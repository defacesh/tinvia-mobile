import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { isEphemeralId } from '../player/trackIds';

export const MAX_QUEUE_SIZE = 500;

let qidSeq = 0;

function makeEntry(track, manual = false) {
  qidSeq += 1;
  return {
    qid: `q_${Date.now().toString(36)}_${qidSeq}`,
    track,
    manual,
    addedAt: Date.now(),
  };
}

function clampIndex(i, len) {
  if (len <= 0) return -1;
  return Math.max(0, Math.min(i, len - 1));
}

function shuffleArray(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function shuffledTail(entries, currentIndex) {
  if (currentIndex < 0 || currentIndex >= entries.length) {
    return shuffleArray([...entries]);
  }
  const head = entries.slice(0, currentIndex + 1);
  const tail = shuffleArray(entries.slice(currentIndex + 1));
  return head.concat(tail);
}

function windowEntries(entries, currentIndex) {
  if (entries.length <= MAX_QUEUE_SIZE) {
    return { entries, currentIndex: clampIndex(currentIndex, entries.length) };
  }
  const half = Math.floor(MAX_QUEUE_SIZE / 2);
  const start = Math.max(
    0,
    Math.min(entries.length - MAX_QUEUE_SIZE, currentIndex - half)
  );
  return {
    entries: entries.slice(start, start + MAX_QUEUE_SIZE),
    currentIndex: currentIndex - start,
  };
}

function restoreOrder(entries, baseQids, currentQid) {
  if (!baseQids || baseQids.length === 0) return { entries, currentQid };
  const byQid = new Map(entries.map((e) => [e.qid, e]));
  const out = [];
  for (const qid of baseQids) {
    const e = byQid.get(qid);
    if (e) {
      out.push(e);
      byQid.delete(qid);
    }
  }
  for (const e of entries) {
    if (byQid.has(e.qid)) out.push(e);
  }
  const validCurrent =
    currentQid && out.some((e) => e.qid === currentQid)
      ? currentQid
      : out[0]?.qid ?? null;
  return { entries: out, currentQid: validCurrent };
}

function mirror(entries, currentQid) {
  return {
    entries,
    currentQid,
    queue: entries.map((e) => e.track),
    currentIndex: currentQid ? entries.findIndex((e) => e.qid === currentQid) : -1,
  };
}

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
    const mmkv = createMMKV({ id: 'tinvia-player' });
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

export const usePlayerStore = create()(
  persist(
    (set, get) => ({
      entries: [],
      currentQid: null,
      shuffleBaseQids: null,
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      shuffle: false,
      repeat: 'off',
      queueSource: null,
      isReady: false,
      playbackError: null,
      syncingNative: false,

      currentTrack: () => {
        const { queue, currentIndex } = get();
        return currentIndex >= 0 && currentIndex < queue.length
          ? queue[currentIndex]
          : null;
      },

      currentEntry: () => {
        const { entries, currentQid } = get();
        return entries.find((e) => e.qid === currentQid) ?? null;
      },

      upNext: () => {
        const { entries, currentIndex } = get();
        return entries.slice(currentIndex + 1);
      },

      history: () => {
        const { entries, currentIndex } = get();
        return entries.slice(0, Math.max(0, currentIndex));
      },

      setReady: (isReady) => set({ isReady }),

      setQueue: (tracks, startIndex = 0, source = null) => {
        const s = get();
        const baseEntries = tracks.map((t) => makeEntry(t));
        const ordered = s.shuffle
          ? shuffledTail(baseEntries, clampIndex(startIndex, baseEntries.length))
          : baseEntries;
        const { entries, currentIndex } = windowEntries(ordered, startIndex);
        set({
          ...mirror(entries, entries[currentIndex]?.qid ?? null),
          shuffleBaseQids: s.shuffle ? baseEntries.map((e) => e.qid) : null,
          queueSource: source,
          positionMs: 0,
          durationMs: entries[currentIndex]?.track.durationMs ?? 0,
        });
      },

      playTracks: (tracks, startIndex = 0, source = null) => {
        const s = get();
        const baseEntries = tracks.map((t) => makeEntry(t));
        const ordered = s.shuffle
          ? shuffledTail(baseEntries, clampIndex(startIndex, baseEntries.length))
          : baseEntries;
        const { entries, currentIndex } = windowEntries(ordered, startIndex);
        set({
          ...mirror(entries, entries[currentIndex]?.qid ?? null),
          shuffleBaseQids: s.shuffle ? baseEntries.map((e) => e.qid) : null,
          queueSource: source ?? s.queueSource,
          isPlaying: entries.length > 0,
          positionMs: 0,
          durationMs: entries[currentIndex]?.track.durationMs ?? 0,
          playbackError: null,
        });
      },

      playTrack: (track, source = null) => {
        const s = get();
        const existing = s.entries.find((e) => e.track.id === track.id);
        if (existing) {
          set({
            ...mirror(s.entries, existing.qid),
            queueSource: source ?? s.queueSource,
            isPlaying: true,
            positionMs: 0,
            durationMs: existing.track.durationMs ?? s.durationMs,
            playbackError: null,
          });
          return;
        }
        const entry = makeEntry(track, true);
        const entries = [...s.entries];
        let insertAt = s.currentIndex >= 0 ? s.currentIndex + 1 : 0;
        if (entries.length >= MAX_QUEUE_SIZE) {
          entries.splice(
            Math.min(entries.length - 1, Math.max(insertAt, MAX_QUEUE_SIZE - 1)),
            1
          );
          insertAt = Math.min(insertAt, entries.length);
        }
        entries.splice(insertAt, 0, entry);
        set({
          ...mirror(entries, entry.qid),
          queueSource: source ?? s.queueSource,
          isPlaying: true,
          positionMs: 0,
          durationMs: track.durationMs ?? s.durationMs,
          playbackError: null,
        });
      },

      addToQueue: (tracks) => {
        const s = get();
        const room = MAX_QUEUE_SIZE - s.entries.length;
        if (room <= 0 || tracks.length === 0) return;
        const entries = [
          ...s.entries,
          ...tracks.slice(0, room).map((t) => makeEntry(t, true)),
        ];
        set(mirror(entries, s.currentQid));
      },

      playNext: (tracks) => {
        const s = get();
        const room = MAX_QUEUE_SIZE - s.entries.length;
        if (tracks.length === 0) return;
        const items = tracks.slice(0, Math.max(room, 0)).map((t) => makeEntry(t, true));
        if (s.currentIndex < 0) {
          const entries = items.length
            ? items
            : tracks.slice(0, MAX_QUEUE_SIZE).map((t) => makeEntry(t, true));
          set({ ...mirror(entries, entries[0]?.qid ?? null) });
          return;
        }
        if (items.length === 0) return;
        const entries = [...s.entries];
        entries.splice(s.currentIndex + 1, 0, ...items);
        set(mirror(entries, s.currentQid));
      },

      removeFromQueue: (index) => {
        const s = get();
        if (index < 0 || index >= s.entries.length) return;
        const removed = s.entries[index];
        const entries = s.entries.filter((_, i) => i !== index);
        if (entries.length === 0) {
          set({
            ...mirror([], null),
            isPlaying: false,
            positionMs: 0,
            durationMs: 0,
            shuffleBaseQids: null,
          });
          return;
        }
        const currentQid =
          removed.qid === s.currentQid
            ? entries[Math.min(index, entries.length - 1)]?.qid ?? entries[0].qid
            : s.currentQid;
        set({
          ...mirror(entries, currentQid),
          durationMs:
            entries.find((e) => e.qid === currentQid)?.track.durationMs ?? s.durationMs,
        });
      },

      moveInQueue: (from, to) => {
        const s = get();
        if (
          from === to ||
          from < 0 ||
          to < 0 ||
          from >= s.entries.length ||
          to >= s.entries.length
        ) {
          return;
        }
        const entries = [...s.entries];
        const [item] = entries.splice(from, 1);
        entries.splice(to, 0, item);
        set(mirror(entries, s.currentQid));
      },

      clearQueue: () =>
        set({
          ...mirror([], null),
          isPlaying: false,
          positionMs: 0,
          durationMs: 0,
          shuffleBaseQids: null,
        }),

      setCurrentIndex: (index, { preservePosition = false, isPlaying = true } = {}) => {
        const s = get();
        const entry = s.entries[index];
        if (!entry) return;
        set({
          ...mirror(s.entries, entry.qid),
          isPlaying,
          positionMs: preservePosition ? s.positionMs : 0,
          durationMs: entry.track.durationMs ?? s.durationMs,
        });
      },

      next: () => {
        const s = get();
        const { entries, currentIndex, repeat } = s;
        if (entries.length === 0) return -1;
        if (repeat === 'one') {
          set({ positionMs: 0, isPlaying: true });
          return currentIndex;
        }
        const nextIndex = currentIndex + 1;
        if (nextIndex < entries.length) {
          const e = entries[nextIndex];
          set({
            ...mirror(entries, e.qid),
            positionMs: 0,
            durationMs: e.track.durationMs ?? s.durationMs,
            isPlaying: true,
          });
          return nextIndex;
        }
        if (repeat === 'all') {
          const e = entries[0];
          set({
            ...mirror(entries, e.qid),
            positionMs: 0,
            durationMs: e.track.durationMs ?? s.durationMs,
            isPlaying: true,
          });
          return 0;
        }
        set({ isPlaying: false });
        return -1;
      },

      prev: () => {
        const s = get();
        const { entries, currentIndex, positionMs } = s;
        if (entries.length === 0) return -1;
        if (positionMs > 3000) {
          set({ positionMs: 0 });
          return currentIndex;
        }
        const prevIndex = currentIndex - 1;
        if (prevIndex >= 0) {
          const e = entries[prevIndex];
          set({
            ...mirror(entries, e.qid),
            positionMs: 0,
            durationMs: e.track.durationMs ?? s.durationMs,
            isPlaying: true,
          });
          return prevIndex;
        }
        if (s.repeat === 'all') {
          const idx = entries.length - 1;
          const e = entries[idx];
          set({
            ...mirror(entries, e.qid),
            positionMs: 0,
            durationMs: e.track.durationMs ?? s.durationMs,
            isPlaying: true,
          });
          return idx;
        }
        set({ positionMs: 0 });
        return currentIndex;
      },

      togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
      setPlaying: (isPlaying) => set({ isPlaying }),
      setProgress: (positionMs, durationMs) =>
        set((s) => ({ positionMs, durationMs: durationMs ?? s.durationMs })),
      setPlaybackError: (playbackError) => set({ playbackError }),
      setSyncingNative: (syncingNative) => set({ syncingNative }),

      setShuffle: (shuffle) => {
        const s = get();
        if (shuffle === s.shuffle) return;
        if (shuffle) {
          const entries = shuffledTail(s.entries, s.currentIndex);
          set({
            shuffle: true,
            shuffleBaseQids: s.entries.map((e) => e.qid),
            ...mirror(entries, s.currentQid),
          });
        } else {
          const restored = restoreOrder(s.entries, s.shuffleBaseQids, s.currentQid);
          set({
            shuffle: false,
            shuffleBaseQids: null,
            ...mirror(restored.entries, restored.currentQid),
          });
        }
      },

      toggleShuffle: () => get().setShuffle(!get().shuffle),

      setRepeat: (repeat) => set({ repeat }),
      cycleRepeat: () =>
        set((s) => {
          const order = ['off', 'all', 'one'];
          return { repeat: order[(order.indexOf(s.repeat) + 1) % order.length] };
        }),
    }),
    {
      name: 'tinvia-player',
      storage: createJSONStorage(() => getStorage()),
      version: 2,
      migrate: (persisted) => {
        if (!persisted) return persisted;
        if (Array.isArray(persisted.entries)) {
          return persisted;
        }
        const queue = (persisted.queue || []).filter((t) => !isEphemeralId(t.id));
        const entries = queue.map((t) => makeEntry(t));
        const currentQid =
          persisted.currentIndex >= 0 && entries[persisted.currentIndex]
            ? entries[persisted.currentIndex].qid
            : entries[0]?.qid ?? null;
        return {
          entries,
          currentQid,
          shuffle: !!persisted.shuffle,
          shuffleBaseQids: null,
          repeat: persisted.repeat || 'off',
          queueSource: persisted.queueSource ?? null,
        };
      },
      merge: (persisted, current) => {
        const entries = (persisted?.entries ?? []).filter(
          (e) => e?.track && !isEphemeralId(e.track.id)
        );
        const keepQid =
          persisted?.currentQid && entries.some((e) => e.qid === persisted.currentQid)
            ? persisted.currentQid
            : entries[0]?.qid ?? null;
        return {
          ...current,
          ...persisted,
          ...mirror(entries, keepQid),
          isPlaying: false,
          positionMs: 0,
          durationMs: entries.find((e) => e.qid === keepQid)?.track.durationMs ?? 0,
        };
      },
      partialize: (s) => {
        const entries = (s.entries || []).filter(
          (e) => e?.track && !isEphemeralId(e.track.id)
        );
        const currentQid = entries.some((e) => e.qid === s.currentQid)
          ? s.currentQid
          : entries[0]?.qid ?? null;
        return {
          entries,
          currentQid,
          shuffle: s.shuffle,
          shuffleBaseQids: s.shuffleBaseQids,
          repeat: s.repeat,
          queueSource: s.queueSource?.kind === 'external' ? null : s.queueSource,
        };
      },
    }
  )
);
