import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { X, Music2 } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { useLyricsStore } from '../store/lyricsStore';
import { fetchLyrics } from '../lyrics/lrclib';
import { parseSyncedLyrics, getActiveLyricIndex } from '../lyrics/parse';
import { seekTo } from '../player/controller';
export function LyricsPanel({ trackId, title, artist, onClose, lang, fullScreen = false }) {
    const { colors } = useTheme();
    const track = usePlayerStore((s) => s.queue.find((t) => t.id === trackId) ?? (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const positionMs = usePlayerStore((s) => s.positionMs);
    const cached = useLyricsStore((s) => s.byTrackId[trackId]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const scrollRef = useRef(null);
    const lineLayouts = useRef({});
    const [viewportH, setViewportH] = useState(280);
    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            if (!track || useLyricsStore.getState().byTrackId[trackId])
                return;
            setLoading(true);
            setError(null);
            try {
                const res = await fetchLyrics(track);
                if (cancelled)
                    return;
                useLyricsStore.getState().setLyrics(trackId, res ?? { none: true });
            }
            catch (e) {
                if (!cancelled)
                    setError(e?.message || 'Lyrics error');
            }
            finally {
                if (!cancelled)
                    setLoading(false);
            }
        };
        void run();
        return () => { cancelled = true; };
    }, [trackId, track]);
    const synced = useMemo(() => {
        if (!cached || 'none' in cached)
            return [];
        return parseSyncedLyrics(cached.synced);
    }, [cached]);
    const plain = useMemo(() => {
        if (!cached || 'none' in cached)
            return '';
        return cached.plain || (cached.synced ? cached.synced.replace(/\[[^\]]+\]/g, '').replace(/\n{3,}/g, '\n\n').trim() : '');
    }, [cached]);
    const activeIndex = useMemo(() => getActiveLyricIndex(synced, positionMs), [synced, positionMs]);
    useEffect(() => {
        if (activeIndex < 0)
            return;
        const y = lineLayouts.current[activeIndex];
        if (typeof y !== 'number')
            return;
        const target = Math.max(0, y - viewportH * 0.35);
        scrollRef.current?.scrollTo({ y: target, animated: true });
    }, [activeIndex, viewportH]);
    return (<View style={[styles.wrap, fullScreen && styles.wrapFull, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={styles.headerMeta}>
          <Text style={[styles.kicker, { color: colors.accent }]}>{lang === 'tr' ? 'SENKRON SÖZLER' : 'SYNCED LYRICS'}</Text>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text numberOfLines={1} style={[styles.artist, { color: colors.textSecondary }]}>{artist}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle }]}>
          <X size={16} color={colors.textSecondary}/>
        </Pressable>
      </View>

      {loading && (<View style={styles.center}>
          <ActivityIndicator size="small" color={colors.accent}/>
          <Text style={[styles.muted, { color: colors.textSecondary }]}>{lang === 'tr' ? 'Şarkı sözü aranıyor...' : 'Looking up lyrics...'}</Text>
        </View>)}

      {!loading && error && (<View style={styles.center}>
          <Text style={[styles.muted, { color: colors.danger }]}>{error}</Text>
        </View>)}

      {!loading && !error && cached && 'none' in cached && (<View style={styles.center}>
          <Music2 size={22} color={colors.textTertiary}/>
          <Text style={[styles.muted, { color: colors.textSecondary }]}>{lang === 'tr' ? 'Şarkı sözü bulunamadı.' : 'No lyrics found.'}</Text>
        </View>)}

      {!loading && !error && cached && !('none' in cached) && synced.length > 0 && (<ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={[styles.scrollContent, { paddingTop: viewportH * 0.2, paddingBottom: viewportH * 0.45 }]} showsVerticalScrollIndicator={false} onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}>
          {synced.map((line, i) => {
                const active = i === activeIndex;
                const near = Math.abs(i - activeIndex) === 1;
                return (<Pressable key={`${line.timeMs}-${i}`} onPress={() => { void seekTo(line.timeMs); }} onLayout={(e) => { lineLayouts.current[i] = e.nativeEvent.layout.y; }}>
                <Text style={[
                        styles.syncedLine,
                        {
                            color: active ? colors.accent : near ? colors.textSecondary : colors.textTertiary,
                            opacity: active ? 1 : near ? 0.85 : 0.45,
                            fontSize: active ? 28 : 20,
                            lineHeight: active ? 38 : 30,
                        },
                    ]}>
                  {line.text || '♪'}
                </Text>
              </Pressable>);
            })}
          <Text style={[styles.source, { color: colors.textTertiary }]}>LRCLIB · synced</Text>
        </ScrollView>)}

      {!loading && !error && cached && !('none' in cached) && synced.length === 0 && (<ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={[styles.plain, { color: colors.textSecondary }]}>{plain}</Text>
          <Text style={[styles.source, { color: colors.textTertiary }]}>LRCLIB</Text>
        </ScrollView>)}

      {!loading && !error && !cached && (<View style={styles.center}>
          <ActivityIndicator size="small" color={colors.accent}/>
          <Text style={[styles.muted, { color: colors.textSecondary }]}>{lang === 'tr' ? 'Şarkı sözü aranıyor...' : 'Looking up lyrics...'}</Text>
        </View>)}
    </View>);
}
const styles = StyleSheet.create({
    wrap: { marginTop: 8, marginBottom: 10, borderWidth: 1, borderRadius: 24, padding: 16, minHeight: 320, maxHeight: 460, overflow: 'hidden' },
    wrapFull: { flex: 1, minHeight: undefined, maxHeight: undefined, marginTop: 0, marginBottom: 0, borderRadius: 28 },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 6 },
    headerMeta: { flex: 1, minWidth: 0 },
    kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
    title: { fontSize: 18, fontWeight: '700', marginTop: 6 },
    artist: { fontSize: 13, marginTop: 3 },
    closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    center: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 },
    muted: { fontSize: 13, textAlign: 'center' },
    scroll: { flex: 1 },
    scrollContent: { paddingTop: 12, paddingBottom: 24 },
    syncedLine: { fontWeight: '700', paddingVertical: 10 },
    plain: { fontSize: 15, lineHeight: 26 },
    source: { marginTop: 20, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
});
