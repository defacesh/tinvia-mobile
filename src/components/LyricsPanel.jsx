import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  Animated,
} from 'react-native';
import TrackPlayer from 'react-native-track-player';
import { X, Music2, RotateCcw } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { useLyricsStore } from '../store/lyricsStore';
import { fetchLyrics } from '../lyrics/lrclib';
import {
  parseSyncedLyrics,
  parseWordSyncedLyrics,
  estimateWordTimings,
  getActiveLyricIndex,
} from '../lyrics/parse';
import { seekTo } from '../player/controller';

let LinearGradientComponent = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  LinearGradientComponent = require('expo-linear-gradient').LinearGradient;
} catch {
  LinearGradientComponent = null;
}

let BlurViewComponent = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  BlurViewComponent = require('expo-blur').BlurView;
} catch {
  BlurViewComponent = null;
}

function hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) {
    return `rgba(10,10,12,${alpha})`;
  }
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(10,10,12,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

const SyncedLine = React.memo(function SyncedLine({
  line,
  isActiveLine,
  isNear,
  positionMs,
  wordLeadMs,
  colors,
  fontSize,
  lineHeight,
  compact,
}) {
  const focusAnim = useRef(new Animated.Value(isActiveLine ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(focusAnim, {
      toValue: isActiveLine ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [isActiveLine, focusAnim]);

  const activeWordIndex = useMemo(() => {
    if (!isActiveLine || !line.words?.length) return -1;
    let idx = -1;
    for (let i = 0; i < line.words.length; i += 1) {
      if (line.words[i].timeMs <= positionMs + wordLeadMs) idx = i;
      else break;
    }
    return idx;
  }, [isActiveLine, line.words, positionMs, wordLeadMs]);

  const scale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1],
  });

  const base = {
    fontSize,
    lineHeight,
    fontWeight: isActiveLine ? '800' : '600',
    letterSpacing: compact ? -0.25 : -0.45,
  };

  if (!line.words?.length) {
    return (
      <Animated.View style={[styles.lineRow, { transform: [{ scale }] }]}>
        <Text
          style={[
            base,
            {
              color: isActiveLine ? colors.text : colors.textTertiary,
              opacity: isActiveLine ? 1 : isNear ? 0.1 : 0.03,
            },
          ]}
        >
          {line.text || '• • •'}
        </Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.lineRow, { transform: [{ scale }] }]}>
      <Text style={base}>
        {line.words.map((w, i) => {
          const current = isActiveLine && i === activeWordIndex;
          const past = isActiveLine && i < activeWordIndex;
          const opacity = isActiveLine
            ? current
              ? 1
              : past
                ? 0.11
                : 0.03
            : isNear
              ? 0.06
              : 0.025;

          return (
            <Text
              key={`${w.timeMs}-${i}`}
              style={{
                color: current ? colors.text : colors.textTertiary,
                opacity,
                fontWeight: current ? '800' : '600',
              }}
            >
              {w.text}
              {i < line.words.length - 1 ? ' ' : ''}
            </Text>
          );
        })}
      </Text>
    </Animated.View>
  );
});

