import { Linking } from 'react-native';
import { Alert } from 'react-native';
import { playTracks } from '../player/controller';
import { appendExternalTrack } from '../player/controller';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { isEphemeralId } from '../player/trackIds';
import { resolveUriMetadata } from './nativeMetadata';
import { navigationRef } from '../app/navigation';
import { t } from '../i18n/strings';

function decodeName(uri) {
  try {
    const raw = decodeURIComponent((uri.split('/').pop() || uri).split('?')[0]);
    return raw.replace(/\.[^/.]+$/, '').replace(/[_+]+/g, ' ').trim() || 'Audio file';
  } catch {
    return 'Audio file';
  }
}

function isSupportedAudioUri(url) {
  const lower = url.toLowerCase();
  if (lower.startsWith('content://') || lower.startsWith('file://')) return true;
  return /\.(mp3|m4a|aac|flac|wav|ogg|opus|oga|mp4|webm)(\?|$)/i.test(lower);
}

function showError(key) {
  const lang = useSettingsStore.getState().language || 'tr';
  Alert.alert('TINVIA', t(lang, key));
}

async function trackFromUri(uri) {
  const meta = await resolveUriMetadata(uri).catch(() => null);
  return {
    id: `external:${uri}`,
    uri,
    title: meta?.title || decodeName(uri),
    artist: meta?.artist || 'Unknown Artist',
    album: meta?.album || 'Unknown Album',
    durationMs: meta?.durationMs || 0,
    artworkUri: meta?.artworkUri || null,
  };
}

export async function handleOpenedUrl(url, { coldStart = false } = {}) {
  if (!url) return;
  if (url.startsWith('tinvia://')) return; // dev-client / app scheme
  if (!isSupportedAudioUri(url)) {
    console.warn('[Tinvia] unsupported open URL:', url);
    showError('unsupportedFile');
    return;
  }

  const track = await trackFromUri(url);
  const queue = usePlayerStore.getState().queue;
  const hasEphemeralSession = queue.some((tr) => isEphemeralId(tr.id));

  try {
    if (!coldStart && hasEphemeralSession) {
      // Warm start during a temporary session: append at the end.
      await appendExternalTrack(track);
    } else {
      // Cold start or no temporary session: replace and open Now Playing.
      await playTracks([track], 0, { kind: 'external', label: 'Opened file' });
      if (navigationRef.isReady()) navigationRef.navigate('NowPlaying');
    }
  } catch (e) {
    console.warn('[Tinvia] failed to open file:', e);
    showError('cannotOpenFile');
  }
}

// Serialize handling and ignore the same URL delivered twice within a short window
// (Linking can emit both the initial URL and the url event on some launches).
let chain = Promise.resolve();
let last = { url: null, at: 0 };

function enqueue(url, coldStart) {
  if (!url) return chain;
  if (url === last.url && Date.now() - last.at < 1500) return chain;
  last = { url, at: Date.now() };
  chain = chain
    .then(() => handleOpenedUrl(url, { coldStart }))
    .catch((e) => console.warn('[Tinvia] open chain failed:', e));
  return chain;
}

export function listenForOpenedFiles() {
  Linking.getInitialURL()
    .then((url) => enqueue(url, true))
    .catch(() => {});
  const sub = Linking.addEventListener('url', ({ url }) => enqueue(url, false));
  return () => sub.remove();
}
