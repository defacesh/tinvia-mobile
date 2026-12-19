const LRC_TAG_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LEADING_LINE_TAGS_RE = /^(?:\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]\s*)+/;
const SINGLE_LINE_TAG_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TAG_RE = /<(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?>/g;

function toMs(mm, ss, frac) {
  const ms = Number(String(frac || '0').padEnd(3, '0').slice(0, 3));
  const total = Number(mm) * 60_000 + Number(ss) * 1000 + ms;
  return Number.isFinite(total) ? total : null;
}

export function parseSyncedLyrics(synced) {
  if (!synced) return [];
  const lines = [];

  for (const raw of synced.split(/\r?\n/)) {
    LRC_TAG_RE.lastIndex = 0;
    const matches = [...raw.matchAll(LRC_TAG_RE)];
    if (matches.length === 0) continue;

    const text = raw.replace(LRC_TAG_RE, '').trim();

    for (const m of matches) {
      const timeMs = toMs(m[1], m[2], m[3]);
      if (timeMs !== null) {
        lines.push({ timeMs, text });
      }
    }
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

// Enhanced LRC: [mm:ss.xx]<mm:ss.xx>word <mm:ss.xx>word ...
export function parseWordSyncedLyrics(rawLrc) {
  if (!rawLrc) return [];
  const lines = [];

  for (const rawLine of rawLrc.split(/\r?\n/)) {
    const leadMatch = rawLine.match(LEADING_LINE_TAGS_RE);
    if (!leadMatch) continue;

    SINGLE_LINE_TAG_RE.lastIndex = 0;
    const lineTags = [...leadMatch[0].matchAll(SINGLE_LINE_TAG_RE)];
    const lineTimes = lineTags
      .map((m) => toMs(m[1], m[2], m[3]))
      .filter((t) => t !== null);
    if (lineTimes.length === 0) continue;

    const rest = rawLine.slice(leadMatch[0].length);

    WORD_TAG_RE.lastIndex = 0;
    const tags = [...rest.matchAll(WORD_TAG_RE)];

    let words = [];
    let text = rest.trim();

    if (tags.length > 0) {
      words = [];
      for (let i = 0; i < tags.length; i += 1) {
        const tag = tags[i];
        const startMs = toMs(tag[1], tag[2], tag[3]);
        const tokenStart = tag.index + tag[0].length;
        const tokenEnd = i + 1 < tags.length ? tags[i + 1].index : rest.length;
        const word = rest.slice(tokenStart, tokenEnd).trim();
        if (word && startMs !== null) {
          words.push({ timeMs: startMs, text: word });
        }
      }
      text = words.map((w) => w.text).join(' ');
    }

    for (const lineTimeMs of lineTimes) {
      lines.push({
        timeMs: lineTimeMs,
        text,
        words,
      });
    }
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

export function getActiveLyricIndex(lines, positionMs, leadMs = 250) {
  if (!Array.isArray(lines) || lines.length === 0) return -1;
  if (!Number.isFinite(positionMs)) return -1;

  const targetMs = positionMs + leadMs;
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].timeMs <= targetMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

// Fallback when the provider only ships line timing: distribute each line's
// window across its words so karaoke still lights up word by word.
export function estimateWordTimings(lines, fallbackEndMs = 0) {
  if (!Array.isArray(lines)) return [];
  return lines.map((line, i) => {
    if (Array.isArray(line.words) && line.words.length > 0) {
      return { ...line, estimated: false };
    }
    const words = (line.text || '').split(/\s+/).filter(Boolean);
    if (words.length === 0) return { ...line, words: [], estimated: false };

    const nextStart =
      lines[i + 1]?.timeMs ??
      (fallbackEndMs > line.timeMs ? fallbackEndMs : line.timeMs + 4000);
    const gap = Math.max(250, nextStart - line.timeMs);
    const maxSpan = Math.max(200, gap - 120);
    const span = Math.min(maxSpan, Math.max(350, words.length * 420));
    const per = span / words.length;

    return {
      ...line,
      text: words.join(' '),
      estimated: true,
      words: words.map((w, wi) => ({
        timeMs: Math.round(line.timeMs + wi * per),
        text: w,
      })),
    };
  });
}
