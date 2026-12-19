import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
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
import { formatDuration } from '../utils/format';
import { useT } from '../i18n/strings';

export function AlbumDetailScreen({ albumId, onBack }) {
  const { colors } = useTheme();
  const t = useT();

  const album = useLibraryStore((s) => s.albums.find((a) => a.id === albumId));
  const tracks = useLibraryStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex]?.id : null
  );

  const [menuTrack, setMenuTrack] = useState(null);

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.bgSurface || colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';

  const albumTracks = useMemo(() => {
    const matches = tracks.filter((tr) => {
      if (album?.id && tr.albumId === album.id) return true;
      const compositeKey = `${tr.album}__${tr.artist}`;
      return compositeKey === albumId || compositeKey === album?.id;
    });

    return matches.sort(
      (a, b) =>
        (a.trackNumber ?? 0) - (b.trackNumber ?? 0) ||
        a.title.localeCompare(b.title)
    );
  }, [tracks, album, albumId]);

  const totalDurationMs = useMemo(
    () =>
      albumTracks.reduce(
        (sum, tr) => sum + (Number.isFinite(tr?.durationMs) ? tr.durationMs : 0),
        0
      ),
    [albumTracks]
  );

  const albumTitle = album?.title || t('albums');
  const artistName = album?.artist || t('unknownArtist');

  const play = (index = 0, shuffle = false) => {
    if (albumTracks.length === 0) return;

    if (shuffle) {
      usePlayerStore.getState().setShuffle(true);
      const startIndex = Math.floor(Math.random() * albumTracks.length);
      void playTracks(albumTracks, startIndex, {
        kind: 'album',
        id: albumId,
        label: albumTitle,
      });
      return;
    }

    void playTracks(albumTracks, index, {
      kind: 'album',
      id: albumId,
      label: albumTitle,
    });
  };

  const renderHeader = () => (
    <View>
      <View style={styles.hero}>
        <Artwork uri={album?.artworkUri} size={184} radius={18} />
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {albumTitle}
        </Text>
        <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>
          {artistName}
          {album?.year ? ` · ${album.year}` : ''} · {albumTracks.length} {t('tracks')}
          {totalDurationMs > 0 ? ` · ${formatDuration(totalDurationMs)}` : ''}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={albumTracks.length === 0}
          onPress={() => play(0, false)}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: accent,
              opacity: albumTracks.length === 0 ? 0.45 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Play size={17} color={accentContrast} fill={accentContrast} />
          <Text style={[styles.primaryText, { color: accentContrast }]}>
            {t('playAll')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={albumTracks.length === 0}
          onPress={() => play(0, true)}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: surface,
              borderColor: border,
              opacity: albumTracks.length === 0 ? 0.45 : pressed ? 0.75 : 1,
            },
          ]}
        >
          <Shuffle size={17} color={accent} />
          <Text style={[styles.secondaryText, { color: colors.text }]}>
            {t('shuffle')}
          </Text>
        </Pressable>
      </View>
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
          {t('albums')}
        </Text>
        <View style={styles.iconBtn} />
      </View>

      <FlashList
        data={albumTracks}
        estimatedItemSize={68}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('albumNotFound')}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TrackRow
            track={item}
            index={index}
            active={currentTrackId === item.id}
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
  listContent: { paddingBottom: 132 },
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
    marginTop: 16,
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 16,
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
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
