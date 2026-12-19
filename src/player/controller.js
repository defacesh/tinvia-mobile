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
    case 'one': return TPRepeatMode.Track;
    case 'all': return TPRepeatMode.Queue;
    default: return TPRepeatMode.Off;
  }
}

function fail(error) {
  const message = String(error?.message || error || 'Playback error');
  usePlayerStore.getState().setPlaybackError(message);
  usePlayerStore.getState().setPlaying(false);
}

function ok() {
  if (usePlayerStore.getState().playbackError) usePlayerStore.getState().setPlaybackError(null);
}

async function applyModes() {
  const s = usePlayerStore.getState();
  await TrackPlayer.setRepeatMode(mapRepeat(s.repeat)).catch(() => {});
  await TrackPlayer.setRate(useSettingsStore.getState().playbackRate || 1).catch(() => {});
}

// Rebuild the native queue from the store (source of truth) and restore position.
async function syncQueueToNative({ play = false } = {}) {
  const s = usePlayerStore.getState();
  await ensurePlayerSetup();
  await TrackPlayer.reset();
  if (s.queue.length === 0) return;
  await TrackPlayer.add(s.queue.map(toTPTrack));
  await applyModes();
  if (s.currentIndex > 0) await TrackPlayer.skip(s.currentIndex);
  if (s.positionMs > 0) await TrackPlayer.seekTo(s.positionMs / 1000).catch(() => {});
  if (play || s.isPlaying) await TrackPlayer.play();
}

export async function playTracks(tracks, startIndex = 0, source = usePlayerStore.getState().queueSource) {
  const snapshot = usePlayerStore.getState();
  const rollback = { queue: snapshot.queue, currentIndex: snapshot.currentIndex, queueSource: snapshot.queueSource, isPlaying: snapshot.isPlaying };
  try {
    await ensurePlayerSetup();
    usePlayerStore.getState().playTracks(tracks, startIndex, source);
    const s = usePlayerStore.getState();
    if (s.currentTrack() && !isEphemeralId(s.currentTrack().id)) {
      useLibraryStore.getState().markPlayed(s.currentTrack().id);
    }
    await TrackPlayer.reset();
    if (s.queue.length === 0) return;
    // Use the store queue (already shuffled if shuffle is on) so native and store stay in sync.
    await TrackPlayer.add(s.queue.map(toTPTrack));
    await applyModes();
    if (s.currentIndex > 0) await TrackPlayer.skip(s.currentIndex);
    await TrackPlayer.play();
    ok();
  } catch (e) {
    usePlayerStore.setState(rollback);
    fail(e);
  }
}

export async function playTrack(track, source = usePlayerStore.getState().queueSource) {
  const snapshot = usePlayerStore.getState();
  const rollback = { queue: snapshot.queue, currentIndex: snapshot.currentIndex, queueSource: snapshot.queueSource, isPlaying: snapshot.isPlaying };
  try {
    await ensurePlayerSetup();
    usePlayerStore.getState().playTrack(track, source);
    const s = usePlayerStore.getState();
    const idx = s.currentIndex;
    if (idx < 0) return;

    const tpQueue = await TrackPlayer.getQueue();
    const expected = s.queue;
    const matchesInsert = tpQueue.length === expected.length - 1 && tpQueue.every((tr, i) => tr.id === expected[i < idx ? i : i + 1]?.id);
    if (matchesInsert) {
      await TrackPlayer.add([toTPTrack(expected[idx])], idx);
    } else {
      await TrackPlayer.reset();
      await TrackPlayer.add(expected.map(toTPTrack));
      await applyModes();
    }
    await TrackPlayer.skip(idx).catch(async () => {
      await TrackPlayer.reset();
      await TrackPlayer.add(expected.map(toTPTrack));
      await applyModes();
      await TrackPlayer.skip(idx);
    });
    await TrackPlayer.play();
    ok();
  } catch (e) {
    usePlayerStore.setState(rollback);
    fail(e);
  }
}

// Warm-start "open with": append a temporary track at the end of the queue.
export async function appendExternalTrack(track) {
  const existing = usePlayerStore.getState().queue.findIndex((tr) => tr.id === track.id);
  if (existing >= 0) {
    await skipToIndex(existing);
    return;
  }
  usePlayerStore.getState().addToQueue([track]);
  const idx = usePlayerStore.getState().queue.length - 1;
  try {
    await ensurePlayerSetup();
    await TrackPlayer.add([toTPTrack(track)]);
    await TrackPlayer.skip(idx);
    await TrackPlayer.play();
    ok();
  } catch (e) {
    fail(e);
  }
}

