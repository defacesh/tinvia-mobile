import TrackPlayer, { RepeatMode as TPRepeatMode } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { ensurePlayerSetup } from './setup';
import { useSettingsStore } from '../store/settingsStore';
import { isEphemeralId } from './trackIds';

function toTPTrack(t) {
  return {
    id: t.id,
    url: t.uri,
    title: t.title,
    artist: t.artist || 'Unknown Artist',
    album: t.album || undefined,
    artwork: t.artworkUri || undefined,
    duration: t.durationMs ? t.durationMs / 1000 : undefined,
  };
}

function mapRepeat(mode) {
  switch (mode) {
    case 'one':
      return TPRepeatMode.Track;
    case 'all':
      return TPRepeatMode.Queue;
    default:
      return TPRepeatMode.Off;
  }
}

function fail(error) {
  const message = String(error?.message || error || 'Playback error');
  usePlayerStore.getState().setPlaybackError(message);
  usePlayerStore.getState().setPlaying(false);
}

function ok() {
  if (usePlayerStore.getState().playbackError) {
    usePlayerStore.getState().setPlaybackError(null);
  }
}

let nativeSyncSeq = 0;
let opChain = Promise.resolve();

function enqueueOp(fn) {
  const run = opChain.then(fn, fn);
  opChain = run.catch(() => {});
  return run;
}

async function withNativeSync(fn) {
  nativeSyncSeq += 1;
  const token = nativeSyncSeq;
  usePlayerStore.getState().setSyncingNative(true);
  try {
    await TrackPlayer.setPlayWhenReady(false).catch(() => {});
    return await fn();
  } finally {
    setTimeout(() => {
      if (token === nativeSyncSeq) {
        usePlayerStore.getState().setSyncingNative(false);
      }
    }, 350);
  }
}

async function applyModes() {
  const s = usePlayerStore.getState();
  await TrackPlayer.setRepeatMode(mapRepeat(s.repeat)).catch(() => {});
  await TrackPlayer.setRate(useSettingsStore.getState().playbackRate || 1).catch(() => {});
}

async function getNativeActiveIndex() {
  if (typeof TrackPlayer.getActiveTrackIndex === 'function') {
    const idx = await TrackPlayer.getActiveTrackIndex().catch(() => null);
    if (typeof idx === 'number' && idx >= 0) return idx;
  }
  if (typeof TrackPlayer.getCurrentTrack === 'function') {
    const idx = await TrackPlayer.getCurrentTrack().catch(() => null);
    if (typeof idx === 'number' && idx >= 0) return idx;
  }
  return null;
}

// Rebuild the native queue from the store (source of truth) and restore position.
async function syncQueueToNative({ play = false, preservePosition = true } = {}) {
  const s = usePlayerStore.getState();
  await ensurePlayerSetup();
  await withNativeSync(async () => {
    await TrackPlayer.reset();
    if (s.queue.length === 0) {
      usePlayerStore.getState().setPlaying(false);
      return;
    }
    await TrackPlayer.add(s.queue.map(toTPTrack));
    await applyModes();
    const targetIndex = Math.max(0, Math.min(s.currentIndex, s.queue.length - 1));
    if (targetIndex > 0) {
      await TrackPlayer.skip(targetIndex);
    }
    if (preservePosition && s.positionMs > 0) {
      await TrackPlayer.seekTo(s.positionMs / 1000).catch(() => {});
    }
    if (play) {
      await TrackPlayer.play();
      usePlayerStore.getState().setPlaying(true);
    }
  });
}

export async function playTracks(
  tracks,
  startIndex = 0,
  source = usePlayerStore.getState().queueSource
) {
  return enqueueOp(async () => {
    const snapshot = usePlayerStore.getState();
    const rollback = {
      queue: snapshot.queue,
      currentIndex: snapshot.currentIndex,
      queueSource: snapshot.queueSource,
      isPlaying: snapshot.isPlaying,
      positionMs: snapshot.positionMs,
    };
    try {
      await ensurePlayerSetup();
      usePlayerStore.getState().playTracks(tracks, startIndex, source);
      const s = usePlayerStore.getState();
      const current = s.currentTrack();
      if (current && !isEphemeralId(current.id)) {
        useLibraryStore.getState().markPlayed(current.id);
      }
      await withNativeSync(async () => {
        await TrackPlayer.reset();
        if (s.queue.length === 0) return;
        await TrackPlayer.add(s.queue.map(toTPTrack));
        await applyModes();
        const targetIndex = Math.max(0, Math.min(s.currentIndex, s.queue.length - 1));
        if (targetIndex > 0) {
          await TrackPlayer.skip(targetIndex);
        }
        await TrackPlayer.play();
      });
      usePlayerStore.getState().setPlaying(true);
      ok();
    } catch (e) {
      usePlayerStore.setState(rollback);
      fail(e);
    }
  });
}

