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

export function NowPlayingScreen({ navigation }) {
  const { colors } = useTheme();
  const t = useT();
  const { width } = useWindowDimensions();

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

  const barWidth = useRef(1);
  const entrance = useRef(new Animated.Value(0)).current;
  const artScale = useRef(new Animated.Value(1)).current;

  const artSwipe = useRef({ handled: false }).current;

  useEffect(() => {
    entrance.setValue(0);

    Animated.timing(entrance, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start();
  }, [track?.id, entrance]);

  useEffect(() => {
    Animated.spring(artScale, {
      toValue: isPlaying ? 1 : 0.985,
      useNativeDriver: true,
      speed: 14,
      bounciness: 4,
    }).start();
  }, [isPlaying, artScale]);

  const progress =
    durationMs > 0
      ? Math.max(
          0,
          Math.min(1, (scrubMs ?? positionMs) / durationMs)
        )
      : 0;

  const shownPosition = scrubMs ?? positionMs;

  const remaining = Math.max(
    0,
    durationMs - shownPosition
  );

  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;

  const artworkSize = Math.min(width - 52, 360);

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || '#191923';
  const surface2 = colors.surface2 || '#292936';
  const muted = colors.textTertiary || colors.textSecondary;
  const border = colors.borderSubtle || 'rgba(255,255,255,0.09)';

  const cycleRate = () => {
    const index = RATE_OPTIONS.indexOf(playbackRate);

    void setRate(
      RATE_OPTIONS[(index + 1) % RATE_OPTIONS.length]
    );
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
        },

        onPanResponderTerminate: () => {
          artSwipe.handled = false;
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
    const ratio = Math.max(
      0,
      Math.min(
        1,
        event.nativeEvent.locationX /
          (barWidth.current || 1)
      )
    );

    return ratio * durationMs;
  };

  const toggleLyrics = () => {
    setShowLyrics((visible) => !visible);

    if (lyricsFull && showLyrics) {
      setLyricsFull(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.root,
        { backgroundColor: colors.bg },
      ]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.bg}
      />

      <View
        pointerEvents="none"
        style={styles.ambient}
      >
        <View
          style={[
            styles.ambientOrb,
            styles.orbTop,
            { backgroundColor: accent },
          ]}
        />

        <View
          style={[
            styles.ambientOrb,
            styles.orbBottom,
            { backgroundColor: accent },
          ]}
        />
      </View>

      <View
        style={styles.header}
        {...dismissPan.panHandlers}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close player"
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={[
            styles.headerButton,
            {
              backgroundColor: surface,
              borderColor: border,
            },
          ]}
        >
          <ChevronDown
            size={21}
            color={colors.text}
          />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text
            style={[
              styles.eyebrow,
              { color: muted },
            ]}
          >
            {lang === 'tr'
              ? 'ŞİMDİ ÇALIYOR'
              : 'NOW PLAYING'}
          </Text>

          <Text
            style={[
              styles.queueCount,
              { color: colors.text },
            ]}
          >
            {queue.length > 0
              ? `${currentIndex + 1} / ${queue.length}`
              : 'TINVIA'}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lyrics"
            onPress={toggleLyrics}
            hitSlop={10}
            style={[
              styles.headerButton,
              {
                backgroundColor: surface,
                borderColor: border,
              },
            ]}
          >
            <Mic2
              size={19}
              color={showLyrics ? accent : colors.text}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Queue"
            onPress={() => navigation.navigate('Queue')}
            hitSlop={10}
            style={[
              styles.headerButton,
              {
                backgroundColor: surface,
                borderColor: border,
              },
            ]}
          >
            <ListMusic
              size={20}
              color={colors.text}
            />
          </Pressable>
        </View>
      </View>

      {showLyrics && lyricsFull && track ? (
        <View style={styles.fullLyricsWrap}>
          <View style={styles.fullLyricsTop}>
            <View style={styles.trackMeta}>
              <Text
                numberOfLines={1}
                style={[
                  styles.fullLyricsTitle,
                  { color: colors.text },
                ]}
              >
                {track.title}
              </Text>

              <Text
                numberOfLines={1}
                style={[
                  styles.artist,
                  { color: muted },
                ]}
              >
                {track.artist}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setLyricsFull(false)}
              style={[
                styles.roundButton,
                {
                  backgroundColor: surface,
                  borderColor: border,
                },
              ]}
            >
              <Minimize2
                size={17}
                color={colors.text}
              />
            </Pressable>
          </View>

          <LyricsPanel
            trackId={track.id}
            title={track.title}
            artist={track.artist}
            lang={lang}
            fullScreen
            onClose={() => {
              setLyricsFull(false);
              setShowLyrics(false);
            }}
          />

          <View style={styles.fullLyricsControls}>
            <Pressable
              onPress={() => void prev()}
              style={styles.controlButton}
            >
              <SkipBack
                size={25}
                color={colors.text}
              />
            </Pressable>

            <Pressable
              onPress={() => void togglePlay()}
              style={[
                styles.smallPlayButton,
                { backgroundColor: accent },
              ]}
            >
              {isPlaying ? (
                <Pause
                  size={23}
                  color={accentContrast}
                />
              ) : (
                <Play
                  size={23}
                  color={accentContrast}
                />
              )}
            </Pressable>

            <Pressable
              onPress={() => void next()}
              style={styles.controlButton}
            >
              <SkipForward
                size={25}
                color={colors.text}
              />
            </Pressable>
          </View>
        </View>
      ) : (
        <Animated.ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            {...(!showLyrics ? artPan.panHandlers : {})}
            style={[
              styles.artArea,
              {
                opacity: entrance,
                transform: [
                  {
                    translateY: entrance.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                  { scale: showLyrics ? 1 : artScale },
                ],
              },
            ]}
          >
            {showLyrics && track ? (
              <View
                style={[
                  styles.lyricsCard,
                  {
                    width: artworkSize,
                    height: artworkSize,
                    backgroundColor: surface,
                    borderColor: border,
                  },
                ]}
              >
                <View style={styles.lyricsCardHeader}>
                  <Text
                    style={[
                      styles.lyricsCardTitle,
                      { color: muted },
                    ]}
                  >
                    {lang === 'tr' ? 'ŞARKI SÖZLERİ' : 'LYRICS'}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Full screen lyrics"
                    onPress={() => setLyricsFull(true)}
                    hitSlop={8}
                    style={[
                      styles.fullscreenIconBtn,
                      {
                        backgroundColor: surface2,
                        borderColor: border,
                      },
                    ]}
                  >
                    <Maximize2 size={14} color={colors.text} />
                  </Pressable>
                </View>

                <View style={styles.lyricsCardBody}>
                  <LyricsPanel
                    trackId={track.id}
                    title={track.title}
                    artist={track.artist}
                    lang={lang}
                    onClose={() => setShowLyrics(false)}
                  />
                </View>
              </View>
            ) : (
              <>
                <View
                  style={[
                    styles.artHalo,
                    { borderColor: `${accent}55` },
                  ]}
                />

                <View
                  style={[
                    styles.artShadow,
                    { shadowColor: accent },
                  ]}
                >
                  <Artwork
                    uri={track?.artworkUri}
                    size={artworkSize}
                    radius={24}
                  />
                </View>

                <View
                  style={[
                    styles.artCaption,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.liveDot,
                      {
                        backgroundColor: isPlaying
                          ? accent
                          : muted,
                      },
                    ]}
                  />

                  <Text
                    style={[
                      styles.artCaptionText,
                      { color: muted },
                    ]}
                  >
                    {isPlaying
                      ? 'NOW PLAYING'
                      : 'PAUSED'}
                  </Text>
                </View>
              </>
            )}
          </Animated.View>

          <View style={styles.trackRow}>
            <View style={styles.trackMeta}>
              <Text
                numberOfLines={2}
                style={[
                  styles.trackTitle,
                  { color: colors.text },
                ]}
              >
                {track?.title ?? t('notPlaying')}
              </Text>

              <Text
                numberOfLines={1}
                style={[
                  styles.trackArtist,
                  { color: muted },
                ]}
              >
                {track?.artist ?? t('unknownArtist')}
              </Text>

              {!!track?.album && (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.album,
                    { color: muted },
                  ]}
                >
                  {track.album}
                </Text>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={liked ? 'Unlike' : 'Like'}
              onPress={() => {
                if (track?.id) {
                  useLibraryStore
                    .getState()
                    .toggleLike(track.id);
                }
              }}
              hitSlop={10}
              style={[
                styles.likeButton,
                {
                  backgroundColor: surface,
                  borderColor: border,
                },
              ]}
            >
              <Heart
                size={21}
                color={liked ? accent : muted}
                fill={liked ? accent : 'transparent'}
              />
            </Pressable>
          </View>

          {playbackError ? (
            <View
              style={[
                styles.errorCard,
                {
                  backgroundColor: surface,
                  borderColor: colors.danger,
                },
              ]}
            >
              <AlertTriangle
                size={17}
                color={colors.danger}
              />

              <Text
                numberOfLines={2}
                style={[
                  styles.errorText,
                  { color: colors.text },
                ]}
              >
                {playbackError}
              </Text>

              <Pressable
                onPress={() => void togglePlay()}
                style={[
                  styles.errorAction,
                  { backgroundColor: accent },
                ]}
              >
                <Text
                  style={{
                    color: accentContrast,
                    fontSize: 11,
                    fontWeight: '800',
                  }}
                >
                  {t('retry')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void next()}
                style={[
                  styles.errorAction,
                  { backgroundColor: surface2 },
                ]}
              >
                <Text
                  style={{
                    color: colors.text,
                    fontSize: 11,
                    fontWeight: '800',
                  }}
                >
                  {t('next')}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.progressBlock}>
            <View
              style={styles.progressTouch}
              accessibilityRole="adjustable"
              accessibilityLabel="Seek"
              accessibilityValue={{
                min: 0,
                max: Math.round(durationMs / 1000),
                now: Math.round(shownPosition / 1000),
              }}
              accessibilityActions={[
                { name: 'increment' },
                { name: 'decrement' },
              ]}
              onAccessibilityAction={(event) => {
                const delta =
                  event.nativeEvent.actionName === 'increment'
                    ? 10000
                    : -10000;

                void seekTo(
                  Math.max(
                    0,
                    Math.min(
                      durationMs,
                      shownPosition + delta
                    )
                  )
                );
              }}
              onLayout={(event) => {
                barWidth.current =
                  event.nativeEvent.layout.width;
              }}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(event) => {
                setScrubMs(seekFromTouch(event));
              }}
              onResponderMove={(event) => {
                setScrubMs(seekFromTouch(event));
              }}
              onResponderRelease={(event) => {
                const target = seekFromTouch(event);
                setScrubMs(null);
                void seekTo(target);
              }}
              onResponderTerminate={() => setScrubMs(null)}
            >
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: surface2 },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progress * 100}%`,
                      backgroundColor: accent,
                    },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.progressThumb,
                  {
                    left: `${progress * 100}%`,
                    backgroundColor: accent,
                    borderColor: colors.bg,
                  },
                ]}
              />
            </View>

            <View style={styles.timeRow}>
              <Text
                style={[
                  styles.timeText,
                  { color: muted },
                ]}
              >
                {formatDuration(shownPosition)}
              </Text>

              <Text
                style={[
                  styles.timeText,
                  { color: muted },
                ]}
              >
                -{formatDuration(remaining)}
              </Text>
            </View>
          </View>

          <View style={styles.mainControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Shuffle"
              onPress={toggleShuffle}
              hitSlop={10}
              style={styles.sideControl}
            >
              <Shuffle
                size={20}
                color={shuffle ? accent : muted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous"
              onPress={() => void prev()}
              hitSlop={10}
              style={styles.skipControl}
            >
              <SkipBack
                size={29}
                color={colors.text}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
              disabled={!track}
              onPress={() => void togglePlay()}
              style={[
                styles.playButton,
                {
                  backgroundColor: accent,
                  opacity: track ? 1 : 0.45,
                },
              ]}
            >
              {isPlaying ? (
                <Pause
                  size={29}
                  color={accentContrast}
                />
              ) : (
                <Play
                  size={29}
                  color={accentContrast}
                />
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next"
              onPress={() => void next()}
              hitSlop={10}
              style={styles.skipControl}
            >
              <SkipForward
                size={29}
                color={colors.text}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Repeat"
              onPress={() => void cycleRepeat()}
              hitSlop={10}
              style={styles.sideControl}
            >
              <RepeatIcon
                size={20}
                color={repeat !== 'off' ? accent : muted}
              />
            </Pressable>
          </View>

          <View style={styles.bottomBar}>
            <Pressable
              onPress={cycleRate}
              style={[
                styles.pillAction,
                {
                  backgroundColor:
                    playbackRate !== 1
                      ? `${accent}22`
                      : surface,
                  borderColor: border,
                },
              ]}
            >
              <Text
                style={[
                  styles.pillActionText,
                  {
                    color:
                      playbackRate !== 1
                        ? accent
                        : muted,
                  },
                ]}
              >
                {playbackRate}x
              </Text>
            </Pressable>

            <Pressable
              onPress={toggleLyrics}
              style={[
                styles.pillAction,
                {
                  backgroundColor: surface,
                  borderColor: border,
                },
              ]}
            >
              <Mic2
                size={15}
                color={showLyrics ? accent : muted}
              />

              <Text
                style={[
                  styles.pillActionText,
                  { color: showLyrics ? accent : muted },
                ]}
              >
                {lang === 'tr' ? 'Sözler' : 'Lyrics'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Queue')}
              style={[
                styles.pillAction,
                {
                  backgroundColor: surface,
                  borderColor: border,
                },
              ]}
            >
              <ListMusic
                size={15}
                color={muted}
              />

              <Text
                style={[
                  styles.pillActionText,
                  { color: muted },
                ]}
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
  root: {
    flex: 1,
    paddingHorizontal: 22,
    overflow: 'hidden',
  },

  ambient: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },

  ambientOrb: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 150,
    opacity: 0.10,
  },

  orbTop: {
    top: -155,
    alignSelf: 'center',
  },

  orbBottom: {
    bottom: -210,
    right: -130,
    opacity: 0.055,
  },

  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerCenter: {
    alignItems: 'center',
    gap: 3,
  },

  eyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
  },

  queueCount: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  content: {
    flex: 1,
  },

  contentInner: {
    paddingBottom: 28,
    flexGrow: 1,
  },

  artArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 29,
    paddingVertical: 4,
  },

  artHalo: {
    position: 'absolute',
    width: '88%',
    aspectRatio: 1,
    borderRadius: 30,
    borderWidth: 1,
    opacity: 0.55,
    transform: [{ rotate: '7deg' }],
  },

  artShadow: {
    borderRadius: 24,
    shadowOpacity: 0.32,
    shadowRadius: 28,
    shadowOffset: {
      width: 0,
      height: 16,
    },
    elevation: 15,
  },

  artCaption: {
    position: 'absolute',
    bottom: -12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 30,
    borderWidth: 1,
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  artCaptionText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.35,
  },

  lyricsCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },

  lyricsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  lyricsCardTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  fullscreenIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  lyricsCardBody: {
    flex: 1,
  },

  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 23,
  },

  trackMeta: {
    flex: 1,
    minWidth: 0,
  },

  trackTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '800',
    letterSpacing: -0.6,
  },

  trackArtist: {
    fontSize: 15,
    fontWeight: '500',
    marginTop: 5,
  },

  album: {
    fontSize: 12,
    marginTop: 3,
  },

  likeButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 15,
    padding: 11,
    marginBottom: 15,
  },

  errorText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },

  errorAction: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  progressBlock: {
    marginBottom: 17,
  },

  progressTouch: {
    height: 30,
    justifyContent: 'center',
  },

  progressTrack: {
    height: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: 4,
    borderRadius: 10,
  },

  progressThumb: {
    position: 'absolute',
    width: 13,
    height: 13,
    borderRadius: 7,
    marginLeft: -6.5,
    borderWidth: 2,
  },

  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },

  timeText: {
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },

  mainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },

  sideControl: {
    width: 34,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },

  skipControl: {
    width: 42,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  playButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: {
      width: 0,
      height: 7,
    },
    elevation: 8,
  },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 18,
  },

  pillAction: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  pillActionText: {
    fontSize: 10,
    fontWeight: '700',
  },

  fullLyricsWrap: {
    flex: 1,
    paddingBottom: 8,
  },

  fullLyricsTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 12,
  },

  fullLyricsTitle: {
    fontSize: 17,
    fontWeight: '800',
  },

  artist: {
    fontSize: 13,
    marginTop: 3,
  },

  roundButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fullLyricsControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 25,
    paddingTop: 14,
    paddingBottom: 4,
  },

  controlButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },

  smallPlayButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
