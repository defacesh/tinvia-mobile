import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { isEphemeralId } from '../player/trackIds';
export const MAX_QUEUE_SIZE = 500;
function clampIndex(i, len) {
    if (len <= 0)
        return -1;
    return Math.max(0, Math.min(i, len - 1));
}
// Keep the selected track inside a capped window when the queue is too large.
function windowQueue(tracks, startIndex) {
    if (tracks.length <= MAX_QUEUE_SIZE)
        return { queue: tracks, index: clampIndex(startIndex, tracks.length) };
    const half = Math.floor(MAX_QUEUE_SIZE / 2);
    const start = Math.max(0, Math.min(tracks.length - MAX_QUEUE_SIZE, startIndex - half));
    return { queue: tracks.slice(start, start + MAX_QUEUE_SIZE), index: startIndex - start };
}
function restoreShuffleOrder(s) {
    if (!s.preShuffleOrder)
        return {};
    const currentTrackId = s.currentIndex >= 0 ? s.queue[s.currentIndex]?.id : null;
    const byId = new Map(s.queue.map((t) => [t.id, t]));
    const restored = [];
    for (const id of s.preShuffleOrder) {
        const tr = byId.get(id);
        if (tr) {
            restored.push(tr);
            byId.delete(id);
        }
    }
    // Append anything not in the saved order (newly added tracks).
    for (const tr of s.queue)
        if (byId.has(tr.id))
            restored.push(tr);
    const idx = currentTrackId ? restored.findIndex((t) => t.id === currentTrackId) : s.currentIndex;
    return { queue: restored, currentIndex: clampIndex(idx, restored.length) };
}
function shuffleRest(queue, currentIndex) {
    if (currentIndex < 0 || currentIndex >= queue.length)
        return [...queue];
    const head = queue.slice(0, currentIndex + 1);
    const tail = queue.slice(currentIndex + 1);
    for (let i = tail.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tail[i], tail[j]] = [tail[j], tail[i]];
    }
    return head.concat(tail);
}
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
        const mmkv = createMMKV({ id: 'tinvia-player' });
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
export const usePlayerStore = create()(persist((set, get) => ({
    queue: [],
    currentIndex: -1,
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    shuffle: false,
    repeat: 'off',
    queueSource: null,
    isReady: false,
    preShuffleOrder: null,
    playbackError: null,
    currentTrack: () => {
        const { queue, currentIndex } = get();
        return currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
    },
    setReady: (isReady) => set({ isReady }),
    setQueue: (tracks, startIndex = 0, source = null) => set((s) => {
        const ordered = s.shuffle ? shuffleRest(tracks, clampIndex(startIndex, tracks.length)) : [...tracks];
        const { queue, index: idx } = windowQueue(ordered, startIndex);
        return { queue, currentIndex: idx, queueSource: source, positionMs: 0, durationMs: queue[idx]?.durationMs ?? 0 };
    }),
    playTracks: (tracks, startIndex = 0, source = null) => {
        const s = get();
        const ordered = s.shuffle ? shuffleRest(tracks, clampIndex(startIndex, tracks.length)) : [...tracks];
        const { queue, index: idx } = windowQueue(ordered, startIndex);
        set({ queue, currentIndex: idx, queueSource: source ?? s.queueSource, isPlaying: queue.length > 0, positionMs: 0, durationMs: queue[idx]?.durationMs ?? 0, playbackError: null });
    },
    playTrack: (track, source = null) => {
        const s = get();
        set({ playbackError: null });
        const existing = s.queue.findIndex((t) => t.id === track.id);
        if (existing >= 0) {
            set({ currentIndex: existing, isPlaying: true, positionMs: 0, durationMs: track.durationMs, queueSource: source ?? s.queueSource });
            return;
        }
        if (s.queue.length >= MAX_QUEUE_SIZE) {
            // At cap: drop the last item to keep room, then insert after current.
            const trimmed = s.queue.slice(0, MAX_QUEUE_SIZE - 1);
            const insertAt = s.currentIndex >= 0 ? Math.min(s.currentIndex + 1, trimmed.length) : 0;
            const nextQueue = [...trimmed];
            nextQueue.splice(insertAt, 0, track);
            set({ queue: nextQueue, currentIndex: insertAt, isPlaying: true, positionMs: 0, durationMs: track.durationMs, queueSource: source ?? s.queueSource });
            return;
        }
        const nextQueue = [...s.queue];
        const insertAt = s.currentIndex >= 0 ? s.currentIndex + 1 : 0;
        nextQueue.splice(insertAt, 0, track);
        set({ queue: nextQueue, currentIndex: insertAt, isPlaying: true, positionMs: 0, durationMs: track.durationMs, queueSource: source ?? s.queueSource });
    },
    addToQueue: (tracks) => set((s) => {
        const room = MAX_QUEUE_SIZE - s.queue.length;
        if (room <= 0)
            return s;
        return { queue: [...s.queue, ...tracks.slice(0, room)] };
    }),
    playNext: (tracks) => set((s) => {
        const room = MAX_QUEUE_SIZE - s.queue.length;
        const items = room > 0 ? tracks.slice(0, room) : [];
        if (s.currentIndex < 0) {
            const q = items.length ? items : tracks.slice(0, MAX_QUEUE_SIZE);
            return { queue: q, currentIndex: q.length ? 0 : -1 };
        }
        if (items.length === 0)
            return s;
        const q = [...s.queue];
        q.splice(s.currentIndex + 1, 0, ...items);
        return { queue: q };
    }),
    removeFromQueue: (index) => set((s) => {
        if (index < 0 || index >= s.queue.length)
            return s;
        const q = s.queue.filter((_, i) => i !== index);
        if (q.length === 0)
            return { queue: [], currentIndex: -1, isPlaying: false, positionMs: 0, durationMs: 0 };
        let idx = s.currentIndex;
        if (index < idx)
            idx -= 1;
        if (index === idx)
            idx = clampIndex(idx, q.length);
        idx = clampIndex(idx, q.length);
        return { queue: q, currentIndex: idx, durationMs: q[idx]?.durationMs ?? 0 };
    }),
    moveInQueue: (from, to) => set((s) => {
        if (from === to || from < 0 || to < 0 || from >= s.queue.length || to >= s.queue.length)
            return s;
        const q = [...s.queue];
        const [item] = q.splice(from, 1);
        q.splice(to, 0, item);
        let idx = s.currentIndex;
        if (s.currentIndex === from)
            idx = to;
        else if (from < s.currentIndex && to >= s.currentIndex)
            idx -= 1;
        else if (from > s.currentIndex && to <= s.currentIndex)
            idx += 1;
        return { queue: q, currentIndex: idx };
    }),
    clearQueue: () => set({ queue: [], currentIndex: -1, isPlaying: false, positionMs: 0, durationMs: 0 }),
    setCurrentIndex: (index) => set((s) => {
        const idx = clampIndex(index, s.queue.length);
        return { currentIndex: idx, isPlaying: idx >= 0, positionMs: 0, durationMs: s.queue[idx]?.durationMs ?? 0 };
    }),
    next: () => {
        const s = get();
        const { queue, currentIndex, repeat } = s;
        if (queue.length === 0)
            return -1;
        if (repeat === 'one') {
            set({ positionMs: 0, isPlaying: true });
            return currentIndex;
        }
        const nextIndex = currentIndex + 1;
        if (nextIndex < queue.length) {
            set({ currentIndex: nextIndex, positionMs: 0, durationMs: queue[nextIndex].durationMs, isPlaying: true });
            return nextIndex;
        }
        if (repeat === 'all') {
            set({ currentIndex: 0, positionMs: 0, durationMs: queue[0].durationMs, isPlaying: true });
            return 0;
        }
        set({ isPlaying: false });
        return -1;
    },
    prev: () => {
        const s = get();
        const { queue, currentIndex, positionMs } = s;
        if (queue.length === 0)
            return -1;
        if (positionMs > 3000) {
            set({ positionMs: 0 });
            return currentIndex;
        }
        const prevIndex = currentIndex - 1;
        if (prevIndex >= 0) {
            set({ currentIndex: prevIndex, positionMs: 0, durationMs: queue[prevIndex].durationMs, isPlaying: true });
            return prevIndex;
        }
        if (s.repeat === 'all') {
            const idx = queue.length - 1;
            set({ currentIndex: idx, positionMs: 0, durationMs: queue[idx].durationMs, isPlaying: true });
            return idx;
        }
        set({ positionMs: 0 });
        return currentIndex;
    },
    togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
    setPlaying: (isPlaying) => set({ isPlaying }),
    setPlaybackError: (playbackError) => set({ playbackError }),
    setProgress: (positionMs, durationMs) => set((s) => ({ positionMs, durationMs: durationMs ?? s.durationMs })),
    setShuffle: (shuffle) => set((s) => {
        if (shuffle === s.shuffle)
            return s;
        if (shuffle)
            return { shuffle: true, preShuffleOrder: s.queue.map((t) => t.id), queue: shuffleRest(s.queue, s.currentIndex) };
        return { shuffle: false, ...restoreShuffleOrder(s) };
    }),
    toggleShuffle: () => set((s) => {
        const shuffle = !s.shuffle;
        if (shuffle)
            return { shuffle, preShuffleOrder: s.queue.map((t) => t.id), queue: shuffleRest(s.queue, s.currentIndex) };
        return { shuffle, ...restoreShuffleOrder(s) };
    }),
    setRepeat: (repeat) => set({ repeat }),
    cycleRepeat: () => set((s) => {
        const order = ['off', 'all', 'one'];
        const next = order[(order.indexOf(s.repeat) + 1) % order.length];
        return { repeat: next };
    }),
}), {
    name: 'tinvia-player',
    storage: createJSONStorage(() => getStorage()),
    version: 1,
    migrate: (state) => {
        const prev = state || {};
        const queue = (prev.queue || []).filter((t) => !isEphemeralId(t.id));
        return { ...prev, queue, currentIndex: Math.max(-1, Math.min(prev.currentIndex ?? -1, queue.length - 1)) };
    },
    partialize: (s) => {
        // Never persist ephemeral (opened file / picker) entries, but keep the real library queue.
        const queue = s.queue.filter((t) => !isEphemeralId(t.id));
        const current = s.queue[s.currentIndex];
        const currentIndex = current && !isEphemeralId(current.id)
            ? queue.findIndex((t) => t.id === current.id)
            : (queue.length ? 0 : -1);
        return {
            queue,
            currentIndex,
            shuffle: s.shuffle,
            repeat: s.repeat,
            preShuffleOrder: s.preShuffleOrder,
            queueSource: s.queueSource?.kind === 'external' ? null : s.queueSource,
        };
    },
}));
