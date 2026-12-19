import * as MediaLibrary from 'expo-media-library/legacy';
import { useLibraryStore } from '../store/libraryStore';
import { replaceTracksInDb } from './db';
import { canUseNativeMetadata, scanAudioNative, resolveArtworkNative } from './nativeMetadata';
import { fetchArtistImage } from './deezer';
function nameFromFilename(filename) {
    return filename.replace(/\.[^/.]+$/, '').replace(/[_]+/g, ' ').trim();
}
function guessArtistTitle(filename) {
    const base = nameFromFilename(filename);
    const parts = base.split(' - ');
    if (parts.length >= 2) {
        return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
    }
    return { artist: 'Unknown Artist', title: base || 'Unknown Track' };
}
export async function requestAudioPermission() {
    const perm = await MediaLibrary.requestPermissionsAsync(false, ['audio']);
    const granted = perm.granted || perm.status === 'granted';
    useLibraryStore.getState().setPermission(granted, perm.canAskAgain !== false);
    return granted;
}
async function resolveAlbumTitle(albumId, cache) {
    const cached = cache.get(albumId);
    if (cached)
        return cached;
    try {
        const album = await MediaLibrary.getAlbumAsync(albumId);
        const title = (album?.title && String(album.title).trim()) || `Album ${albumId}`;
        cache.set(albumId, title);
        return title;
    }
    catch {
        const fallback = `Album ${albumId}`;
        cache.set(albumId, fallback);
        return fallback;
    }
}
async function scanWithMediaLibrary() {
    const granted = await requestAudioPermission();
    if (!granted)
        return [];
    const tracks = [];
    let after = undefined;
    let hasNextPage = true;
    const albumNameById = new Map();
    while (hasNextPage) {
        const page = await MediaLibrary.getAssetsAsync({
            mediaType: 'audio',
            first: 500,
            after,
        });
        for (const asset of page.assets) {
            const { artist, title } = guessArtistTitle(asset.filename || 'Unknown Track');
            const albumId = asset.albumId ? String(asset.albumId) : null;
            const album = albumId ? await resolveAlbumTitle(albumId, albumNameById) : 'Unknown Album';
            tracks.push({
                id: String(asset.id),
                uri: asset.uri,
                title,
                artist,
                album,
                albumId,
                artistId: artist || 'Unknown Artist',
                durationMs: Math.round((asset.duration || 0) * 1000),
                artworkUri: albumId ? `content://media/external/audio/albumart/${albumId}` : null,
                dateAdded: asset.creationTime ? Math.round(asset.creationTime) : undefined,
                mime: asset.mimeType ?? null,
            });
        }
        hasNextPage = page.hasNextPage;
        after = page.endCursor;
    }
    return tracks.sort((a, b) => a.title.localeCompare(b.title));
}
async function enrichArtistImagesInBackground() {
    const state = useLibraryStore.getState();
    const names = state.artists.map((a) => a.name).filter((n) => n && n !== 'Unknown Artist');
    for (const name of names) {
        const current = useLibraryStore.getState().artistImages[name];
        if (current)
            continue;
        try {
            const img = await fetchArtistImage(name);
            if (img)
                useLibraryStore.getState().setArtistImage(name, img);
        }
        catch {
            // ignore per-artist failures
        }
    }
}
async function enrichArtworkInBackground(tracks) {
    const batchSize = 12;
    const flushEvery = 8; // ~96 tracks between UI/store updates
    let changed = false;
    let dirty = false;
    let batches = 0;
    const next = [...tracks];
    for (let i = 0; i < next.length; i += batchSize) {
        const slice = next.slice(i, i + batchSize);
        const results = await Promise.all(slice.map(async (t) => {
            if (t.artworkUri)
                return t.artworkUri;
            return await resolveArtworkNative(t.id, t.uri);
        }));
        for (let j = 0; j < slice.length; j++) {
            const art = results[j];
            if (art && !next[i + j].artworkUri) {
                next[i + j] = { ...next[i + j], artworkUri: art };
                dirty = true;
                changed = true;
            }
        }
        batches += 1;
        if (dirty && batches % flushEvery === 0) {
            // Progressive update so UI shows covers as they resolve.
            useLibraryStore.getState().setTracks([...next]);
            dirty = false;
        }
    }
    if (dirty) {
        useLibraryStore.getState().setTracks([...next]);
        dirty = false;
    }
    if (changed) {
        try {
            replaceTracksInDb(next);
        }
        catch (e) {
            console.warn('[Tinvia] db save (art) failed:', e);
        }
    }
}
export async function scanDeviceLibrary() {
    const store = useLibraryStore.getState();
    if (store.isScanning)
        return store.tracks;
    store.setScanning(true);
    try {
        let tracks = [];
        if (canUseNativeMetadata()) {
            try {
                // Permission still requested via MediaLibrary for consistent UX/prompt.
                const granted = await requestAudioPermission();
                if (!granted)
                    return [];
                tracks = await scanAudioNative();
            }
            catch (e) {
                console.warn('[Tinvia] native scan failed, falling back:', e);
                tracks = await scanWithMediaLibrary();
            }
        }
        else {
            tracks = await scanWithMediaLibrary();
        }
        // Preserve only previously resolved (real) artwork; ignore old guessed content://albumart URIs.
        const prev = new Map(useLibraryStore.getState().tracks.map((t) => [t.id, t.artworkUri]));
        const isGoodArtwork = (u) => !!u && (u.startsWith('file://') || u.startsWith('http://') || u.startsWith('https://'));
        tracks = tracks.map((t) => {
            if (isGoodArtwork(t.artworkUri))
                return t;
            const oldArt = prev.get(t.id);
            return { ...t, artworkUri: isGoodArtwork(oldArt) ? oldArt : null };
        });
        tracks.sort((a, b) => a.title.localeCompare(b.title));
        useLibraryStore.getState().setTracks(tracks);
        useLibraryStore.getState().setLastScanAt(Date.now());
        useLibraryStore.getState().setScanError(null);
        try {
            replaceTracksInDb(tracks);
        }
        catch (e) {
            console.warn('[Tinvia] db save failed:', e);
        }
        // Background artwork enrichment (native only).
        if (canUseNativeMetadata()) {
            void enrichArtworkInBackground(tracks).catch((e) => console.warn('[Tinvia] artwork enrich failed:', e));
        }
        void enrichArtistImagesInBackground().catch(() => { });
        return tracks;
    }
    catch (e) {
        console.warn('[Tinvia] scan failed:', e);
        useLibraryStore.getState().setScanError(String(e?.message || e || 'Scan failed'));
        return useLibraryStore.getState().tracks;
    }
    finally {
        useLibraryStore.getState().setScanning(false);
    }
}
