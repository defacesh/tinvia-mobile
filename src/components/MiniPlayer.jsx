import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  PanResponder,
} from 'react-native';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { togglePlay, next, prev } from '../player/controller';
import { Artwork } from './Artwork';
import { useT } from '../i18n/strings';

function ProgressStrip({
  progress,
  height = 2,
  radius = 0,
  trackColor,
  fillColor,
  style,
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const fillX = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));

  useEffect(() => {
    if (trackWidth <= 0) return;
    const targetX = -(trackWidth * (1 - clamped));
    Animated.timing(fillX, {
      toValue: targetX,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [clamped, trackWidth, fillX]);

  return (
    <View
      onLayout={(event) => {
        const nextWidth = event.nativeEvent?.layout?.width ?? 0;
        if (nextWidth > 0 && nextWidth !== trackWidth) {
          setTrackWidth(nextWidth);
          fillX.setValue(-(nextWidth * (1 - clamped)));
        }
      }}
      style={[
        styles.progressTrack,
        { height, borderRadius: radius, backgroundColor: trackColor },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.progressFill,
          {
            height,
            borderRadius: radius,
            backgroundColor: fillColor,
            transform: [{ translateX: fillX }],
          },
        ]}
      />
    </View>
  );
}

export function MiniPlayer({
  variant = 'bar',
  onOpen,
  bottomOffset = 0,
  onPress,
  bottom,
}) {
  const { colors } = useTheme();
  const t = useT();

  const track = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex] : null
  );
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);

  const trackId = track?.id ?? null;
  const appear = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const playScale = useRef(new Animated.Value(1)).current;
  const swipe = useRef({ handled: false, dragX: new Animated.Value(0) }).current;

  useEffect(() => {
    Animated.spring(appear, {
      toValue: trackId ? 1 : 0,
      useNativeDriver: true,
      friction: 9,
      tension: 84,
    }).start();
  }, [trackId, appear]);

  useEffect(() => {
    if (!isPlaying) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, pulse]);

  // Tiny equalizer for the compact variant.
  const eqBars = useRef([
    new Animated.Value(0.45),
    new Animated.Value(0.75),
    new Animated.Value(0.55),
  ]).current;

  useEffect(() => {
    const base = [0.45, 0.75, 0.55];
    if (!isPlaying) {
      eqBars.forEach((v, i) => {
        v.stopAnimation();
        v.setValue(base[i]);
      });
      return;
    }
    const loops = eqBars.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 320 + i * 90, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 280 + i * 70, useNativeDriver: true }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isPlaying, eqBars]);

  const resetSwipe = useMemo(
    () => () => {
      swipe.handled = false;
      Animated.spring(swipe.dragX, {
        toValue: 0,
        useNativeDriver: true,
        friction: 10,
        tension: 130,
      }).start();
    },
    [swipe]
  );

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.35,
        onPanResponderGrant: () => {
          swipe.handled = false;
        },
        onPanResponderMove: (_, g) => {
          const clamped = Math.max(-28, Math.min(28, g.dx * 0.35));
          swipe.dragX.setValue(clamped);
          if (swipe.handled) return;
          if (g.dx <= -56) {
            swipe.handled = true;
            void next();
          } else if (g.dx >= 56) {
            swipe.handled = true;
            void prev();
          }
        },
        onPanResponderRelease: resetSwipe,
        onPanResponderTerminate: resetSwipe,
      }),
    [swipe, resetSwipe]
  );

  if (!track) return null;

  const open = onOpen ?? onPress ?? (() => {});
  const offset = bottomOffset ?? bottom ?? 0;
  const progress =
    durationMs > 0 ? Math.max(0, Math.min(1, positionMs / durationMs)) : 0;
  const title = track.title || t('notPlaying');
  const artist = track.artist || t('unknownArtist');
  const border =
    colors.borderSubtle || colors.border || 'rgba(255,255,255,0.1)';
  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const trackBg = colors.surface2 || 'rgba(255,255,255,0.12)';

  const animatedStyle = {
    opacity: appear,
    transform: [
      {
        translateY: appear.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
      { translateX: swipe.dragX },
    ],
  };

  const renderLiveDot = () =>
    isPlaying ? (
      <Animated.View
        style={[
          styles.liveDot,
          {
            backgroundColor: accent,
            opacity: pulse.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.25],
            }),
            transform: [
              {
                scale: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0.68],
                }),
              },
            ],
          },
        ]}
      />
    ) : null;

  const renderEqualizer = () => (
    <View style={styles.eqRow}>
      {eqBars.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.eqBar,
            { backgroundColor: accent, transform: [{ scaleY: v }] },
          ]}
        />
      ))}
    </View>
  );

  const renderPlayButton = (size, diameter) => (
    <Animated.View style={{ transform: [{ scale: playScale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? t('pause') : t('play')}
        onPressIn={() =>
          Animated.spring(playScale, {
            toValue: 0.9,
            useNativeDriver: true,
            speed: 45,
            bounciness: 5,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(playScale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 45,
            bounciness: 5,
          }).start()
        }
        onPress={(e) => {
          e.stopPropagation?.();
          void togglePlay();
        }}
        hitSlop={8}
        style={[
          styles.playButton,
          {
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: accent,
          },
        ]}
      >
        {isPlaying ? (
          <Pause size={size} color={accentContrast} fill={accentContrast} />
        ) : (
          <Play
            size={size}
            color={accentContrast}
            fill={accentContrast}
            style={{ marginLeft: 1.5 }}
          />
        )}
      </Pressable>
    </Animated.View>
  );

  const renderStepButton = (direction) => {
    const isPrev = direction === 'prev';
    const Icon = isPrev ? SkipBack : SkipForward;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(isPrev ? 'previous' : 'next')}
        onPress={(e) => {
          e.stopPropagation?.();
          void (isPrev ? prev() : next());
        }}
        hitSlop={10}
        style={({ pressed }) => [
          styles.iconButton,
          { opacity: pressed ? 0.55 : 1 },
        ]}
      >
        <Icon size={19} color={colors.text} />
      </Pressable>
    );
  };

  if (variant === 'compact') {
    return (
      <Animated.View
        {...pan.panHandlers}
        style={[styles.compactWrap, { bottom: offset }, animatedStyle]}
      >
        <View
          style={[
            styles.compactCard,
            { backgroundColor: colors.bgSurface, borderColor: border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${artist}`}
            onPress={open}
            style={styles.compactInner}
          >
            <Artwork uri={track.artworkUri} size={32} radius={16} />
            {renderEqualizer()}
            <Text
              numberOfLines={1}
              style={[styles.title, { color: colors.text, fontSize: 13, flex: 1 }]}
            >
              {title}
            </Text>
            {renderPlayButton(14, 30)}
          </Pressable>
          <ProgressStrip
            progress={progress}
            height={2}
            radius={999}
            trackColor={trackBg}
            fillColor={accent}
            style={styles.compactProgress}
          />
        </View>
      </Animated.View>
    );
  }

  if (variant === 'floating') {
    return (
      <Animated.View
        {...pan.panHandlers}
        style={[styles.floatingWrap, { bottom: offset + 10 }, animatedStyle]}
      >
        <View
          style={[
            styles.floatingCard,
            { backgroundColor: colors.bgSurface, borderColor: border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${artist}`}
            onPress={open}
            style={styles.floatingInner}
          >
            <Artwork uri={track.artworkUri} size={44} radius={12} />
            <View style={styles.meta}>
              <View style={styles.titleRow}>
                {renderLiveDot()}
                <Text
                  numberOfLines={1}
                  style={[styles.title, { color: colors.text }]}
                >
                  {title}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.artist, { color: colors.textSecondary }]}
              >
                {artist}
              </Text>
            </View>
            {renderStepButton('prev')}
            {renderPlayButton(17, 38)}
            {renderStepButton('next')}
          </Pressable>
          <ProgressStrip
            progress={progress}
            height={2.5}
            radius={999}
            trackColor={trackBg}
            fillColor={accent}
            style={styles.floatingProgress}
          />
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[
        styles.barContainer,
        { backgroundColor: colors.bgSurface, borderTopColor: border },
        animatedStyle,
      ]}
    >
      <ProgressStrip
        progress={progress}
        height={2}
        radius={0}
        trackColor={trackBg}
        fillColor={accent}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${artist}`}
        onPress={open}
        style={styles.barInner}
      >
        <Artwork uri={track.artworkUri} size={42} radius={10} />
        <View style={styles.meta}>
          <View style={styles.titleRow}>
            {renderLiveDot()}
            <Text
              numberOfLines={1}
              style={[styles.title, { color: colors.text }]}
            >
              {title}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[styles.artist, { color: colors.textSecondary }]}
          >
            {artist}
          </Text>
        </View>
        {renderStepButton('prev')}
        {renderPlayButton(17, 36)}
        {renderStepButton('next')}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 14, fontWeight: '700', letterSpacing: -0.25 },
  artist: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  iconButton: {
    width: 38,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: { alignItems: 'center', justifyContent: 'center' },
  progressTrack: { width: '100%', overflow: 'hidden' },
  progressFill: { width: '100%' },
  meta: { flex: 1, minWidth: 0, justifyContent: 'center' },

  barContainer: { borderTopWidth: StyleSheet.hairlineWidth },
  barInner: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },

  floatingWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  floatingCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  floatingInner: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 6,
    gap: 8,
  },
  floatingProgress: { marginHorizontal: 12, marginBottom: 8 },

  compactWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  compactCard: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  compactInner: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 7,
    paddingTop: 7,
    paddingBottom: 5,
    gap: 8,
  },
  compactProgress: { marginHorizontal: 10, marginBottom: 6 },
  eqRow: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 12, width: 12 },
  eqBar: { width: 2.5, height: 12, borderRadius: 2 },
});
