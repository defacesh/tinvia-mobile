
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Play,
  Shuffle,
  RefreshCw,
  Heart,
  Music2,
  ListMusic,
  Headphones,
  Sparkles,
  ChevronRight,
} from 'lucide-react-native';

import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { useSettingsStore } from '../store/settingsStore';
import { scanDeviceLibrary } from '../library/scanner';
import { playTracks } from '../player/controller';
import { TrackActionsSheet } from '../components/TrackActionsSheet';
import { TrackRow } from '../components/TrackRow';
import { LibraryStatus } from '../components/LibraryStatus';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
import { usePlayerStore } from '../store/playerStore';

export function HomeScreen() {
  const { colors } = useTheme();
  const t = useT();

  const lang = useSettingsStore((s) => s.language);

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const likedIds = useLibraryStore((s) => s.likedIds);
  const recentlyPlayedIds = useLibraryStore(
    (s) => s.recentlyPlayedIds
  );

  const currentTrack = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex] : null
  );

  const [menuTrack, setMenuTrack] = useState(null);

  const recentAdded = useMemo(() => {
    return [...tracks]
      .sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0))
      .slice(0, 6);
  }, [tracks]);

  const recentlyPlayed = useMemo(() => {
    const map = new Map(tracks.map((track) => [track.id, track]));

    return recentlyPlayedIds
      .map((id) => map.get(id))
      .filter(Boolean)
      .slice(0, 6);
  }, [tracks, recentlyPlayedIds]);

  const favorites = useMemo(() => {
    return tracks
      .filter((track) => likedIds[track.id])
      .slice(0, 6);
  }, [tracks, likedIds]);

  const heroTrack =
    currentTrack ??
    recentlyPlayed[0] ??
    recentAdded[0] ??
    tracks[0] ??
    null;

  const onPlayTrack = (
    trackId,
    list = tracks,
    label = t('songs')
  ) => {
    const index = list.findIndex((item) => item.id === trackId);

    void playTracks(
      list,
      index >= 0 ? index : 0,
      { kind: 'library', label }
    );
  };

  const playAll = () => {
    if (!tracks.length) return;

    void playTracks(
      tracks,
      0,
      { kind: 'library', label: t('songs') }
    );
  };

  const shuffleAll = () => {
    if (!tracks.length) return;

    usePlayerStore.getState().setShuffle(true);

    void playTracks(
      tracks,
      Math.floor(Math.random() * tracks.length),
      { kind: 'library', label: t('songs') }
    );
  };

  const isTurkish = lang === 'tr';

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.bg}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.brandIcon,
                  { backgroundColor: colors.accent },
                ]}
              >
                <Headphones
                  size={17}
                  color={colors.accentContrast}
                />
              </View>

              <Text
                style={[
                  styles.brandName,
                  { color: colors.text },
                ]}
              >
                TINVIA
              </Text>

              <Sparkles
                size={14}
                color={colors.accent}
              />
            </View>

            <Text
              style={[
                styles.headerTitle,
                { color: colors.text },
              ]}
            >
              {isTurkish
                ? 'Müziğin dünyasına'
                : 'Welcome to your'}
            </Text>

            <Text
              style={[
                styles.headerSubtitle,
                { color: colors.accent },
              ]}
            >
              {isTurkish ? 'hoş geldin.' : 'music world.'}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void scanDeviceLibrary();
            }}
            style={[
              styles.refreshButton,
              {
                backgroundColor: colors.surface1,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <RefreshCw
              size={19}
              color={isScanning ? colors.accent : colors.text}
            />
          </Pressable>
        </View>

        {/* LIBRARY STATUS */}

        <View style={styles.libraryStatus}>
          <LibraryStatus />
        </View>

        {/* HERO */}

        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.heroGlow,
              { backgroundColor: colors.accent },
            ]}
          />

          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: colors.accent },
                ]}
              />

              <Text
                style={[
                  styles.heroBadgeText,
                  { color: colors.textSecondary },
                ]}
              >
                {currentTrack
                  ? isTurkish
                    ? 'ŞİMDİ ÇALIYOR'
                    : 'NOW PLAYING'
                  : isTurkish
                    ? 'SANA ÖZEL'
                    : 'MADE FOR YOU'}
              </Text>
            </View>

            <Sparkles
              size={19}
              color={colors.accent}
            />
          </View>

          <View style={styles.heroArtworkWrap}>
            <View
              style={[
                styles.artworkShadow,
                { backgroundColor: colors.accent },
              ]}
            />

            <Artwork
              uri={heroTrack?.artworkUri}
              size={190}
              radius={24}
            />
          </View>

          <View style={styles.heroInfo}>
            <Text
              style={[
                styles.heroTitle,
                { color: colors.text },
              ]}
              numberOfLines={2}
            >
              {heroTrack?.title ??
                (isTurkish
                  ? 'Müziklerini keşfet'
                  : 'Discover your music')}
            </Text>

            <Text
              style={[
                styles.heroArtist,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {heroTrack?.artist ??
                (isTurkish
                  ? 'Müzik kitaplığın seni bekliyor'
                  : 'Your music library is waiting')}
            </Text>
          </View>

          <View style={styles.heroActions}>
            <Pressable
              onPress={() => {
                if (currentTrack) {
                  const index = tracks.findIndex(
                    (item) => item.id === currentTrack.id
                  );

                  void playTracks(
                    tracks.length ? tracks : [currentTrack],
                    index >= 0 ? index : 0,
                    { kind: 'library', label: t('songs') }
                  );

                  return;
                }

                playAll();
              }}
              style={[
                styles.mainPlayButton,
                { backgroundColor: colors.accent },
              ]}
            >
              <Play
                size={19}
                color={colors.accentContrast}
                fill={colors.accentContrast}
              />

              <Text
                style={[
                  styles.mainPlayText,
                  { color: colors.accentContrast },
                ]}
              >
                {currentTrack
                  ? isTurkish
                    ? 'Devam et'
                    : 'Continue'
                  : t('playAll')}
              </Text>
            </Pressable>

            <Pressable
              onPress={shuffleAll}
              style={[
                styles.shuffleButton,
                {
                  backgroundColor: colors.surface1,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Shuffle
                size={19}
                color={colors.text}
              />
            </Pressable>
          </View>
        </View>

        {/* STATS */}

        <View style={styles.statsRow}>
          <StatCard
            icon={<Music2 size={19} color={colors.accent} />}
            value={tracks.length}
            label={t('songs')}
            colors={colors}
          />

          <StatCard
            icon={<ListMusic size={19} color={colors.accent} />}
            value={albums.length}
            label={t('albums')}
            colors={colors}
          />

          <StatCard
            icon={<Heart size={19} color={colors.accent} />}
            value={Object.keys(likedIds).length}
            label={t('favorites')}
            colors={colors}
          />
        </View>

        {/* RECENTLY PLAYED */}

        {recentlyPlayed.length > 0 && (
          <Section
            title={
              isTurkish
                ? 'Son dinlediklerin'
                : 'Recently played'
            }
            subtitle={
              isTurkish
                ? 'Kaldığın yerden devam et'
                : 'Pick up where you left off'
            }
            colors={colors}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {recentlyPlayed.map((track) => (
                <Pressable
                  key={track.id}
                  onPress={() => onPlayTrack(track.id)}
                  onLongPress={() => setMenuTrack(track)}
                  style={[
                    styles.recentCard,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.recentArtwork}>
                    <Artwork
                      uri={track.artworkUri}
                      size={138}
                      radius={17}
                    />

                    <View
                      style={[
                        styles.recentPlay,
                        { backgroundColor: colors.accent },
                      ]}
                    >
                      <Play
                        size={15}
                        color={colors.accentContrast}
                        fill={colors.accentContrast}
                      />
                    </View>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.recentTitle,
                      { color: colors.text },
                    ]}
                  >
                    {track.title}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.recentArtist,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {track.artist}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Section>
        )}

        {/* RECENTLY ADDED */}

        <Section
          title={t('recentlyAdded')}
          subtitle={
            isTurkish
              ? 'Kitaplığına eklenenler'
              : 'Fresh additions to your library'
          }
          meta={`${tracks.length} ${t('tracks')}`}
          colors={colors}
        >
          <View
            style={[
              styles.listCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.border,
              },
            ]}
          >
            {recentAdded.length === 0 ? (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: colors.surface1 },
                  ]}
                >
                  <Music2
                    size={28}
                    color={colors.accent}
                  />
                </View>

                <Text
                  style={[
                    styles.emptyTitle,
                    { color: colors.text },
                  ]}
                >
                  {isTurkish
                    ? 'Henüz müzik yok'
                    : 'No music yet'}
                </Text>

                <Text
                  style={[
                    styles.emptyText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {isTurkish
                    ? 'Müziklerini bulmak için kitaplığını yenile.'
                    : 'Refresh your library to find your music.'}
                </Text>

                <Pressable
                  onPress={() => {
                    void scanDeviceLibrary();
                  }}
                  style={[
                    styles.emptyButton,
                    { backgroundColor: colors.accent },
                  ]}
                >
                  <RefreshCw
                    size={15}
                    color={colors.accentContrast}
                  />

                  <Text
                    style={[
                      styles.emptyButtonText,
                      { color: colors.accentContrast },
                    ]}
                  >
                    {t('refresh')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              recentAdded.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  active={currentTrack?.id === track.id}
                  onPress={() => onPlayTrack(track.id)}
                  onLongPress={() => setMenuTrack(track)}
                />
              ))
            )}
          </View>
        </Section>

        {/* FAVORITES */}

        {favorites.length > 0 && (
          <Section
            title={t('favorites')}
            subtitle={
              isTurkish
                ? 'En sevdiklerin bir arada'
                : 'Your all-time favorites'
            }
            meta={`${favorites.length}`}
            colors={colors}
          >
            <View
              style={[
                styles.listCard,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.border,
                },
              ]}
            >
              {favorites.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  active={currentTrack?.id === track.id}
                  onPress={() =>
                    onPlayTrack(
                      track.id,
                      favorites,
                      t('favorites')
                    )
                  }
                  onLongPress={() => setMenuTrack(track)}
                />
              ))}
            </View>
          </Section>
        )}

        {/* FOOTER */}

        <View style={styles.footer}>
          <View
            style={[
              styles.footerLine,
              { backgroundColor: colors.border },
            ]}
          />

          <Text
            style={[
              styles.footerBrand,
              { color: colors.textTertiary },
            ]}
          >
            TINVIA
          </Text>

          <Text
            style={[
              styles.footerText,
              { color: colors.textTertiary },
            ]}
          >
            {isTurkish
              ? 'Müziğin, senin dünyan.'
              : 'Your music. Your world.'}
          </Text>
        </View>
      </ScrollView>

      <TrackActionsSheet
        track={menuTrack}
        onClose={() => setMenuTrack(null)}
      />
    </SafeAreaView>
  );
}

