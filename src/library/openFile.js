import { Linking, Alert } from 'react-native';
import { playTracks, appendExternalTrack } from '../player/controller';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { isEphemeralId } from '../player/trackIds';
import { resolveUriMetadata } from './nativeMetadata';
import { navigationRef } from '../app/navigation';
import { t } from '../i18n/strings';

const AUDIO_EXT_RE = /\.(mp3|m4a|aac|flac|wav|ogg|opus|oga|mp4|webm)(\?|$)/i;
const METADATA_TIMEOUT_MS = 2500;

function decodeName(uri) {
  try {
    const raw = decodeURIComponent((uri.split('/').pop() || uri).split('?')[0]);
    return raw.replace(/\.[^/.]+$/, '').replace(/[_+]+/g, ' ').trim() || 'Audio file';
  } catch {
    return 'Audio file';
  }
}

function isSupportedAudioUri(url) {
  const lower = url.trim().toLowerCase();
  if (lower.startsWith('content://') || lower.startsWith('file://')) return true;
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return AUDIO_EXT_RE.test(lower);
  }
  return AUDIO_EXT_RE.test(lower);
}

function showError(key) {
  const lang = useSettingsStore.getState().language || 'tr';
  Alert.alert('TINVIA', t(lang, key));
}

function resolveMetadataWithTimeout(uri) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, METADATA_TIMEOUT_MS);

    resolveUriMetadata(uri)
      .then((meta) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(meta);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      });
  });
}

async function trackFromUri(uri) {
  const meta = await resolveMetadataWithTimeout(uri);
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

function navigateToNowPlaying() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('NowPlaying');
  }
}

export async function handleOpenedUrl(url, { coldStart = false } = {}) {
  if (!url || typeof url !== 'string') return;
  const cleanUrl = url.trim();
  if (cleanUrl.startsWith('tinvia://')) return;

  if (!isSupportedAudioUri(cleanUrl)) {
    console.warn('[Tinvia] unsupported open URL:', cleanUrl);
    showError('unsupportedFile');
    return;
  }

  const track = await trackFromUri(cleanUrl);
  const queue = usePlayerStore.getState().queue ?? [];
  const hasEphemeralSession = queue.some((tr) => isEphemeralId(tr.id));

  try {
    if (!coldStart && hasEphemeralSession) {
      await appendExternalTrack(track);
    } else {
      const lang = useSettingsStore.getState().language || 'tr';
      await playTracks([track], 0, {
        kind: 'external',
        label: t(lang, 'openFile') || 'Opened file',
      });
      navigateToNowPlaying();
    }
  } catch (e) {
    console.warn('[Tinvia] failed to open file:', e);
    showError('cannotOpenFile');
  }
}

let chain = Promise.resolve();
let last = { url: null, at: 0 };

function enqueue(url, coldStart) {
  if (!url) return chain;
  const now = Date.now();
  if (url === last.url && now - last.at < 1500) return chain;
  last = { url, at: now };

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
