function clean(s) {
    return (s ?? '').trim();
}
export async function fetchLyrics(track) {
    const title = clean(track.title);
    const artist = clean(track.artist);
    if (!title || title === 'Unknown Track')
        return null;
    const params = new URLSearchParams();
    params.set('track_name', title);
    if (artist && artist !== 'Unknown Artist')
        params.set('artist_name', artist);
    if (track.album && track.album !== 'Unknown Album')
        params.set('album_name', track.album);
    if (track.durationMs && track.durationMs > 0)
        params.set('duration', String(Math.round(track.durationMs / 1000)));
    const url = `https://lrclib.net/api/get?${params.toString()}`;
    const res = await fetch(url, {
        headers: { 'User-Agent': 'TINVIA-Mobile/0.1.0 (https://github.com/defacesh/tinvia)' },
    });
    if (res.status === 404)
        return null;
    if (!res.ok)
        throw new Error(`Lyrics request failed: ${res.status}`);
    const data = await res.json();
    const plain = clean(data?.plainLyrics) || null;
    const synced = clean(data?.syncedLyrics) || null;
    if (!plain && !synced)
        return null;
    return { plain, synced, source: 'lrclib' };
}
