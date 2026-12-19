function clean(s) {
  return String(s ?? '').trim();
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TINVIA-Mobile/0.1.0 (https://github.com/defacesh/tinvia)',
      },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Lyrics request failed: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLyrics(track) {
  if (!track) return null;
  const title = clean(track.title);
  const artist = clean(track.artist);
  const album = clean(track.album);
  if (!title || title === 'Unknown Track') return null;

  const params = new URLSearchParams();
  params.set('track_name', title);
  if (artist && artist !== 'Unknown Artist') params.set('artist_name', artist);
  if (album && album !== 'Unknown Album') params.set('album_name', album);
  if (track.durationMs && track.durationMs > 0) {
    params.set('duration', String(Math.round(track.durationMs / 1000)));
  }

  let data = await fetchJsonWithTimeout(
    `https://lrclib.net/api/get?${params.toString()}`
  );

  if (!data && artist && artist !== 'Unknown Artist') {
    const searchParams = new URLSearchParams({
      track_name: title,
      artist_name: artist,
    });
    const list = await fetchJsonWithTimeout(
      `https://lrclib.net/api/search?${searchParams.toString()}`
    );
    if (Array.isArray(list) && list.length > 0) {
      data = list.find((item) => item?.syncedLyrics || item?.plainLyrics) ?? null;
    }
  }

  if (!data) return null;

  const plain = clean(data?.plainLyrics) || null;
  const synced = clean(data?.syncedLyrics) || null;
  if (!plain && !synced) return null;

  return { plain, synced, source: 'lrclib' };
}
