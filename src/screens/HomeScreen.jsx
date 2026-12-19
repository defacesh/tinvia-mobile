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
import { useNavigation } from '@react-navigation/native';
import {
  Play,
  Shuffle,
  RefreshCw,
  Heart,
  Music2,
  ListMusic,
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
import { Logo } from '../components/Logo';
import { useT } from '../i18n/strings';
import { usePlayerStore } from '../store/playerStore';

export function HomeScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const t = useT();

  const lang = useSettingsStore((s) => s.language);
  const isTurkish = lang === 'tr';

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const likedIds = useLibraryStore((s) => s.likedIds);
  const recentlyPlayedIds = useLibraryStore((s) => s.recentlyPlayedIds);

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const [menuTrack, setMenuTrack] = useState(null);

  const accent = colors.accent || '#FF3B30';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || 'rgba(255,255,255,0.06)';
  const bgSurface = colors.bgSurface || '#141416';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.09)';
  const muted = colors.textTertiary || colors.textSecondary;

  const favoritesCount = useMemo(() => Object.keys(likedIds).length, [likedIds]);

  const recentAdded = useMemo(
    () =>
      [...tracks]
        .sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0))
        .slice(0, 6),
    [tracks]
  );

  const recentlyPlayed = useMemo(() => {
    const map = new Map(tracks.map((track) => [track.id, track]));
    return recentlyPlayedIds
      .map((id) => map.get(id))
      .filter(Boolean)
      .slice(0, 6);
  }, [tracks, recentlyPlayedIds]);

  const favorites = useMemo(
    () => tracks.filter((track) => likedIds[track.id]).slice(0, 6),
    [tracks, likedIds]
  );

  const onPlayTrack = (trackId, list = tracks, label = t('songs')) => {
    const index = list.findIndex((item) => item.id === trackId);
    void playTracks(list, index >= 0 ? index : 0, { kind: 'library', label });
  };

  const playAll = () => {
    if (!tracks.length) return;
    void playTracks(tracks, 0, { kind: 'library', label: t('songs') });
  };

  const shuffleAll = () => {
    if (!tracks.length) return;
    usePlayerStore.getState().setShuffle(true);
    void playTracks(tracks, 0, { kind: 'library', label: t('songs') });
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.brandRow}>
              <Logo size={40} />
              <Text style={[styles.brandName, { color: colors.text }]}>TINVIA</Text>
            </View>
            <Text style={[styles.headerTagline, { color: colors.textSecondary }]}>
              {isTurkish ? 'Yerel kitaplık, sade deneyim.' : 'Local library, clean playback.'}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('refresh')}
            onPress={() => void scanDeviceLibrary()}
            style={({ pressed }) => [
              styles.refreshButton,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <RefreshCw size={18} color={isScanning ? accent : colors.text} />
          </Pressable>
        </View>

        <LibraryStatus />

        <View style={styles.quickActions}>
          <Pressable
            accessibilityRole="button"
            disabled={!tracks.length}
            onPress={playAll}
            style={({ pressed }) => [
              styles.mainPlayButton,
              {
                backgroundColor: colors.text,
                opacity: !tracks.length ? 0.4 : pressed ? 0.86 : 1,
              },
            ]}
          >
            <Play size={18} color={colors.bg} fill={colors.bg} />
            <Text style={[styles.mainPlayText, { color: colors.bg }]}>
              {t('playAll')}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Shuffle all"
            disabled={!tracks.length}
            onPress={shuffleAll}
            style={({ pressed }) => [
              styles.shuffleButton,
              {
                backgroundColor: bgSurface,
                borderColor: border,
                opacity: !tracks.length ? 0.4 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <Shuffle size={18} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon={<Music2 size={17} color={colors.text} />}
            value={tracks.length}
            label={t('songs')}
            colors={colors}
            surface={surface}
            bgSurface={bgSurface}
            border={border}
          />
          <StatCard
            icon={<ListMusic size={17} color={colors.text} />}
            value={albums.length}
            label={t('albums')}
            colors={colors}
            surface={surface}
            bgSurface={bgSurface}
            border={border}
          />
          <StatCard
            icon={<Heart size={17} color="#FF3B30" fill="#FF3B30" />}
            value={favoritesCount}
            label={t('favorites')}
            colors={colors}
            surface={surface}
            bgSurface={bgSurface}
            border={border}
          />
        </View>

        {recentlyPlayed.length > 0 && (
          <Section
            title={isTurkish ? 'Son Dinlenenler' : 'Recently Played'}
            colors={colors}
            muted={muted}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {recentlyPlayed.map((track) => (
                <Pressable
                  key={track.id}
                  onPress={() =>
                    onPlayTrack(
                      track.id,
                      recentlyPlayed,
                      isTurkish ? 'Son Dinlenenler' : 'Recently Played'
                    )
                  }
                  onLongPress={() => setMenuTrack(track)}
                  style={({ pressed }) => [
                    styles.recentCard,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <View style={styles.recentArtwork}>
                    <Artwork uri={track.artworkUri} size={172} radius={18} />
                    <View
                      style={[
                        styles.recentPlay,
                        { backgroundColor: 'rgba(20,20,22,0.82)', borderColor: border },
                      ]}
                    >
                      <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                    </View>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.recentTitle, { color: colors.text }]}
                  >
                    {track.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.recentArtist, { color: colors.textSecondary }]}
                  >
                    {track.artist || t('unknownArtist')}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Section>
        )}

        <Section
          title={t('recentlyAdded')}
          meta={`${tracks.length}`}
          colors={colors}
          muted={muted}
          onPressHeader={() => navigation.navigate('Tabs', { screen: 'Library' })}
        >
          <View
            style={[
              styles.listCard,
              { backgroundColor: bgSurface, borderColor: border },
            ]}
          >
            {recentAdded.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: surface }]}>
                  <Music2 size={26} color={colors.text} />
                </View>

                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {isTurkish ? 'Henüz müzik yok' : 'No music yet'}
                </Text>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  {isTurkish
                    ? 'Cihazdaki parçaları bulmak için kitaplığı tara.'
                    : 'Scan your device to find local tracks.'}
                </Text>

                <Pressable
                  onPress={() => void scanDeviceLibrary()}
                  style={({ pressed }) => [
                    styles.emptyButton,
                    { backgroundColor: accent, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <RefreshCw size={14} color={accentContrast} />
                  <Text style={[styles.emptyButtonText, { color: accentContrast }]}>
                    {t('refresh')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              recentAdded.map((track, index) => (
                <View
                  key={track.id}
                  style={
                    index < recentAdded.length - 1
                      ? [styles.rowDivider, { borderBottomColor: border }]
                      : null
                  }
                >
                  <TrackRow
                    track={track}
                    active={currentTrack?.id === track.id}
                    onPress={() => onPlayTrack(track.id)}
                    onLongPress={() => setMenuTrack(track)}
                    onMenuPress={() => setMenuTrack(track)}
                    showMenu
                  />
                </View>
              ))
            )}
          </View>
        </Section>

        {favorites.length > 0 && (
          <Section
            title={t('favorites')}
            meta={`${favoritesCount}`}
            colors={colors}
            muted={muted}
            onPressHeader={() => navigation.navigate('Tabs', { screen: 'Library' })}
          >
            <View
              style={[
                styles.listCard,
                { backgroundColor: bgSurface, borderColor: border },
              ]}
            >
              {favorites.map((track, index) => (
                <View
                  key={track.id}
                  style={
                    index < favorites.length - 1
                      ? [styles.rowDivider, { borderBottomColor: border }]
                      : null
                  }
                >
                  <TrackRow
                    track={track}
                    active={currentTrack?.id === track.id}
                    onPress={() => onPlayTrack(track.id, favorites, t('favorites'))}
                    onLongPress={() => setMenuTrack(track)}
                    onMenuPress={() => setMenuTrack(track)}
                    showMenu
                  />
                </View>
              ))}
            </View>
          </Section>
        )}

        <View style={styles.footer}>
          <Text style={[styles.footerBrand, { color: muted }]}>TINVIA</Text>
        </View>
      </ScrollView>

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)} />
    </SafeAreaView>
  );
}

function StatCard({ icon, value, label, colors, surface, bgSurface, border }) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: bgSurface, borderColor: border },
      ]}
    >
      <View style={styles.statTop}>
        <View style={[styles.statIcon, { backgroundColor: surface }]}>{icon}</View>
        <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      </View>
      <Text
        style={[styles.statLabel, { color: colors.textSecondary }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

function Section({ title, meta, colors, muted, onPressHeader, children }) {
  const headerContent = (
    <>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={styles.sectionRight}>
        {meta ? (
          <Text style={[styles.sectionMeta, { color: muted }]}>{meta}</Text>
        ) : null}
        {onPressHeader ? <ChevronRight size={17} color={muted} /> : null}
      </View>
    </>
  );

  return (
    <View style={styles.section}>
      {onPressHeader ? (
        <Pressable
          onPress={onPressHeader}
          style={({ pressed }) => [
            styles.sectionHeader,
            { opacity: pressed ? 0.72 : 1 },
          ]}
        >
          {headerContent}
        </Pressable>
      ) : (
        <View style={styles.sectionHeader}>{headerContent}</View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 144 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
    gap: 14,
  },
  headerLeft: { flex: 1, minWidth: 0 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontSize: 24, fontWeight: '800', letterSpacing: 2 },
  headerTagline: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.5,
    marginTop: 8,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mainPlayButton: {
    flex: 1,
    height: 52,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  mainPlayText: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  shuffleButton: {
    width: 52,
    height: 52,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  statCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minWidth: 0,
  },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 21, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 12, fontWeight: '500', marginTop: 10 },
  section: { marginTop: 32 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 21, fontWeight: '700', letterSpacing: -0.4 },
  sectionRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionMeta: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  horizontalList: { gap: 16, paddingRight: 4 },
  recentCard: { width: 172 },
  recentArtwork: { position: 'relative' },
  recentPlay: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: { fontSize: 14, fontWeight: '600', marginTop: 10, letterSpacing: -0.2 },
  recentArtist: { fontSize: 12, marginTop: 3 },
  listCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth },
  emptyState: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 36 },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyText: { fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 6 },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    marginTop: 16,
  },
  emptyButtonText: { fontSize: 12, fontWeight: '700' },
  footer: { alignItems: 'center', marginTop: 38, marginBottom: 10 },
  footerBrand: { fontSize: 11, fontWeight: '700', letterSpacing: 2.8 },
});