export function LyricsPanel({
  trackId,
  title,
  artist,
  onClose,
  lang,
  fullScreen = false,
  bare = false,
}) {
  const { colors } = useTheme();
  const track = usePlayerStore(
    (s) =>
      s.queue.find((t) => t.id === trackId) ??
      (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null)
  );
  const storePositionMs = usePlayerStore((s) => s.positionMs);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const durationMs = usePlayerStore((s) => s.durationMs);
  const cached = useLyricsStore((s) => s.byTrackId[trackId]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const scrollRef = useRef(null);
  const lineLayouts = useRef({});
  const [viewportH, setViewportH] = useState(280);

  useEffect(() => {
    lineLayouts.current = {};
    setError(null);
  }, [trackId]);

  const [tickMs, setTickMs] = useState(null);
  useEffect(() => {
    if (!isPlaying) {
      setTickMs(null);
      return;
    }
    let cancelled = false;
    const id = setInterval(() => {
      TrackPlayer.getProgress()
        .then(({ position }) => {
          if (!cancelled && typeof position === 'number' && Number.isFinite(position)) {
            setTickMs(Math.round(position * 1000));
          }
        })
        .catch(() => {});
    }, 100);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isPlaying, trackId]);

  const positionMs = isPlaying && tickMs !== null ? tickMs : storePositionMs;

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!track || !trackId || useLyricsStore.getState().byTrackId[trackId]) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetchLyrics(track);
        if (cancelled) return;
        useLyricsStore.getState().setLyrics(trackId, res ?? { none: true });
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Lyrics error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [trackId, track, retryNonce]);

  const synced = useMemo(() => {
    if (!cached || 'none' in cached) return [];
    return parseSyncedLyrics(cached.synced);
  }, [cached]);

  const { wordLines, timingMode } = useMemo(() => {
    if (!cached || 'none' in cached) return { wordLines: [], timingMode: 'none' };
    const parsed = parseWordSyncedLyrics(cached.synced);
    if (parsed.some((l) => l.words.length > 0)) {
      return { wordLines: parsed, timingMode: 'karaoke' };
    }
    const baseSynced = parseSyncedLyrics(cached.synced);
    if (baseSynced.length > 0) {
      return {
        wordLines: estimateWordTimings(baseSynced, durationMs),
        timingMode: 'estimated',
      };
    }
    return { wordLines: [], timingMode: 'none' };
  }, [cached, durationMs]);

  const hasWordTiming = wordLines.some((l) => l.words.length > 0);
  const wordLeadMs = timingMode === 'estimated' ? 60 : 120;

  const plain = useMemo(() => {
    if (!cached || 'none' in cached) return '';
    return (
      cached.plain ||
      (cached.synced
        ? cached.synced
            .replace(/\[[^\]]+\]/g, '')
            .replace(/<[^>]+>/g, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
        : '')
    );
  }, [cached]);

  const activeIndex = useMemo(
    () => getActiveLyricIndex(synced, positionMs),
    [synced, positionMs]
  );
  const activeWordLineIndex = useMemo(
    () => getActiveLyricIndex(wordLines, positionMs),
    [wordLines, positionMs]
  );
  const renderedActiveIndex = hasWordTiming ? activeWordLineIndex : activeIndex;

  useEffect(() => {
    if (renderedActiveIndex < 0) return;
    const y = lineLayouts.current[renderedActiveIndex];
    if (typeof y !== 'number') return;
    const target = Math.max(0, y - viewportH * 0.35);
    scrollRef.current?.scrollTo({ y: target, animated: true });
  }, [renderedActiveIndex, viewportH]);

  const compact = bare && !fullScreen;
  const padTop = compact ? 10 : Math.max(18, viewportH * 0.18);
  const padBottom = compact ? 28 : Math.max(32, viewportH * 0.32);
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.1)';
  const surface = colors.surface1 || 'rgba(255,255,255,0.08)';
  const baseBg = bare ? colors.bg : colors.bgSurface;

  const renderEdgeBlur = (position) => {
    const isTop = position === 'top';
    const Blur = BlurViewComponent;
    const Gradient = LinearGradientComponent;
    const gradColors = isTop
      ? [hexToRgba(baseBg, 0.96), hexToRgba(baseBg, 0)]
      : [hexToRgba(baseBg, 0), hexToRgba(baseBg, 0.96)];

    return (
      <View
        pointerEvents="none"
        style={[
          styles.edgeWrap,
          isTop ? styles.edgeTop : styles.edgeBottom,
        ]}
      >
        {Blur ? (
          <Blur
            intensity={28}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {Gradient ? (
          <Gradient
            colors={gradColors}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isTop
                  ? hexToRgba(baseBg, 0.65)
                  : hexToRgba(baseBg, 0.65),
              },
            ]}
          />
        )}
      </View>
    );
  };

  const renderEdgeFades = () => {
    if (!fullScreen && bare) return null;
    return (
      <>
        {renderEdgeBlur('top')}
        {renderEdgeBlur('bottom')}
      </>
    );
  };

  return (
    <View
      style={[
        styles.wrap,
        fullScreen && styles.wrapFull,
        bare && styles.wrapBare,
        {
          backgroundColor: bare ? 'transparent' : colors.bgSurface,
          borderColor: border,
        },
      ]}
    >
      {!bare && (
        <View style={[styles.header, { borderBottomColor: border }]}>
          <View style={styles.headerMeta}>
            <View style={[styles.badge, { backgroundColor: surface }]}>
              <Text style={[styles.kicker, { color: colors.text }]}>
                {timingMode === 'karaoke'
                  ? 'KARAOKE'
                  : timingMode === 'estimated'
                    ? lang === 'tr'
                      ? 'TAHMİNİ KELİME'
                      : 'ESTIMATED'
                    : lang === 'tr'
                      ? 'SENKRON SÖZLER'
                      : 'SYNCED LYRICS'}
              </Text>
            </View>
            <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
              {title}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.artist, { color: colors.textSecondary }]}
            >
              {artist}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [
              styles.closeBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <X size={16} color={colors.text} />
          </Pressable>
        </View>
      )}

      {loading && (
        <View style={[styles.center, bare && styles.centerBare]}>
          <ActivityIndicator size="small" color={colors.text} />
          <Text style={[styles.muted, { color: colors.textSecondary }]}>
            {lang === 'tr' ? 'Şarkı sözü aranıyor...' : 'Looking up lyrics...'}
          </Text>
        </View>
      )}

      {!loading && error && (
        <View style={[styles.center, bare && styles.centerBare]}>
          <Text style={[styles.muted, { color: colors.danger }]}>{error}</Text>
          <Pressable
            onPress={() => setRetryNonce((n) => n + 1)}
            style={({ pressed }) => [
              styles.retryBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <RotateCcw size={14} color={colors.text} />
            <Text style={[styles.retryText, { color: colors.text }]}>
              {lang === 'tr' ? 'Tekrar dene' : 'Retry'}
            </Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && cached && 'none' in cached && (
        <View style={[styles.center, bare && styles.centerBare]}>
          <View style={[styles.emptyIcon, { backgroundColor: surface }]}>
            <Music2 size={20} color={colors.textSecondary} />
          </View>
          <Text style={[styles.muted, { color: colors.textSecondary }]}>
            {lang === 'tr' ? 'Şarkı sözü bulunamadı.' : 'No lyrics found.'}
          </Text>
        </View>
      )}

      {!loading && !error && cached && !('none' in cached) && hasWordTiming && (
        <View style={styles.scrollStage}>
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: padTop, paddingBottom: padBottom },
            ]}
            showsVerticalScrollIndicator={false}
            onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
          >
            {wordLines.map((line, i) => {
              const active = i === activeWordLineIndex;
              const near = Math.abs(i - activeWordLineIndex) === 1;
              const linePos = active ? positionMs : line.timeMs;
              return (
                <Pressable
                  key={`${line.timeMs}-${i}`}
                  onPress={() => {
                    void seekTo(line.timeMs);
                  }}
                  onLayout={(e) => {
                    lineLayouts.current[i] = e.nativeEvent.layout.y;
                  }}
                  style={({ pressed }) => [
                    styles.linePress,
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <SyncedLine
                    line={line}
                    isActiveLine={active}
                    isNear={near}
                    positionMs={linePos}
                    wordLeadMs={wordLeadMs}
                    colors={colors}
                    compact={compact}
                    fontSize={active ? (compact ? 19 : 28) : compact ? 15 : 21}
                    lineHeight={active ? (compact ? 27 : 38) : compact ? 22 : 30}
                  />
                </Pressable>
              );
            })}
            <Text style={[styles.source, { color: colors.textTertiary, opacity: 0.35 }]}>
              LRCLIB · {timingMode}
            </Text>
          </ScrollView>
          {renderEdgeFades()}
        </View>
      )}

      {!loading &&
        !error &&
        cached &&
        !('none' in cached) &&
        !hasWordTiming &&
        synced.length > 0 && (
          <View style={styles.scrollStage}>
            <ScrollView
              ref={scrollRef}
              style={styles.scroll}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingTop: padTop, paddingBottom: padBottom },
              ]}
              showsVerticalScrollIndicator={false}
              onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
            >
              {synced.map((line, i) => {
                const active = i === activeIndex;
                const near = Math.abs(i - activeIndex) === 1;
                return (
                  <Pressable
                    key={`${line.timeMs}-${i}`}
                    onPress={() => {
                      void seekTo(line.timeMs);
                    }}
                    onLayout={(e) => {
                      lineLayouts.current[i] = e.nativeEvent.layout.y;
                    }}
                    style={({ pressed }) => [
                      styles.linePress,
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.syncedLine,
                        {
                          color: active ? colors.text : colors.textTertiary,
                          opacity: active ? 1 : near ? 0.14 : 0.04,
                          fontSize: active ? (compact ? 19 : 28) : compact ? 15 : 21,
                          lineHeight: active ? (compact ? 27 : 38) : compact ? 22 : 30,
                        },
                      ]}
                    >
                      {line.text || '♪'}
                    </Text>
                  </Pressable>
                );
              })}
              <Text style={[styles.source, { color: colors.textTertiary, opacity: 0.35 }]}>
                LRCLIB · synced
              </Text>
            </ScrollView>
            {renderEdgeFades()}
          </View>
        )}

      {!loading &&
        !error &&
        cached &&
        !('none' in cached) &&
        !hasWordTiming &&
        synced.length === 0 && (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.plain, { color: colors.textSecondary }]}>
              {plain}
            </Text>
            <Text style={[styles.source, { color: colors.textTertiary }]}>LRCLIB</Text>
          </ScrollView>
        )}

      {!loading && !error && !cached && (
        <View style={[styles.center, bare && styles.centerBare]}>
          <ActivityIndicator size="small" color={colors.text} />
          <Text style={[styles.muted, { color: colors.textSecondary }]}>
            {lang === 'tr' ? 'Şarkı sözü aranıyor...' : 'Looking up lyrics...'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 24,
    padding: 16,
    minHeight: 320,
    maxHeight: 460,
    overflow: 'hidden',
  },
  wrapFull: {
    flex: 1,
    minHeight: undefined,
    maxHeight: undefined,
    marginTop: 0,
    marginBottom: 0,
    borderRadius: 28,
  },
  wrapBare: {
    flex: 1,
    minHeight: 0,
    maxHeight: undefined,
    marginTop: 0,
    marginBottom: 0,
    borderWidth: 0,
    borderRadius: 0,
    padding: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerMeta: { flex: 1, minWidth: 0 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.35, marginTop: 7 },
  artist: { fontSize: 13, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
  },
  centerBare: { flex: 1, minHeight: 0 },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: { fontSize: 13, textAlign: 'center' },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  retryText: { fontSize: 12, fontWeight: '700' },
  scrollStage: { flex: 1, position: 'relative', overflow: 'hidden' },
  scroll: { flex: 1 },
  scrollContent: { paddingTop: 12, paddingBottom: 24 },
  linePress: { paddingVertical: 5 },
  lineRow: { paddingVertical: 2 },
  syncedLine: { fontWeight: '700', paddingVertical: 4, letterSpacing: -0.4 },
  plain: { fontSize: 16, lineHeight: 28 },
  source: {
    marginTop: 22,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  edgeWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 58,
    zIndex: 2,
    overflow: 'hidden',
  },
  edgeTop: { top: 0 },
  edgeBottom: { bottom: 0 },
});
