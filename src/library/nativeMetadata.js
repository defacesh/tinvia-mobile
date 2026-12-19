import { NativeModules, Platform } from 'react-native';
const Native = NativeModules.TinviaMetadata;
export function canUseNativeMetadata() {
    return Platform.OS === 'android' && !!Native?.scanAudio;
}
export async function scanAudioNative() {
    if (!Native?.scanAudio)
        throw new Error('TinviaMetadata unavailable');
    const rows = await Native.scanAudio();
    return rows.map((r) => ({
        id: String(r.id),
        uri: String(r.uri),
        title: r.title || 'Unknown Track',
        artist: r.artist || 'Unknown Artist',
        album: r.album || 'Unknown Album',
        albumId: r.albumId ?? null,
        artistId: r.artistId ?? r.artist ?? null,
        durationMs: Math.round(Number(r.durationMs || 0)),
        artworkUri: null,
        trackNumber: r.trackNumber ?? null,
        year: r.year ?? null,
        mime: r.mime ?? null,
        size: r.size ?? null,
        dateAdded: r.dateAdded ?? null,
    }));
}
export async function resolveArtworkNative(id, uri) {
    if (!Native?.getArtwork)
        return null;
    try {
        const out = await Native.getArtwork(id, uri);
        return typeof out === 'string' && out.length > 0 ? out : null;
    }
    catch {
        return null;
    }
}

export async function resolveUriMetadata(uri) {
    if (!Native?.getAudioMetadata)
        return null;
    const m = await Native.getAudioMetadata(uri);
    if (!m)
        return null;
    return {
        title: m.title || null,
        artist: m.artist || null,
        album: m.album || null,
        albumArtist: m.albumArtist || null,
        genre: m.genre || null,
        year: m.year || null,
        trackNumber: m.trackNumber ?? null,
        durationMs: m.durationMs ? Math.round(m.durationMs) : 0,
        artworkUri: m.artworkUri || null,
    };
}

export function updateHomeWidget(title, artist, isPlaying, artworkUri, positionMs = 0, durationMs = 0) {
    if (!Native?.updateWidget)
        return;
    Native.updateWidget(title ?? null, artist ?? null, !!isPlaying, artworkUri ?? null, Math.round(positionMs || 0), Math.round(durationMs || 0)).catch(() => { });
}

export function updateHomeWidgetProgress(positionMs, durationMs) {
    if (!Native?.updateWidgetProgress)
        return;
    Native.updateWidgetProgress(Math.round(positionMs || 0), Math.round(durationMs || 0)).catch(() => { });
}

export async function resolveShareableArtworkUri(path) {
    if (!Native?.getShareableUri || !path)
        return null;
    try {
        return await Native.getShareableUri(path);
    }
    catch {
        return null;
    }
}
