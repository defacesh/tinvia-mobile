import React, { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Artwork } from './Artwork';
import { formatDuration } from '../utils/format';
import { useT } from '../i18n/strings';

export const TrackRow = memo(function TrackRow({ track, index, active, onPress, onLongPress }) {
  const { colors } = useTheme();
  const t = useT();
  const artist = track.artist || t('unknownArtist');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${track.title}, ${artist}${track.album ? `, ${track.album}` : ''}`}
      accessibilityHint="Double tap to play"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: active ? colors.accentSoft : pressed ? colors.surface1 : 'transparent' },
      ]}
    >
      {typeof index === 'number' ? (
        <Text style={[styles.index, { color: active ? colors.accent : colors.textTertiary }]}>{index + 1}</Text>
      ) : null}
      <Artwork uri={track.artworkUri} size={48} radius={10} />
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.title, { color: active ? colors.accent : colors.text }]}>{track.title}</Text>
        <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>
          {artist}{track.album ? ` · ${track.album}` : ''}
        </Text>
      </View>
      <Text style={[styles.duration, { color: colors.textTertiary }]}>{formatDuration(track.durationMs)}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  index: { width: 22, fontSize: 12, textAlign: 'center' },
  meta: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, fontWeight: '500' },
  sub: { fontSize: 12, marginTop: 3 },
  duration: { fontSize: 12, fontVariant: ['tabular-nums'] },
});
