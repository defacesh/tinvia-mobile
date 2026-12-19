import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, PanResponder } from 'react-native';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { togglePlay, next, prev } from '../player/controller';
import { Artwork } from './Artwork';
import { useT } from '../i18n/strings';

export function MiniPlayer({ variant = 'bar', onOpen, bottomOffset = 0, onPress, bottom }) {
  const { colors } = useTheme();
  const t = useT();
  const track = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);

  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(appear, { toValue: track ? 1 : 0, useNativeDriver: true, friction: 9, tension: 80 }).start();
  }, [!!track, appear]);

  const swipe = useRef({ handled: false }).current;
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
    onPanResponderGrant: () => { swipe.handled = false; },
    onPanResponderMove: (_, g) => {
      if (swipe.handled) return;
      if (g.dx <= -50) { swipe.handled = true; void next(); }
      else if (g.dx >= 50) { swipe.handled = true; void prev(); }
    },
    onPanResponderRelease: () => { swipe.handled = false; },
    onPanResponderTerminate: () => { swipe.handled = false; },
  }), []);

  if (!track) return null;

  const open = onOpen ?? onPress ?? (() => {});
  const offset = bottomOffset ?? bottom ?? 0;
  const progress = durationMs > 0 ? Math.max(0, Math.min(1, positionMs / durationMs)) : 0;
  const title = track.title || t('notPlaying');
  const artist = track.artist || t('unknownArtist');

  const animatedStyle = {
    opacity: appear,
    transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
  };

  const progressBar = (height = 3, borderRadius = 0) => (
    <View style={[styles.progressTrack, { height, borderRadius, backgroundColor: colors.surface2 }]}>
      <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]} />
    </View>
  );

  const playButton = (size = 20) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? t('pause') : t('play')}
      onPress={(e) => { e.stopPropagation?.(); void togglePlay(); }}
      hitSlop={8}
      style={[styles.playButton, { backgroundColor: colors.accent }]}
    >
      {isPlaying
        ? <Pause size={size} color={colors.accentContrast} />
        : <Play size={size} color={colors.accentContrast} style={{ marginLeft: 2 }} />}
    </Pressable>
  );

  const prevButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t('previous')} onPress={(e) => { e.stopPropagation?.(); void prev(); }} hitSlop={8} style={styles.iconButton}>
      <SkipBack size={19} color={colors.text} />
    </Pressable>
  );

  const nextButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t('next')} onPress={(e) => { e.stopPropagation?.(); void next(); }} hitSlop={8} style={styles.iconButton}>
      <SkipForward size={19} color={colors.text} />
    </Pressable>
  );

  if (variant === 'compact') {
    return (
      <Animated.View
        style={[
          styles.compactContainer,
          { bottom: offset + 10, backgroundColor: colors.bgSurface, borderColor: colors.border, shadowColor: '#000' },
          animatedStyle,
        ]}
      >
        <Pressable {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={`${title}, ${artist}`} onPress={open} style={styles.compactInner}>
          <Artwork uri={track.artworkUri} size={48} radius={12} />
          <View style={styles.compactContent}>
            <View style={styles.compactText}>
              <Text numberOfLines={1} style={[styles.compactTitle, { color: colors.text }]}>{title}</Text>
              <Text numberOfLines={1} style={[styles.compactArtist, { color: colors.textSecondary }]}>{artist}</Text>
            </View>
            {progressBar(3, 10)}
          </View>
          {playButton(20)}
        </Pressable>
      </Animated.View>
    );
  }

  if (variant === 'floating') {
    return (
      <Animated.View
        style={[
          styles.floatingContainer,
          { bottom: offset + 10, backgroundColor: colors.bgSurface, borderColor: colors.border, shadowColor: '#000' },
          animatedStyle,
        ]}
      >
        <Pressable {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={`${title}, ${artist}`} onPress={open} style={styles.floatingInner}>
          <Artwork uri={track.artworkUri} size={46} radius={12} />
          <View style={styles.floatingInfo}>
            <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text numberOfLines={1} style={[styles.artist, { color: colors.textSecondary }]}>{artist}</Text>
          </View>
          {prevButton}
          {playButton(19)}
          {nextButton}
        </Pressable>
        {progressBar(3)}
      </Animated.View>
    );
  }

  // Default bar: attached below the tab bar.
  return (
    <Animated.View
      style={[
        styles.barContainer,
        { backgroundColor: colors.bgSurface, borderTopColor: colors.border },
        animatedStyle,
      ]}
    >
      <Pressable {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={`${title}, ${artist}`} onPress={open} style={styles.barInner}>
        <Artwork uri={track.artworkUri} size={44} radius={10} />
        <View style={styles.barInfo}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text numberOfLines={1} style={[styles.artist, { color: colors.textSecondary }]}>{artist}</Text>
        </View>
        {prevButton}
        {playButton(19)}
        {nextButton}
      </Pressable>
      {progressBar(2)}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 14, fontWeight: '700', letterSpacing: -0.3 },
  artist: { fontSize: 12, fontWeight: '500', marginTop: 4 },
  iconButton: { width: 36, height: 38, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { width: '100%', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 10 },

  barContainer: { borderTopWidth: StyleSheet.hairlineWidth },
  barInner: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 10 },
  barInfo: { flex: 1, minWidth: 0, justifyContent: 'center' },

  floatingContainer: {
    position: 'absolute', left: 12, right: 12, borderWidth: 1, borderRadius: 20, overflow: 'hidden',
    elevation: 8, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
  },
  floatingInner: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, gap: 8 },
  floatingInfo: { flex: 1, minWidth: 0, justifyContent: 'center' },

  compactContainer: {
    position: 'absolute', left: 16, right: 16, borderWidth: 1, borderRadius: 22, overflow: 'hidden',
    elevation: 8, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 6 },
  },
  compactInner: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 9, gap: 10 },
  compactContent: { flex: 1, minWidth: 0, justifyContent: 'center', gap: 8 },
  compactText: { justifyContent: 'center' },
  compactTitle: { fontSize: 13, fontWeight: '700', letterSpacing: -0.3 },
  compactArtist: { fontSize: 11, fontWeight: '500', marginTop: 3 },
});
