import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import {
  X,
  Trash2,
  ArrowUpToLine,
  ChevronUp,
  ChevronDown,
  Play,
  ListMusic,
  History,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
import { formatDuration } from '../utils/format';
import {
  skipToIndex,
  removeFromQueue,
  moveInQueue,
  clearQueue,
} from '../player/controller';

const QueueTrackRow = React.memo(function QueueTrackRow({
  item,
  realIndex,
  isPast,
  canMoveNext,
  canMoveUp,
  canMoveDown,
  colors,
  surface,
  border,
  muted,
  accent,
  unknownArtistLabel,
  onSkip,
  onMoveNext,
  onMoveUp,
  onMoveDown,
  onRemove,
}) {
  return (
    <Pressable
      onPress={onSkip}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? surface : 'transparent',
          borderBottomColor: border,
          opacity: isPast ? 0.55 : 1,
        },
      ]}
    >
      <Artwork uri={item.artworkUri} size={46} radius={10} />

      <View style={styles.meta}>
        <Text
          numberOfLines={1}
          style={[styles.trackTitle, { color: colors.text }]}
        >
          {item.title}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.trackArtist, { color: colors.textSecondary }]}
        >
          {item.artist || unknownArtistLabel}
        </Text>
      </View>

      <Text style={[styles.duration, { color: muted }]}>
        {formatDuration(item.durationMs)}
      </Text>

      {!isPast && (
        <View style={styles.reorder}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move to next"
            disabled={!canMoveNext}
            onPress={onMoveNext}
            hitSlop={8}
            style={[styles.smallBtn, !canMoveNext && styles.disabledBtn]}
          >
            <ArrowUpToLine size={15} color={canMoveNext ? accent : muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move up"
            disabled={!canMoveUp}
            onPress={onMoveUp}
            hitSlop={8}
            style={[styles.smallBtn, !canMoveUp && styles.disabledBtn]}
          >
            <ChevronUp size={15} color={muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move down"
            disabled={!canMoveDown}
            onPress={onMoveDown}
            hitSlop={8}
            style={[styles.smallBtn, !canMoveDown && styles.disabledBtn]}
          >
            <ChevronDown size={15} color={muted} />
          </Pressable>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Remove"
        onPress={onRemove}
        hitSlop={10}
        style={({ pressed }) => [
          styles.removeBtn,
          { opacity: pressed ? 0.5 : 1 },
        ]}
      >
        <X size={16} color={muted} />
      </Pressable>
    </Pressable>
  );
});

export function QueueScreen() {
  const { colors } = useTheme();
  const t = useT();

  const queue = usePlayerStore((s) => s.queue);
  const entries = usePlayerStore((s) => s.entries);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const [showHistory, setShowHistory] = useState(false);

  const current = currentIndex >= 0 ? queue[currentIndex] : null;
  const pastCount = currentIndex > 0 ? currentIndex : 0;
  const upNextCount = Math.max(0, queue.length - Math.max(0, currentIndex + 1));

  const accent = colors.accent || '#A78BFA';
  const surface = colors.surface1 || colors.bgSurface || '#1C1C1E';
  const border =
    colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;
  const unknownArtistLabel = t('unknownArtist');
  const historyTitle = t('history') ?? 'Geçmiş';
  const upNextTitle = t('upNext') ?? 'Sıradakiler';

  const listData = useMemo(() => {
    const items = [];
    const safeCurrent = currentIndex >= 0 ? currentIndex : -1;

    if (pastCount > 0 && showHistory) {
      items.push({
        type: 'section',
        key: 'sec-history',
        title: historyTitle,
        count: pastCount,
      });
      for (let i = 0; i < safeCurrent; i++) {
        items.push({
          type: 'track',
          key: `t-${entries[i]?.qid ?? i}`,
          item: queue[i],
          realIndex: i,
          isPast: true,
        });
      }
    }

    if (upNextCount > 0) {
      items.push({
        type: 'section',
        key: 'sec-next',
        title: upNextTitle,
        count: upNextCount,
      });
      const start = Math.max(0, safeCurrent + 1);
      for (let i = start; i < queue.length; i++) {
        items.push({
          type: 'track',
          key: `t-${entries[i]?.qid ?? i}`,
          item: queue[i],
          realIndex: i,
          isPast: false,
        });
      }
    }

    return items;
  }, [
    queue,
    entries,
    currentIndex,
    pastCount,
    upNextCount,
    showHistory,
    historyTitle,
    upNextTitle,
  ]);

  const handleSkip = useCallback((idx) => {
    void skipToIndex(idx);
  }, []);

  const handleMoveNext = useCallback(
    (idx) => {
      const target = Math.max(0, currentIndex + 1);
      if (idx > target) {
        moveInQueue(idx, target);
      }
    },
    [currentIndex]
  );

  const handleMoveUp = useCallback((idx) => {
    moveInQueue(idx, idx - 1);
  }, []);

  const handleMoveDown = useCallback((idx) => {
    moveInQueue(idx, idx + 1);
  }, []);

  const handleRemove = useCallback((idx) => {
    removeFromQueue(idx);
  }, []);

  const keyExtractor = useCallback((entry) => entry.key, []);
  const getItemType = useCallback((entry) => entry.type, []);

  const renderItem = useCallback(
    ({ item: entry }) => {
      if (entry.type === 'section') {
        return (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              {entry.title}
            </Text>
            <Text style={[styles.sectionCount, { color: muted }]}>
              {entry.count}
            </Text>
          </View>
        );
      }

      const { item, realIndex, isPast } = entry;
      const nextSlot = Math.max(0, currentIndex + 1);
      const minMoveIndex = isPast ? 0 : nextSlot;
      const maxMoveIndex = isPast
        ? Math.max(0, currentIndex - 1)
        : queue.length - 1;

      return (
        <QueueTrackRow
          item={item}
          realIndex={realIndex}
          isPast={isPast}
          canMoveNext={!isPast && realIndex > nextSlot}
          canMoveUp={realIndex > minMoveIndex}
          canMoveDown={realIndex < maxMoveIndex}
          colors={colors}
          surface={surface}
          border={border}
          muted={muted}
          accent={accent}
          unknownArtistLabel={unknownArtistLabel}
          onSkip={() => handleSkip(realIndex)}
          onMoveNext={() => handleMoveNext(realIndex)}
          onMoveUp={() => handleMoveUp(realIndex)}
          onMoveDown={() => handleMoveDown(realIndex)}
          onRemove={() => handleRemove(realIndex)}
        />
      );
    },
    [
      colors,
      surface,
      border,
      muted,
      accent,
      currentIndex,
      queue.length,
      unknownArtistLabel,
      handleSkip,
      handleMoveNext,
      handleMoveUp,
      handleMoveDown,
      handleRemove,
    ]
  );

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['bottom']}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>{t('queue')}</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {upNextCount} {upNextTitle} · {queue.length} {t('tracks')}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {pastCount > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showHistory ? 'Hide history' : 'Show history'}
              onPress={() => setShowHistory((v) => !v)}
              style={({ pressed }) => [
                styles.pillBtn,
                {
                  backgroundColor: showHistory
                    ? colors.accentSoft || `${accent}22`
                    : surface,
                  borderColor: showHistory ? accent : border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <History
                size={13}
                color={showHistory ? accent : colors.textSecondary}
              />
              <Text
                style={[
                  styles.pillText,
                  { color: showHistory ? accent : colors.textSecondary },
                ]}
              >
                {pastCount}
              </Text>
            </Pressable>
          )}

          {queue.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('clear') ?? 'Clear queue'}
              onPress={clearQueue}
              style={({ pressed }) => [
                styles.pillBtn,
                {
                  backgroundColor: surface,
                  borderColor: border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Trash2 size={13} color={colors.textSecondary} />
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {t('clear') ?? 'Temizle'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {current && (
        <View
          style={[
            styles.nowCard,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <Artwork uri={current.artworkUri} size={56} radius={12} />
          <View style={styles.nowMeta}>
            <Text style={[styles.nowLabel, { color: accent }]}>
              {t('nowPlaying')}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.nowTitle, { color: colors.text }]}
            >
              {current.title}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.nowArtist, { color: colors.textSecondary }]}
            >
              {current.artist || unknownArtistLabel}
            </Text>
          </View>
          <View
            style={[
              styles.nowBadge,
              { backgroundColor: colors.accentSoft || `${accent}22` },
            ]}
          >
            <Play size={14} color={accent} fill={accent} />
          </View>
        </View>
      )}

      <FlashList
        data={listData}
        estimatedItemSize={68}
        extraData={currentIndex}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ListMusic size={30} color={muted} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {current
                ? t('upNextEmpty') ?? 'Sırada başka şarkı yok'
                : t('queueEmpty')}
            </Text>
          </View>
        }
        renderItem={renderItem}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1, minWidth: 0 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  sub: { fontSize: 13, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillText: { fontSize: 12, fontWeight: '600' },
  nowCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nowMeta: { flex: 1, minWidth: 0 },
  nowLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  nowTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: -0.2,
  },
  nowArtist: { fontSize: 13, marginTop: 2 },
  nowBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sectionCount: { fontSize: 12, fontVariant: ['tabular-nums'] },
  row: {
    minHeight: 68,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  meta: { flex: 1, minWidth: 0 },
  trackTitle: { fontSize: 15, fontWeight: '500', letterSpacing: -0.15 },
  trackArtist: { fontSize: 12, marginTop: 2 },
  duration: { fontSize: 12, fontVariant: ['tabular-nums'] },
  reorder: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  smallBtn: { width: 26, height: 28, alignItems: 'center', justifyContent: 'center' },
  disabledBtn: { opacity: 0.22 },
  removeBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 14, marginTop: 10 },
});
