import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { ChevronLeft, Play, Shuffle } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';
import { TrackActionsSheet } from '../components/TrackActionsSheet';
import { playTracks } from '../player/controller';
import { useT } from '../i18n/strings';

export function ArtistDetailScreen({ artistId, onBack, onOpenAlbum }) {
  const { colors } = useTheme();
  const t = useT();

  const artist = useLibraryStore((s) => s.artists.find((a) => a.id === artistId));
  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const currentTrack = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex] : null
  );

  const [menuTrack, setMenuTrack] = useState(null);

  const artistName = artist?.name || artistId || t('unknownArtist');
  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.bgSurface || colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';

  const artistTracks = useMemo(() => {
    const matchKey = (artist?.name || artistId || '').toLowerCase();
    return tracks.filter((tr) => {
      const trArtist = (tr.artist || t('unknownArtist')).toLowerCase();
      return tr.artistId === artistId || trArtist === matchKey || tr.artist === artistId;
    });
  }, [tracks, artist, artistId, t]);

  const artistAlbums = useMemo(() => {
    const matchKey = (artist?.name || artistId || '').toLowerCase();
    return albums.filter((a) => {
      const aArtist = (a.artist || '').toLowerCase();
      return a.artistId === artistId || aArtist === matchKey || a.artist === artistId;
    });
  }, [albums, artist, artistId]);

  const play = (index = 0, shuffle = false) => {
    if (artistTracks.length === 0) return;
    if (shuffle) {
      usePlayerStore.getState().setShuffle(true);
      const startIdx = Math.floor(Math.random() * artistTracks.length);
      void playTracks(artistTracks, startIdx, {
        kind: 'artist',
        id: artistId,
        label: artistName,
      });
      return;
    }
    void playTracks(artistTracks, index, {
      kind: 'artist',
      id: artistId,
      label: artistName,
    });
  };

  const renderHeader = () => (
    <View>
      <View style={styles.hero}>
        <Artwork uri={artist?.artworkUri} size={124} radius={62} />
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {artistName}
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {artistAlbums.length} {t('albums')} · {artistTracks.length} {t('tracks')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => play(0, false)}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Play size={17} color={accentContrast} fill={accentContrast} />
          <Text style={[styles.primaryText, { color: accentContrast }]}>
            {t('playAll')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => play(0, true)}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: surface,
              borderColor: border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Shuffle size={17} color={accent} />
          <Text style={[styles.secondaryText, { color: colors.text }]}>
            {t('shuffle')}
          </Text>
        </Pressable>
      </View>

      {artistAlbums.length > 0 ? (
        <View style={styles.albumsBlock}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('albums')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.albumRow}
          >
            {artistAlbums.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => onOpenAlbum?.(a.id)}
                style={({ pressed }) => [
                  styles.albumCard,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <Artwork uri={a.artworkUri} size={96} radius={12} />
                <Text
                  numberOfLines={1}
                  style={[styles.albumTitle, { color: colors.text }]}
                >
                  {a.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.albumSub, { color: colors.textSecondary }]}
                >
                  {a.trackCount ?? 0} {t('tracks')}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <Text style={[styles.sectionTitle, styles.songsTitle, { color: colors.text }]}>
        {t('songs')}
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('previous')}
          onPress={onBack}
          hitSlop={10}
          style={styles.iconBtn}
        >
          <ChevronLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
          {t('artists')}
        </Text>
        <View style={styles.iconBtn} />
      </View>

      <FlashList
        data={artistTracks}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('noMusic')}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TrackRow
            track={item}
            index={index}
            active={currentTrack?.id === item.id}
            onPress={() => play(index, false)}
            onLongPress={() => setMenuTrack(item)}
          />
        )}
      />

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    height: 48,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { paddingBottom: 120 },
  hero: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 14,
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    marginTop: 5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 18,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  primaryText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryText: { fontSize: 14, fontWeight: '600' },
  albumsBlock: { paddingBottom: 12 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  songsTitle: { marginTop: 4 },
  albumRow: { paddingHorizontal: 16, gap: 12 },
  albumCard: { width: 96 },
  albumTitle: { fontSize: 13, fontWeight: '600', marginTop: 7 },
  albumSub: {
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  empty: { paddingVertical: 36, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
