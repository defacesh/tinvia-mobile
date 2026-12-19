import TrackPlayer, { Event, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { next, prev, seekTo, pause } from './controller';

function isSyncing() {
  return !!usePlayerStore.getState().syncingNative;
}

async function playPause() {
  if (isSyncing()) return;
  const { state } = await TrackPlayer.getPlaybackState();
  if (state === State.Playing || state === State.Buffering) {
    await TrackPlayer.pause();
    usePlayerStore.getState().setPlaying(false);
  } else {
    await TrackPlayer.play();
    usePlayerStore.getState().setPlaying(true);
  }
}

async function jumpBy(deltaSec) {
  if (isSyncing()) return;
  const progress = await TrackPlayer.getProgress().catch(() => null);
  const currentSec = progress?.position ?? usePlayerStore.getState().positionMs / 1000;
  const targetMs = Math.max(0, (currentSec + deltaSec) * 1000);
  await seekTo(targetMs);
}

export async function PlaybackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, async () => {
    if (isSyncing()) return;
    await TrackPlayer.play();
    usePlayerStore.getState().setPlaying(true);
  });

  TrackPlayer.addEventListener(Event.RemotePause, async () => {
    if (isSyncing()) return;
    await TrackPlayer.pause();
    usePlayerStore.getState().setPlaying(false);
  });

  TrackPlayer.addEventListener(Event.RemotePlayPause, () => void playPause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => {
    if (!isSyncing()) void next();
  });
  TrackPlayer.addEventListener(Event.RemotePrevious, () => {
    if (!isSyncing()) void prev();
  });
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => {
    if (!isSyncing()) void seekTo((e.position || 0) * 1000);
  });
  TrackPlayer.addEventListener(Event.RemoteJumpForward, (e) =>
    void jumpBy(e.interval || 15)
  );
  TrackPlayer.addEventListener(Event.RemoteJumpBackward, (e) =>
    void jumpBy(-(e.interval || 15))
  );
  TrackPlayer.addEventListener(Event.RemoteStop, () => void pause());

  TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, (e) => {
    if (isSyncing()) return;
    if (typeof e.index === 'number' && e.index >= 0) {
      usePlayerStore.getState().setCurrentIndex(e.index);
    }
  });
}