export async function togglePlay() {
  const s = usePlayerStore.getState();
  try {
    await ensurePlayerSetup();
    if (s.isPlaying) {
      await TrackPlayer.pause();
      usePlayerStore.getState().setPlaying(false);
    } else {
      const q = await TrackPlayer.getQueue();
      if (q.length === 0 && s.queue.length > 0) {
        await TrackPlayer.add(s.queue.map(toTPTrack));
        await applyModes();
        if (s.currentIndex > 0) await TrackPlayer.skip(s.currentIndex);
        if (s.positionMs > 0) await TrackPlayer.seekTo(s.positionMs / 1000).catch(() => {});
      } else if (s.currentIndex >= 0) {
        await TrackPlayer.skip(s.currentIndex).catch(() => {});
      }
      await TrackPlayer.play();
      usePlayerStore.getState().setPlaying(true);
    }
    ok();
  } catch (e) {
    fail(e);
  }
}

export async function skipToIndex(index) {
  const prevIndex = usePlayerStore.getState().currentIndex;
  usePlayerStore.getState().setCurrentIndex(index);
  try {
    await ensurePlayerSetup();
    await TrackPlayer.skip(index);
    await TrackPlayer.play();
    ok();
  } catch (e) {
    usePlayerStore.getState().setCurrentIndex(prevIndex);
    fail(e);
  }
}

export async function next() {
  const idx = usePlayerStore.getState().next();
  if (idx < 0) {
    await TrackPlayer.pause().catch(() => {});
    return;
  }
  const mode = usePlayerStore.getState().repeat;
  if (mode === 'one') {
    await TrackPlayer.seekTo(0);
    await TrackPlayer.play();
    return;
  }
  await TrackPlayer.skipToNext().catch(async () => { await TrackPlayer.skip(idx).catch(() => {}); });
  await TrackPlayer.play().catch(() => {});
}

export async function prev() {
  const s = usePlayerStore.getState();
  if (s.positionMs > 3000 || s.repeat === 'one') {
    await TrackPlayer.seekTo(0);
    usePlayerStore.getState().setProgress(0);
    return;
  }
  const idx = usePlayerStore.getState().prev();
  if (idx < 0) return;
  await TrackPlayer.skipToPrevious().catch(async () => { await TrackPlayer.skip(idx).catch(() => {}); });
  await TrackPlayer.play().catch(() => {});
}

export async function seekTo(ms) {
  const clamped = Math.max(0, ms);
  try {
    await TrackPlayer.seekTo(clamped / 1000);
    usePlayerStore.getState().setProgress(clamped);
    ok();
  } catch (e) {
    fail(e);
  }
}

export async function applyRepeat(mode) {
  usePlayerStore.getState().setRepeat(mode);
  await TrackPlayer.setRepeatMode(mapRepeat(mode)).catch(() => {});
}

export async function cycleRepeat() {
  const order = ['off', 'all', 'one'];
  const nextMode = order[(order.indexOf(usePlayerStore.getState().repeat) + 1) % order.length];
  await applyRepeat(nextMode);
}

export async function toggleShuffle() {
  usePlayerStore.getState().toggleShuffle();
  try {
    await syncQueueToNative();
    ok();
  } catch (e) {
    fail(e);
  }
}

export async function addToQueue(tracks) {
  const before = usePlayerStore.getState().queue.length;
  usePlayerStore.getState().addToQueue(tracks);
  const accepted = usePlayerStore.getState().queue.slice(before);
  if (accepted.length === 0) return;
  try {
    await ensurePlayerSetup();
    await TrackPlayer.add(accepted.map(toTPTrack));
  } catch (e) {
    fail(e);
  }
}

export async function playNextInQueue(tracks) {
  usePlayerStore.getState().playNext(tracks);
  const s = usePlayerStore.getState();
  const start = Math.max(0, s.currentIndex + 1);
  const accepted = s.queue.slice(start, start + tracks.length);
  if (accepted.length === 0) return;
  try {
    await ensurePlayerSetup();
    await TrackPlayer.add(accepted.map(toTPTrack), start);
  } catch (e) {
    fail(e);
  }
}

export async function removeFromQueue(index) {
  usePlayerStore.getState().removeFromQueue(index);
  if (usePlayerStore.getState().queue.length === 0) {
    await TrackPlayer.reset().catch(() => {});
    return;
  }
  await syncQueueToNative().catch((e) => fail(e));
}

export async function moveInQueue(from, to) {
  if (from === to) return;
  usePlayerStore.getState().moveInQueue(from, to);
  await syncQueueToNative().catch((e) => fail(e));
}

export async function clearQueue() {
  usePlayerStore.getState().clearQueue();
  await TrackPlayer.reset().catch(() => {});
}

export async function pause() {
  await ensurePlayerSetup();
  await TrackPlayer.pause().catch(() => {});
  usePlayerStore.getState().setPlaying(false);
}

export async function setRate(rate) {
  useSettingsStore.getState().setPlaybackRate(rate);
  await ensurePlayerSetup().catch(() => {});
  await TrackPlayer.setRate(rate).catch(() => {});
}
