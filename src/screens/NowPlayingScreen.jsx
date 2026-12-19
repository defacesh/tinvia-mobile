import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  PanResponder,
  Animated,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  Shuffle,
  ListMusic,
  Heart,
  Mic2,
  Maximize2,
  Minimize2,
  AlertTriangle,
} from 'lucide-react-native';

import { useTheme } from '../theme/ThemeProvider';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { Artwork } from '../components/Artwork';
import { LyricsPanel } from '../components/LyricsPanel';
import {
  togglePlay,
  next,
  prev,
  seekTo,
  cycleRepeat,
  setRate,
  toggleShuffle,
} from '../player/controller';
import { formatDuration } from '../utils/format';
import { useT } from '../i18n/strings';
import { useSettingsStore } from '../store/settingsStore';

const RATE_OPTIONS = [0.75, 1, 1.25, 1.5, 2];
const APPLE_LIKE_RED = '#FF3B30';

export function NowPlayingScreen({ navigation }) {
  const { colors } = useTheme();
  const t = useT();
  const { width, height } = useWindowDimensions();

  const lang = useSettingsStore((s) => s.language);
  const playbackRate = useSettingsStore((s) => s.playbackRate);

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const track = currentIndex >= 0 ? queue[currentIndex] : null;

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const durationMs = usePlayerStore((s) => s.durationMs);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const playbackError = usePlayerStore((s) => s.playbackError);

  const liked = useLibraryStore((s) =>
    track ? !!s.likedIds[track.id] : false
  );

  const [scrubMs, setScrubMs] = useState(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [lyricsFull, setLyricsFull] = useState(false);

  const barWidth = useRef(0);
  const scrubTargetRef = useRef(null);
  const toggleLockRef = useRef(false);
  const stageAnim = useRef(new Animated.Value(1)).current;
  const likeScale = useRef(new Animated.Value(1)).current;
  const artSwipe = useRef({ handled: false, dragX: new Animated.Value(0) }).current;

  const isFullLyrics = showLyrics && lyricsFull && !!track;

  useEffect(() => {
    stageAnim.setValue(1);
  }, [track?.id, stageAnim]);

  useEffect(() => {
    Animated.timing(stageAnim, {
      toValue: 1,
      duration: 95,
      useNativeDriver: true,
    }).start();
  }, [showLyrics, lyricsFull, stageAnim]);

  const safeDuration =
    Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0;
  const shownPosition = scrubMs ?? positionMs;
  const isScrubbing = scrubMs !== null;
  const progress =
    safeDuration > 0
      ? Math.max(0, Math.min(1, shownPosition / safeDuration))
      : 0;
  const remaining = Math.max(0, safeDuration - shownPosition);

  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const artworkSize = Math.min(width - 44, 360);
  const lyricsBoxHeight = Math.min(Math.max(artworkSize + 20, 320), height * 0.45);

  const accent = colors.accent || '#FFFFFF';
  const accentContrast = colors.accentContrast || '#000000';
  const surface = colors.surface1 || 'rgba(255,255,255,0.08)';
  const surface2 = colors.surface2 || 'rgba(255,255,255,0.16)';
  const muted = colors.textTertiary || colors.textSecondary;
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';

  const cycleRate = () => {
    const index = RATE_OPTIONS.indexOf(playbackRate);
    void setRate(RATE_OPTIONS[(index + 1) % RATE_OPTIONS.length]);
  };

  const handleTogglePlay = () => {
    if (!track || toggleLockRef.current) return;
    toggleLockRef.current = true;
    void Promise.resolve(togglePlay()).finally(() => {
      setTimeout(() => {
        toggleLockRef.current = false;
      }, 80);
    });
  };

  const onToggleLike = () => {
    if (!track?.id) return;
    useLibraryStore.getState().toggleLike(track.id);
    likeScale.setValue(1.12);
    Animated.spring(likeScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 0,
    }).start();
  };

  const snapBackArt = () => {
    Animated.timing(artSwipe.dragX, {
      toValue: 0,
      duration: 90,
      useNativeDriver: true,
    }).start();
  };

  const artPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 18 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => {
          artSwipe.handled = false;
        },
        onPanResponderMove: (_, gesture) => {
          const clamped = Math.max(-36, Math.min(36, gesture.dx * 0.35));
          artSwipe.dragX.setValue(clamped);
          if (artSwipe.handled) return;
          if (gesture.dx <= -60) {
            artSwipe.handled = true;
            void next();
          } else if (gesture.dx >= 60) {
            artSwipe.handled = true;
            void prev();
          }
        },
        onPanResponderRelease: () => {
          artSwipe.handled = false;
          snapBackArt();
        },
        onPanResponderTerminate: () => {
          artSwipe.handled = false;
          snapBackArt();
        },
      }),
    [artSwipe]
  );

  const dismissPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 18 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 90) {
            navigation.goBack();
          }
        },
      }),
    [navigation]
  );

  const seekFromTouch = (event) => {
    const w = barWidth.current;
    if (safeDuration <= 0 || w <= 1) return null;
    const x = event?.nativeEvent?.locationX;
    if (typeof x !== 'number' || Number.isNaN(x)) return null;
    const ratio = Math.max(0, Math.min(1, x / w));
    return Math.round(ratio * safeDuration);
  };

  const handleSeekGrant = (event) => {
    const target = seekFromTouch(event);
    if (target === null) return;
    scrubTargetRef.current = target;
    setScrubMs(target);
  };

  const handleSeekMove = (event) => {
    const target = seekFromTouch(event);
    if (target === null) return;
    scrubTargetRef.current = target;
    setScrubMs(target);
  };

  const handleSeekRelease = (event) => {
    const target = seekFromTouch(event) ?? scrubTargetRef.current;
    scrubTargetRef.current = null;
    setScrubMs(null);
    if (target !== null && safeDuration > 0) {
      void seekTo(target);
    }
  };

  const handleSeekTerminate = () => {
    scrubTargetRef.current = null;
    setScrubMs(null);
  };

  const toggleLyrics = () => {
    setShowLyrics((visible) => {
      const nextVisible = !visible;
      if (!nextVisible) setLyricsFull(false);
      return nextVisible;
    });
  };

  const renderProgressBar = (extraStyle) => (
    <View style={extraStyle}>
      <View
        style={styles.progressTouch}
        accessibilityRole="adjustable"
        accessibilityLabel="Seek"
        accessibilityValue={{
          min: 0,
          max: Math.round(safeDuration / 1000),
          now: Math.round(shownPosition / 1000),
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          if (safeDuration <= 0) return;
          const delta =
            event.nativeEvent.actionName === 'increment' ? 10000 : -10000;
          void seekTo(Math.max(0, Math.min(safeDuration, shownPosition + delta)));
        }}
        onLayout={(event) => {
          const layoutWidth = event.nativeEvent?.layout?.width;
          if (typeof layoutWidth === 'number' && layoutWidth > 0) {
            barWidth.current = layoutWidth;
          }
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onStartShouldSetResponderCapture={() => true}
        onMoveShouldSetResponderCapture={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handleSeekGrant}
        onResponderMove={handleSeekMove}
        onResponderRelease={handleSeekRelease}
        onResponderTerminate={handleSeekTerminate}
      >
        <View
          pointerEvents="none"
          style={[
            styles.progressTrack,
            isScrubbing && styles.progressTrackActive,
            { backgroundColor: surface2 },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress * 100}%`,
                backgroundColor: isScrubbing ? accent : colors.text,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.timeRow}>
        <Text
          style={[
            styles.timeText,
            isScrubbing && styles.timeTextScrubbing,
            { color: isScrubbing ? colors.text : muted },
          ]}
        >
          {formatDuration(shownPosition)}
        </Text>
        <Text
          style={[
            styles.timeText,
            { color: muted, opacity: isScrubbing ? 0.5 : 1 },
          ]}
        >
          -{formatDuration(remaining)}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />

      <View style={styles.header} {...dismissPan.panHandlers}>
        <View style={styles.headerSlot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close player"
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={({ pressed }) => [
              styles.headerButton,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <ChevronDown size={21} color={colors.text} />
          </Pressable>
        </View>

        {isFullLyrics && track ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Minimize lyrics"
            onPress={() => setLyricsFull(false)}
            style={styles.fullHeaderMeta}
          >
            <Artwork uri={track.artworkUri} size={38} radius={10} />
            <View style={styles.trackMeta}>
              <Text
                numberOfLines={1}
                style={[styles.fullLyricsTitle, { color: colors.text }]}
              >
                {track.title}
              </Text>
              <Text numberOfLines={1} style={[styles.artist, { color: muted }]}>
                {track.artist || t('unknownArtist')}
              </Text>
            </View>
          </Pressable>
        ) : (
          <View style={styles.headerCenter}>
            <Text style={[styles.eyebrow, { color: muted }]}>
              {lang === 'tr' ? 'ŞİMDİ ÇALIYOR' : 'NOW PLAYING'}
            </Text>
            <Text style={[styles.queueCount, { color: colors.text }]}>
              {queue.length > 0 ? `${currentIndex + 1} / ${queue.length}` : 'TINVIA'}
            </Text>
          </View>
        )}

        <View style={[styles.headerSlot, styles.headerSlotRight]}>
          {isFullLyrics ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Minimize lyrics"
              onPress={() => setLyricsFull(false)}
              hitSlop={10}
              style={({ pressed }) => [
                styles.headerButton,
                {
                  backgroundColor: surface,
                  borderColor: border,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Minimize2 size={17} color={colors.text} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isFullLyrics ? (
        <Animated.View
          style={[
            styles.fullLyricsWrap,
            {
              opacity: stageAnim,
              transform: [
                {
                  translateY: stageAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.fullLyricsFlow}>
            <LyricsPanel
              trackId={track.id}
              title={track.title}
              artist={track.artist}
              lang={lang}
              fullScreen
              bare
              textStyle={styles.fullLyricsFont}
              onClose={() => {
                setLyricsFull(false);
                setShowLyrics(false);
              }}
            />
          </View>

          {renderProgressBar(styles.fullLyricsProgress)}

          <View style={styles.fullLyricsControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous"
              hitSlop={10}
              onPress={() => void prev()}
              style={({ pressed }) => [
                styles.fullControlSlot,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <SkipBack size={26} color={colors.text} />
            </Pressable>

            <View style={styles.fullControlSlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
                hitSlop={10}
                onPress={handleTogglePlay}
                style={({ pressed }) => [
                  styles.smallPlayButton,
                  {
                    backgroundColor: accent,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                {isPlaying ? (
                  <Pause size={24} color={accentContrast} fill={accentContrast} />
                ) : (
                  <Play size={24} color={accentContrast} fill={accentContrast} />
                )}
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next"
              hitSlop={10}
              onPress={() => void next()}
              style={({ pressed }) => [
                styles.fullControlSlot,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <SkipForward size={26} color={colors.text} />
            </Pressable>
          </View>
        </Animated.View>
      ) : (
        <Animated.ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isScrubbing}
        >
          <Animated.View
            {...(!showLyrics ? artPan.panHandlers : {})}
            style={[
              styles.artArea,
              {
                opacity: stageAnim,
                transform: [{ translateX: artSwipe.dragX }],
              },
            ]}
          >
            {showLyrics && track ? (
              <View
                style={[
                  styles.lyricsInline,
                  { width: artworkSize, height: lyricsBoxHeight },
                ]}
              >
                <View style={styles.lyricsHeader}>
                  <Text style={[styles.lyricsLabel, { color: muted }]}>
                    {lang === 'tr' ? 'ŞARKI SÖZLERİ' : 'LYRICS'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Full screen lyrics"
                    onPress={() => setLyricsFull(true)}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.expandBtn,
                      {
                        backgroundColor: surface,
                        borderColor: border,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Maximize2 size={14} color={colors.text} />
                  </Pressable>
                </View>

                <View style={styles.lyricsBody}>
                  <LyricsPanel
                    trackId={track.id}
                    title={track.title}
                    artist={track.artist}
                    lang={lang}
                    bare
                    textStyle={styles.inlineLyricsFont}
                    onClose={() => setShowLyrics(false)}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.artworkShadow}>
                <Artwork uri={track?.artworkUri} size={artworkSize} radius={22} />
              </View>
            )}
          </Animated.View>

          <View style={styles.trackRow}>
            <View style={styles.trackMeta}>
              <Text
                numberOfLines={2}
                style={[styles.trackTitle, { color: colors.text }]}
              >
                {track?.title ?? t('notPlaying')}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.trackArtist, { color: muted }]}
              >
                {track?.artist ?? t('unknownArtist')}
              </Text>
              {!!track?.album && (
                <Text numberOfLines={1} style={[styles.album, { color: muted }]}>
                  {track.album}
                </Text>
              )}
            </View>

            <Animated.View style={{ transform: [{ scale: likeScale }] }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={liked ? 'Unlike' : 'Like'}
                onPress={onToggleLike}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.likeButton,
                  {
                    backgroundColor: liked ? 'rgba(255,59,48,0.16)' : surface,
                    borderColor: liked ? APPLE_LIKE_RED : border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Heart
                  size={20}
                  color={liked ? APPLE_LIKE_RED : muted}
                  fill={liked ? APPLE_LIKE_RED : 'transparent'}
                />
              </Pressable>
            </Animated.View>
          </View>

          {playbackError ? (
            <View
              style={[
                styles.errorCard,
                { backgroundColor: surface, borderColor: colors.danger },
              ]}
            >
              <AlertTriangle size={17} color={colors.danger} />
              <Text
                numberOfLines={2}
                style={[styles.errorText, { color: colors.text }]}
              >
                {playbackError}
              </Text>
              <Pressable
                onPress={handleTogglePlay}
                style={[styles.errorAction, { backgroundColor: accent }]}
              >
                <Text
                  style={{
                    color: accentContrast,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {t('retry')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void next()}
                style={[styles.errorAction, { backgroundColor: surface2 }]}
              >
                <Text
                  style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}
                >
                  {t('next')}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {renderProgressBar(styles.progressBlock)}

          <View style={styles.mainControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Shuffle"
              onPress={toggleShuffle}
              hitSlop={10}
              style={({ pressed }) => [
                styles.sideControl,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Shuffle size={20} color={shuffle ? colors.text : muted} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous"
              onPress={() => void prev()}
              hitSlop={10}
              style={({ pressed }) => [
                styles.skipControl,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <SkipBack size={31} color={colors.text} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
              disabled={!track}
              onPress={handleTogglePlay}
              style={({ pressed }) => [
                styles.playButton,
                {
                  backgroundColor: accent,
                  opacity: !track ? 0.45 : pressed ? 0.86 : 1,
                },
              ]}
            >
              {isPlaying ? (
                <Pause size={30} color={accentContrast} fill={accentContrast} />
              ) : (
                <Play size={30} color={accentContrast} fill={accentContrast} />
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next"
              onPress={() => void next()}
              hitSlop={10}
              style={({ pressed }) => [
                styles.skipControl,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <SkipForward size={31} color={colors.text} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Repeat"
              onPress={() => void cycleRepeat()}
              hitSlop={10}
              style={({ pressed }) => [
                styles.sideControl,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <RepeatIcon size={20} color={repeat !== 'off' ? colors.text : muted} />
            </Pressable>
          </View>

          <View style={styles.bottomBar}>
            <Pressable
              onPress={cycleRate}
              style={({ pressed }) => [
                styles.pillAction,
                styles.pillActionEqual,
                {
                  backgroundColor: playbackRate !== 1 ? surface2 : surface,
                  borderColor: playbackRate !== 1 ? colors.text : border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.pillActionText,
                  { color: playbackRate !== 1 ? colors.text : muted },
                ]}
              >
                {playbackRate}x
              </Text>
            </Pressable>

            <Pressable
              onPress={toggleLyrics}
              style={({ pressed }) => [
                styles.pillAction,
                styles.pillActionEqual,
                {
                  backgroundColor: showLyrics ? surface2 : surface,
                  borderColor: showLyrics ? colors.text : border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Mic2 size={15} color={showLyrics ? colors.text : muted} />
              <Text
                numberOfLines={1}
                style={[
                  styles.pillActionText,
                  { color: showLyrics ? colors.text : muted },
                ]}
              >
                {lang === 'tr' ? 'Sözler' : 'Lyrics'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Queue')}
              style={({ pressed }) => [
                styles.pillAction,
                styles.pillActionEqual,
                { backgroundColor: surface, borderColor: border, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <ListMusic size={15} color={muted} />
              <Text
                numberOfLines={1}
                style={[styles.pillActionText, { color: muted }]}
              >
                {lang === 'tr' ? 'Sıra' : 'Queue'}
              </Text>
            </Pressable>
          </View>
        </Animated.ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22 },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerSlot: { width: 44, alignItems: 'flex-start', justifyContent: 'center' },
  headerSlotRight: { alignItems: 'flex-end' },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  queueCount: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  fullHeaderMeta: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fullLyricsTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  artist: { fontSize: 12, marginTop: 1 },
  content: { flex: 1 },
  contentInner: { paddingBottom: 24, flexGrow: 1 },
  artArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 26,
  },
  artworkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.34,
    shadowRadius: 28,
    elevation: 12,
  },
  lyricsInline: { overflow: 'hidden' },
  lyricsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  lyricsLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.1 },
  expandBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsBody: { flex: 1 },
  inlineLyricsFont: {
    fontSize: 21,
    lineHeight: 32,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  trackMeta: { flex: 1, minWidth: 0 },
  trackTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  trackArtist: { fontSize: 16, fontWeight: '500', marginTop: 3 },
  album: { fontSize: 13, marginTop: 2 },
  likeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 12, lineHeight: 17 },
  errorAction: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  progressBlock: { marginBottom: 18 },
  progressTouch: { height: 40, justifyContent: 'center' },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressTrackActive: { height: 11 },
  progressFill: { height: '100%', borderRadius: 999 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  timeText: { fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] },
  timeTextScrubbing: { fontWeight: '700' },
  mainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sideControl: { width: 38, height: 48, alignItems: 'center', justifyContent: 'center' },
  skipControl: { width: 46, height: 50, alignItems: 'center', justifyContent: 'center' },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
  },
  pillAction: {
    minHeight: 38,
    paddingHorizontal: 15,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pillActionEqual: { flex: 1, minWidth: 0, paddingHorizontal: 10 },
  pillActionText: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  fullLyricsWrap: { flex: 1, paddingBottom: 8 },
  fullLyricsFlow: { flex: 1, paddingTop: 6, paddingBottom: 8 },
  fullLyricsFont: {
    fontSize: 24,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.45,
  },
  fullLyricsProgress: { paddingTop: 6, paddingBottom: 2 },
  fullLyricsControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 4,
  },
  fullControlSlot: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    height: 58,
  },
  smallPlayButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
