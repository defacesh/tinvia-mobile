import React, { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MoreHorizontal } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Artwork } from './Artwork';
import { formatDuration } from '../utils/format';
import { useT } from '../i18n/strings';

export const TrackRow = memo(function TrackRow({
  track,
  index,
  active,
  onPress,
  onLongPress,
  onMenuPress,
  showMenu = !!onLongPress,
}) {
  const { colors } = useTheme();
  const t = useT();

  const artist = track.artist || t('unknownArtist');
  const accent = colors.accent || '#A78BFA';
  const surface = colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  const handleMenuPress = onMenuPress || onLongPress;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      accessibilityLabel={`${track.title}, ${artist}${track.album ? `, ${track.album}` : ''}`}
      accessibilityHint="Double tap to play"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: active
            ? colors.accentSoft || `${accent}18`
            : pressed
              ? surface
              : 'transparent',
          borderBottomColor: border,
        },
      ]}
    >
      {typeof index === 'number' ? (
        <Text
          style={[
            styles.index,
            { color: active ? accent : muted },
          ]}
        >
          {index + 1}
        </Text>
      ) : null}

      <Artwork uri={track.artworkUri} size={48} radius={10} />

      <View style={styles.meta}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            { color: active ? accent : colors.text },
          ]}
        >
          {track.title}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.sub, { color: colors.textSecondary }]}
        >
          {artist}
          {track.album ? ` · ${track.album}` : ''}
        </Text>
      </View>

      <Text style={[styles.duration, { color: muted }]}>
        {formatDuration(track.durationMs)}
      </Text>

      {showMenu && handleMenuPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="More options"
          onPress={(e) => {
            e.stopPropagation();
            handleMenuPress();
          }}
          hitSlop={10}
          style={({ pressed }) => [
            styles.menuBtn,
            { opacity: pressed ? 0.5 : 1 },
          ]}
        >
          <MoreHorizontal size={18} color={muted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  index: {
    width: 24,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.15,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  duration: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  menuBtn: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
