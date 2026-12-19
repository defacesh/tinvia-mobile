import { useEffect } from 'react';
import TrackPlayer, { useTrackPlayerEvents, Event, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { updateHomeWidget, resolveShareableArtworkUri } from '../library/nativeMetadata';

const shareableArtCache = new Map();

// FileProvider offers cache artwork to the media session/notification (file:// is unreadable there).
async function applyActiveArtwork(index) {
    const track = usePlayerStore.getState().queue[index];
    const art = track?.artworkUri;
    if (!art || !art.startsWith('file://'))
        return;
    let shared = shareableArtCache.get(art);
    if (!shared) {
        shared = await resolveShareableArtworkUri(art);
        if (shared)
            shareableArtCache.set(art, shared);
    }
    if (shared) {
        await TrackPlayer.updateMetadataForTrack(index, { artwork: shared }).catch(() => { });
    }
}

export function usePlayerSync() {
    const currentTrack = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    useEffect(() => {
        updateHomeWidget(currentTrack?.title, currentTrack?.artist, isPlaying, currentTrack?.artworkUri);
    }, [currentTrack?.id, currentTrack?.title, currentTrack?.artist, currentTrack?.artworkUri, isPlaying]);
    useEffect(() => {
        (async () => {
            try {
                const idx = await TrackPlayer.getActiveTrackIndex();
                if (typeof idx === 'number' && idx >= 0)
                    void applyActiveArtwork(idx);
            }
            catch { }
        })();
    }, []);
  useTrackPlayerEvents(
    [Event.PlaybackState, Event.PlaybackActiveTrackChanged, Event.PlaybackQueueEnded, Event.PlaybackProgressUpdated, Event.PlaybackError],
    (event) => {
      const store = usePlayerStore.getState();

      if (event.type === Event.PlaybackState) {
        if (event.state === State.Playing) store.setPlaying(true);
        else if ([State.Paused, State.Ended, State.Stopped, State.None, State.Error].includes(event.state)) store.setPlaying(false);
        // Buffering/Loading: keep the current UI state.
      }

      if (event.type === Event.PlaybackActiveTrackChanged) {
        const idx = event.index;
        const len = usePlayerStore.getState().queue.length;
        if (typeof idx === 'number' && idx >= 0 && idx < len) {
          usePlayerStore.setState((s) => (
            s.currentIndex === idx ? s : { currentIndex: idx, durationMs: s.queue[idx]?.durationMs ?? s.durationMs }
          ));
        }
      }

      if (event.type === Event.PlaybackProgressUpdated) {
        usePlayerStore.getState().setProgress(Math.round((event.position || 0) * 1000), Math.round((event.duration || 0) * 1000));
      }

      if (event.type === Event.PlaybackQueueEnded) {
        const s = usePlayerStore.getState();
        s.setProgress(Math.round((event.position || 0) * 1000), s.durationMs);
        if (s.repeat === 'off') s.setPlaying(false);
      }

      if (event.type === Event.PlaybackError) {
        const msg = event.message || event.code || 'Playback error';
        usePlayerStore.getState().setPlaybackError(String(msg));
        usePlayerStore.getState().setPlaying(false);
      }
    },
  );
}
