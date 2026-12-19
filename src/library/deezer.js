export async function fetchArtistImage(name) {
    const q = (name || '').trim();
    if (!q || q.toLowerCase() === 'unknown artist')
        return null;
    const url = `https://api.deezer.com/search/artist?limit=1&q=${encodeURIComponent(q)}`;
    const res = await fetch(url);
    if (!res.ok)
        return null;
    const data = await res.json();
    const artist = data?.data?.[0];
    const img = artist?.picture_medium || artist?.picture_big || artist?.picture || null;
    return typeof img === 'string' && img.startsWith('http') ? img : null;
}