export async function playTrack(track, source = usePlayerStore.getState().queueSource) {
  return enqueueOp(async () => {
    const snapshot = usePlayerStore.getState();
    const rollback = {
      queue: snapshot.queue,
      currentIndex: snapshot.currentIndex,
      queueSource: snapshot.queueSource,
      isPlaying: snapshot.isPlaying,
      positionMs: snapshot.positionMs,
    };
    try {
      await ensurePlayerSetup();
      usePlayerStore.getState().playTrack(track, source);
      const s = usePlayerStore.getState();
      const idx = s.currentIndex;
      if (idx < 0) return;

      await withNativeSync(async () => {
        const tpQueue = await TrackPlayer.getQueue().catch(() => []);
        const expected = s.queue;
        const matchesInsert =
          tpQueue.length === expected.length - 1 &&
          tpQueue.every(
            (tr, i) => tr.id === expected[i < idx ? i : i + 1]?.id
          );
        if (matchesInsert) {
          await TrackPlayer.add([toTPTrack(expected[idx])], idx);
        } else {
          await TrackPlayer.reset();
          await TrackPlayer.add(expected.map(toTPTrack));
          await applyModes();
        }
        const activeIdx = await getNativeActiveIndex();
        if (activeIdx !== idx) {
          await TrackPlayer.skip(idx).catch(async () => {
            await TrackPlayer.reset();
            await TrackPlayer.add(expected.map(toTPTrack));
            await applyModes();
            if (idx > 0) await TrackPlayer.skip(idx);
          });
        }
        await TrackPlayer.play();
      });
      usePlayerStore.getState().setPlaying(true);
      ok();
    } catch (e) {
      usePlayerStore.setState(rollback);
      fail(e);
    }
  });
}

