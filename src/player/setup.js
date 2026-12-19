import TrackPlayer, { AppKilledPlaybackBehavior, Capability } from 'react-native-track-player';

let setupPromise = null;

async function setupOnce() {
  try {
    await TrackPlayer.setupPlayer({ autoHandleInterruptions: true });
  } catch (e) {
    const msg = String(e?.message || e || '').toLowerCase();
    if (!msg.includes('already') && !msg.includes('initialized')) {
      throw e;
    }
  }
}

export async function ensurePlayerSetup() {
  if (setupPromise) return setupPromise;
  setupPromise = (async () => {
    await setupOnce();
    await TrackPlayer.updateOptions({
      android: {
        appKilledPlaybackBehavior: AppKilledPlaybackBehavior.ContinuePlayback,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.SeekTo,
        Capability.Stop,
      ],
      notificationCapabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.SeekTo,
        Capability.Stop,
      ],
      compactCapabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
      ],
      progressUpdateEventInterval: 1,
    });
  })();
  return setupPromise.catch((e) => {
    setupPromise = null;
    throw e;
  });
}
