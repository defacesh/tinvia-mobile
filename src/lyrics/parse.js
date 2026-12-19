const LRC_RE = /^\s*\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]\s*(.*)$/;
export function parseSyncedLyrics(synced) {
    if (!synced)
        return [];
    const lines = [];
    for (const raw of synced.split(/\r?\n/)) {
        const m = raw.match(LRC_RE);
        if (!m)
            continue;
        const mm = Number(m[1] || 0);
        const ss = Number(m[2] || 0);
        const fracRaw = (m[3] || '0').padEnd(3, '0').slice(0, 3);
        const ms = Number(fracRaw);
        const text = (m[4] || '').trim();
        lines.push({ timeMs: mm * 60_000 + ss * 1000 + ms, text });
    }
    return lines.sort((a, b) => a.timeMs - b.timeMs);
}
export function getActiveLyricIndex(lines, positionMs) {
    if (lines.length === 0)
        return -1;
    let lo = 0;
    let hi = lines.length - 1;
    let ans = -1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (lines[mid].timeMs <= positionMs + 250) {
            ans = mid;
            lo = mid + 1;
        }
        else
            hi = mid - 1;
    }
    return ans;
}