// Warm-start "open with": append a temporary track at the end of the queue.
export async function appendExternalTrack(track) {
  return enqueueOp(async () => {
    const existing = usePlayerStore.getState().queue.findIndex((tr) => tr.id === track.id);
    if (existing >= 0) {
      await skipToIndexInternal(existing);
      return;
    }
    usePlayerStore.getState().addToQueue([track]);
    const idx = usePlayerStore.getState().queue.length - 1;
    try {
      await ensurePlayerSetup();
      await withNativeSync(async () => {
        await TrackPlayer.add([toTPTrack(track)]);
        await TrackPlayer.skip(idx);
        await TrackPlayer.play();
      });
      usePlayerStore.getState().setCurrentIndex(idx);
      usePlayerStore.getState().setPlaying(true);
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function togglePlay() {
  return enqueueOp(async () => {
    const s = usePlayerStore.getState();
    try {
      await ensurePlayerSetup();
      if (s.isPlaying) {
        await TrackPlayer.pause();
        usePlayerStore.getState().setPlaying(false);
      } else {
        if (s.queue.length === 0) return;
        const q = await TrackPlayer.getQueue().catch(() => []);
        const targetIndex = Math.max(0, Math.min(s.currentIndex, s.queue.length - 1));

        if (q.length !== s.queue.length) {
          await syncQueueToNative({ play: true, preservePosition: true });
          ok();
          return;
        }

        const activeIdx = await getNativeActiveIndex();
        if (activeIdx !== null && activeIdx !== targetIndex) {
          await withNativeSync(async () => {
            await TrackPlayer.skip(targetIndex);
            if (s.positionMs > 0) {
              await TrackPlayer.seekTo(s.positionMs / 1000).catch(() => {});
            }
            await TrackPlayer.play();
          });
        } else {
          await applyModes();
          await TrackPlayer.play();
        }
        usePlayerStore.getState().setPlaying(true);
      }
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

async function skipToIndexInternal(index) {
  const s = usePlayerStore.getState();
  if (index < 0 || index >= s.queue.length) return;
  const prevIndex = s.currentIndex;
  usePlayerStore.getState().setCurrentIndex(index);
  try {
    await ensurePlayerSetup();
    await withNativeSync(async () => {
      const q = await TrackPlayer.getQueue().catch(() => []);
      if (q.length !== s.queue.length) {
        await TrackPlayer.reset();
        await TrackPlayer.add(s.queue.map(toTPTrack));
        await applyModes();
      }
      await TrackPlayer.skip(index);
      await TrackPlayer.play();
    });
    usePlayerStore.getState().setPlaying(true);
    ok();
  } catch (e) {
    usePlayerStore.getState().setCurrentIndex(prevIndex);
    fail(e);
  }
}

export async function skipToIndex(index) {
  return enqueueOp(() => skipToIndexInternal(index));
}

export async function next() {
  return enqueueOp(async () => {
    const mode = usePlayerStore.getState().repeat;
    if (mode === 'one') {
      try {
        await TrackPlayer.seekTo(0);
        usePlayerStore.getState().setProgress(0);
        await TrackPlayer.play();
        usePlayerStore.getState().setPlaying(true);
        ok();
      } catch (e) {
        fail(e);
      }
      return;
    }

    const idx = usePlayerStore.getState().next();
    if (idx < 0) {
      await TrackPlayer.pause().catch(() => {});
      usePlayerStore.getState().setPlaying(false);
      return;
    }

    try {
      await withNativeSync(async () => {
        await TrackPlayer.skipToNext().catch(async () => {
          await TrackPlayer.skip(idx);
        });
        await TrackPlayer.play();
      });
      usePlayerStore.getState().setPlaying(true);
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function prev() {
  return enqueueOp(async () => {
    const s = usePlayerStore.getState();
    if (s.positionMs > 3000 || s.repeat === 'one') {
      try {
        await TrackPlayer.seekTo(0);
        usePlayerStore.getState().setProgress(0);
        ok();
      } catch (e) {
        fail(e);
      }
      return;
    }

    const idx = usePlayerStore.getState().prev();
    if (idx < 0) return;

    try {
      await withNativeSync(async () => {
        await TrackPlayer.skipToPrevious().catch(async () => {
          await TrackPlayer.skip(idx);
        });
        await TrackPlayer.play();
      });
      usePlayerStore.getState().setPlaying(true);
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function seekTo(ms) {
  return enqueueOp(async () => {
    const clamped = Math.max(0, Number.isFinite(ms) ? ms : 0);
    try {
      await ensurePlayerSetup();
      await TrackPlayer.seekTo(clamped / 1000);
      usePlayerStore.getState().setProgress(clamped);
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function applyRepeat(mode) {
  usePlayerStore.getState().setRepeat(mode);
  await TrackPlayer.setRepeatMode(mapRepeat(mode)).catch(() => {});
}

export async function cycleRepeat() {
  const order = ['off', 'all', 'one'];
  const nextMode =
    order[(order.indexOf(usePlayerStore.getState().repeat) + 1) % order.length];
  await applyRepeat(nextMode);
}

export async function toggleShuffle() {
  return enqueueOp(async () => {
    const wasPlaying = usePlayerStore.getState().isPlaying;
    usePlayerStore.getState().toggleShuffle();
    try {
      await syncQueueToNative({ play: wasPlaying, preservePosition: true });
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function addToQueue(tracks) {
  return enqueueOp(async () => {
    const before = usePlayerStore.getState().queue.length;
    usePlayerStore.getState().addToQueue(tracks);
    const accepted = usePlayerStore.getState().queue.slice(before);
    if (accepted.length === 0) return;
    try {
      await ensurePlayerSetup();
      await TrackPlayer.add(accepted.map(toTPTrack));
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function playNextInQueue(tracks) {
  return enqueueOp(async () => {
    usePlayerStore.getState().playNext(tracks);
    const s = usePlayerStore.getState();
    const start = Math.max(0, s.currentIndex + 1);
    const accepted = s.queue.slice(start, start + tracks.length);
    if (accepted.length === 0) return;
    try {
      await ensurePlayerSetup();
      await TrackPlayer.add(accepted.map(toTPTrack), start);
      ok();
    } catch (e) {
      fail(e);
    }
  });
}

export async function removeFromQueue(index) {
  return enqueueOp(async () => {
    const wasPlaying = usePlayerStore.getState().isPlaying;
    usePlayerStore.getState().removeFromQueue(index);
    if (usePlayerStore.getState().queue.length === 0) {
      await TrackPlayer.reset().catch(() => {});
      usePlayerStore.getState().setPlaying(false);
      return;
    }
    await syncQueueToNative({ play: wasPlaying, preservePosition: true }).catch((e) =>
      fail(e)
    );
  });
}

export async function moveInQueue(from, to) {
  if (from === to) return;
  return enqueueOp(async () => {
    const wasPlaying = usePlayerStore.getState().isPlaying;
    usePlayerStore.getState().moveInQueue(from, to);
    await syncQueueToNative({ play: wasPlaying, preservePosition: true }).catch((e) =>
      fail(e)
    );
  });
}

export async function clearQueue() {
  return enqueueOp(async () => {
    usePlayerStore.getState().clearQueue();
    await TrackPlayer.reset().catch(() => {});
  });
}

export async function pause() {
  return enqueueOp(async () => {
    await ensurePlayerSetup();
    await TrackPlayer.pause().catch(() => {});
    usePlayerStore.getState().setPlaying(false);
  });
}

export async function setRate(rate) {
  useSettingsStore.getState().setPlaybackRate(rate);
  await ensurePlayerSetup().catch(() => {});
  await TrackPlayer.setRate(rate).catch(() => {});
}
