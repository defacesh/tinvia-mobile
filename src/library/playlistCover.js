import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

// Copies the picked image into app storage so the cover survives temporary URI grants.
export async function pickAndStorePlaylistCover(playlistId) {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: false, copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const dir = new Directory(Paths.document, 'playlist-covers');
  if (!dir.exists) dir.create({ intermediates: true });
  const ext = (asset.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const dest = new File(dir, `${playlistId}.${ext}`);
  if (dest.exists) dest.delete();
  const src = new File(asset.uri);
  await src.copy(dest);
  return dest.uri;
}

export function removeStoredPlaylistCover(playlistId, coverUri) {
  try {
    if (!coverUri) return;
    const file = new File(coverUri);
    if (file.exists) file.delete();
  } catch {
    // ignore
  }
}
