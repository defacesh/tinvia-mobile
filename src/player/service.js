import TrackPlayer, { Event, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { next, prev, seekTo, clearQueue } from './controller';

async function playPause() {
  const { state } = await TrackPlayer.getPlaybackState();
  if (state === State.Playing || state === State.Buffering) {
    await TrackPlayer.pause();
    usePlayerStore.getState().setPlaying(false);
  } else {
    await TrackPlayer.play();
    usePlayerStore.getState().setPlaying(true);
  }
}

export async function PlaybackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemotePlayPause, () => void playPause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => void next());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => void prev());
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => void seekTo((e.position || 0) * 1000));
  TrackPlayer.addEventListener(Event.RemoteJumpForward, (e) => void TrackPlayer.seekBy(e.interval || 15));
  TrackPlayer.addEventListener(Event.RemoteJumpBackward, (e) => void TrackPlayer.seekBy(-(e.interval || 15)));
  TrackPlayer.addEventListener(Event.RemoteStop, () => void clearQueue());
}
