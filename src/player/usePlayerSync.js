import { useEffect, useRef } from 'react';
import TrackPlayer, { useTrackPlayerEvents, Event, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { pushWidgetSnapshot, pushWidgetProgress, resolveWidgetArtwork } from '../widgets/widgetBridge';

const shareableArtCache = new Map();

// FileProvider offers cache artwork to the media session/notification (file:// is unreadable there).
async function applyActiveArtwork(index) {
  const track = usePlayerStore.getState().queue[index];
  const art = track?.artworkUri;
  if (!art || !art.startsWith('file://')) return;

  let shared = shareableArtCache.get(art);
  if (!shared) {
    shared = await resolveWidgetArtwork(art).catch(() => null);
    if (shared) shareableArtCache.set(art, shared);
  }
  if (shared) {
    await TrackPlayer.updateMetadataForTrack(index, { artwork: shared }).catch(() => {});
  }
}

function toMs(sec) {
  return typeof sec === 'number' && Number.isFinite(sec) && sec >= 0
    ? Math.round(sec * 1000)
    : null;
}

export function usePlayerSync() {
  const currentTrack = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex] : null
  );
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const lastArtworkSyncIdx = useRef(-1);

  useEffect(() => {
    const now = usePlayerStore.getState();
    pushWidgetSnapshot({
      title: currentTrack?.title ?? 'TINVIA',
      artist: currentTrack?.artist ?? '',
      isPlaying,
      artworkUri: currentTrack?.artworkUri ?? null,
      positionMs: now.positionMs,
      durationMs: now.durationMs,
    });
  }, [
    currentTrack?.id,
    currentTrack?.title,
    currentTrack?.artist,
    currentTrack?.artworkUri,
    isPlaying,
  ]);

  // Light 1 s progress poll while playing: keeps the seek bar and widgets accurate
  // even when native progress events are not delivered.
  useEffect(() => {
    if (!isPlaying) return;
    let cancelled = false;
    const id = setInterval(async () => {
      try {
        const { position, duration } = await TrackPlayer.getProgress();
        if (cancelled) return;
        usePlayerStore.getState().setProgress(
          Math.round((position || 0) * 1000),
          Math.round((duration || 0) * 1000)
        );
        // Per-second progress: native side only touches the progress bar + time label.
        if ((duration || 0) > 0) {
          pushWidgetProgress({ positionMs: (position || 0) * 1000, durationMs: (duration || 0) * 1000 });
        }
      } catch {}
    }, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isPlaying]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const idx = await TrackPlayer.getActiveTrackIndex();
        if (active && typeof idx === 'number' && idx >= 0 && lastArtworkSyncIdx.current !== idx) {
          lastArtworkSyncIdx.current = idx;
          void applyActiveArtwork(idx);
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, []);

  useTrackPlayerEvents(
    [
      Event.PlaybackState,
      Event.PlaybackActiveTrackChanged,
      Event.PlaybackQueueEnded,
      Event.PlaybackProgressUpdated,
      Event.PlaybackError,
    ],
    (event) => {
      const state = usePlayerStore.getState();

      if (event.type === Event.PlaybackState) {
        if (state.syncingNative) return;
        if (event.state === State.Playing) {
          state.setPlaying(true);
        } else if (
          [
            State.Paused,
            State.Ended,
            State.Stopped,
            State.None,
            State.Error,
          ].includes(event.state)
        ) {
          state.setPlaying(false);
        }
      }

      if (event.type === Event.PlaybackActiveTrackChanged) {
        if (state.syncingNative) return;
        const idx = event.index;
        const len = state.queue.length;
        if (typeof idx === 'number' && idx >= 0 && idx < len) {
          usePlayerStore.setState((s) =>
            s.currentIndex === idx
              ? s
              : {
                  currentIndex: idx,
                  durationMs: s.queue[idx]?.durationMs ?? s.durationMs,
                }
          );
          if (lastArtworkSyncIdx.current !== idx) {
            lastArtworkSyncIdx.current = idx;
            void applyActiveArtwork(idx);
          }
        }
      }

      if (event.type === Event.PlaybackProgressUpdated) {
        if (state.syncingNative) return;
        const posMs = toMs(event.position);
        if (posMs === null) return;
        const durMs = toMs(event.duration) ?? state.durationMs;
        state.setProgress(posMs, durMs);
      }

      if (event.type === Event.PlaybackQueueEnded) {
        if (state.syncingNative) return;
        const posMs = toMs(event.position);
        if (posMs !== null) {
          state.setProgress(posMs, state.durationMs);
        }
        if (state.repeat === 'off') {
          state.setPlaying(false);
        }
      }

      if (event.type === Event.PlaybackError) {
        const msg = event.message || event.code || 'Playback error';
        state.setPlaybackError(String(msg));
        state.setPlaying(false);
      }
    }
  );
}