/* STAT CARD */

function StatCard({ icon, value, label, colors }) {
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.statIcon,
          { backgroundColor: colors.surface1 },
        ]}
      >
        {icon}
      </View>

      <Text
        style={[
          styles.statValue,
          { color: colors.text },
        ]}
      >
        {value}
      </Text>

      <Text
        style={[
          styles.statLabel,
          { color: colors.textSecondary },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

/* SECTION */

function Section({
  title,
  subtitle,
  meta,
  colors,
  children,
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeading}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text },
            ]}
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              style={[
                styles.sectionSubtitle,
                { color: colors.textSecondary },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.sectionRight}>
          {meta ? (
            <Text
              style={[
                styles.sectionMeta,
                { color: colors.textTertiary },
              ]}
            >
              {meta}
            </Text>
          ) : null}

          <ChevronRight
            size={17}
            color={colors.textTertiary}
          />
        </View>
      </View>

      {children}
    </View>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 130,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 17,
  },

  brandIcon: {
    width: 29,
    height: 29,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandName: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },

  headerTitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.8,
  },

  headerSubtitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 1,
  },

  refreshButton: {
    width: 45,
    height: 45,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  libraryStatus: {
    marginBottom: 15,
  },

  heroCard: {
    borderRadius: 27,
    borderWidth: 1,
    padding: 19,
    overflow: 'hidden',
    alignItems: 'center',
  },

  heroGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    top: -125,
    opacity: 0.13,
    alignSelf: 'center',
  },

  heroTop: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  heroBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  heroArtworkWrap: {
    marginTop: 23,
    marginBottom: 21,
    position: 'relative',
  },

  artworkShadow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 30,
    opacity: 0.25,
    top: 10,
    left: 10,
  },

  heroInfo: {
    width: '100%',
    alignItems: 'center',
  },

  heroTitle: {
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },

  heroArtist: {
    fontSize: 14,
    marginTop: 7,
    textAlign: 'center',
  },

  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 22,
    width: '100%',
  },

  mainPlayButton: {
    flex: 1,
    height: 51,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  mainPlayText: {
    fontSize: 15,
    fontWeight: '800',
  },

  shuffleButton: {
    width: 51,
    height: 51,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },

  statCard: {
    flex: 1,
    borderRadius: 19,
    borderWidth: 1,
    padding: 13,
    minWidth: 0,
  },

  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },

  statValue: {
    fontSize: 22,
    fontWeight: '800',
  },

  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },

  section: {
    marginTop: 29,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },

  sectionSubtitle: {
    fontSize: 12,
    marginTop: 4,
  },

  sectionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  sectionMeta: {
    fontSize: 11,
    fontWeight: '600',
  },

  horizontalList: {
    gap: 13,
    paddingRight: 8,
  },

  recentCard: {
    width: 158,
    borderRadius: 20,
    borderWidth: 1,
    padding: 10,
  },

  recentArtwork: {
    position: 'relative',
  },

  recentPlay: {
    position: 'absolute',
    right: 9,
    bottom: 9,
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recentTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 11,
  },

  recentArtist: {
    fontSize: 11,
    marginTop: 4,
  },

  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },

  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },

  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
  },

  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },

  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 13,
    marginTop: 18,
  },

  emptyButtonText: {
    fontSize: 12,
    fontWeight: '800',
  },

  footer: {
    alignItems: 'center',
    marginTop: 38,
    marginBottom: 12,
  },

  footerLine: {
    width: 45,
    height: 3,
    borderRadius: 3,
    marginBottom: 16,
  },

  footerBrand: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 3,
  },

  footerText: {
    fontSize: 11,
    marginTop: 6,
  },
});

