import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { X, Trash2, ChevronUp, ChevronDown, Play, ListMusic } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
import { formatDuration } from '../utils/format';
import { skipToIndex, removeFromQueue, moveInQueue, clearQueue } from '../player/controller';

export function QueueScreen() {
  const { colors } = useTheme();
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const current = currentIndex >= 0 ? queue[currentIndex] : null;
  const upNextCount = Math.max(0, queue.length - Math.max(0, currentIndex + 1));

  const accent = colors.accent || '#A78BFA';
  const surface = colors.surface1 || colors.bgSurface || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['bottom']}>
      {/* Üst Başlık */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('queue')}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {queue.length} {t('tracks')} · {upNextCount} {t('upNext') ?? 'up next'}
          </Text>
        </View>

        {queue.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('clear') ?? 'Clear queue'}
            onPress={clearQueue}
            style={({ pressed }) => [
              styles.clearBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Trash2 size={14} color={colors.textSecondary} />
            <Text style={[styles.clearText, { color: colors.textSecondary }]}>
              {t('clear') ?? 'Clear'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Şu An Çalan Kartı */}
      {current && (
        <View
          style={[
            styles.nowCard,
            {
              backgroundColor: surface,
              borderColor: border,
            },
          ]}
        >
          <Artwork uri={current.artworkUri} size={56} radius={12} />
          <View style={styles.nowMeta}>
            <Text style={[styles.nowLabel, { color: accent }]}>
              {t('nowPlaying')}
            </Text>
            <Text numberOfLines={1} style={[styles.nowTitle, { color: colors.text }]}>
              {current.title}
            </Text>
            <Text numberOfLines={1} style={[styles.nowArtist, { color: colors.textSecondary }]}>
              {current.artist || t('unknownArtist')}
            </Text>
          </View>
          <View style={[styles.nowBadge, { backgroundColor: colors.accentSoft || `${accent}22` }]}>
            <Play size={14} color={accent} fill={accent} />
          </View>
        </View>
      )}

      {/* Sıra Listesi */}
      <FlashList
        data={queue}
        estimatedItemSize={68}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ListMusic size={30} color={muted} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('queueEmpty')}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const active = index === currentIndex;
          const isPast = index < currentIndex;
          const isFirst = index === 0;
          const isLast = index === queue.length - 1;

          return (
            <Pressable
              onPress={() => {
                void skipToIndex(index);
              }}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: active
                    ? colors.accentSoft || `${accent}18`
                    : pressed
                      ? surface
                      : 'transparent',
                  borderBottomColor: border,
                  opacity: isPast ? 0.55 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.index,
                  { color: active ? accent : muted },
                ]}
              >
                {index + 1}
              </Text>

              <Artwork uri={item.artworkUri} size={46} radius={10} />

              <View style={styles.meta}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.trackTitle,
                    { color: active ? accent : colors.text },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.trackArtist,
                    { color: colors.textSecondary },
                  ]}
                >
                  {item.artist || t('unknownArtist')}
                </Text>
              </View>

              <Text style={[styles.duration, { color: muted }]}>
                {formatDuration(item.durationMs)}
              </Text>

              <View style={styles.reorder}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Move up"
                  disabled={isFirst}
                  onPress={() => {
                    if (!isFirst) moveInQueue(index, index - 1);
                  }}
                  hitSlop={8}
                  style={[styles.smallBtn, isFirst && styles.disabledBtn]}
                >
                  <ChevronUp size={15} color={muted} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Move down"
                  disabled={isLast}
                  onPress={() => {
                    if (!isLast) moveInQueue(index, index + 1);
                  }}
                  hitSlop={8}
                  style={[styles.smallBtn, isLast && styles.disabledBtn]}
                >
                  <ChevronDown size={15} color={muted} />
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove"
                onPress={() => removeFromQueue(index)}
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
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 13,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
  },
  nowCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nowMeta: {
    flex: 1,
    minWidth: 0,
  },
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
  nowArtist: {
    fontSize: 13,
    marginTop: 2,
  },
  nowBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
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
  index: {
    width: 20,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.15,
  },
  trackArtist: {
    fontSize: 12,
    marginTop: 2,
  },
  duration: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  reorder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtn: {
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.22,
  },
  removeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 10,
  },
});
