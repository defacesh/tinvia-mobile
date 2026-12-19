import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import {
  RefreshCw,
  Shuffle,
  List,
  Rows3,
  LayoutGrid,
  Play,
  Music2,
  Disc3,
  Mic2,
  Heart,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';
import { Logo } from '../components/Logo';
import { scanDeviceLibrary } from '../library/scanner';
import { playTracks } from '../player/controller';
import { TrackActionsSheet } from '../components/TrackActionsSheet';
import { LibraryStatus } from '../components/LibraryStatus';
import { useT } from '../i18n/strings';
import { useSettingsStore } from '../store/settingsStore';

const VIEW_MODES = ['list', 'compact', 'grid'];

export function LibraryScreen() {
  const { colors } = useTheme();
  const t = useT();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const artists = useLibraryStore((s) => s.artists);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const likedIds = useLibraryStore((s) => s.likedIds);
  const lang = useSettingsStore((s) => s.language);
  const isTurkish = lang === 'tr';

  const currentTrackId = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex]?.id : null
  );

  const [tab, setTab] = useState('songs');
  const [menuTrack, setMenuTrack] = useState(null);
  const [listWidth, setListWidth] = useState(width);

  const viewMode = useSettingsStore((s) => s.libraryViewMode);
  const setViewMode = useSettingsStore((s) => s.setLibraryViewMode);

  const favorites = useMemo(
    () => tracks.filter((track) => likedIds[track.id]),
    [tracks, likedIds]
  );

  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';
  const outerPad = 14;
  const cardGap = 10;
  const cardPadding = 10;
  const effectiveWidth = listWidth > 0 ? listWidth : width;
  const cardWidth = Math.max(
    128,
    Math.floor((effectiveWidth - outerPad * 2 - cardGap) / 2)
  );
  const gridArtSize = Math.max(108, cardWidth - cardPadding * 2);

  const tabs = useMemo(
    () => [
      { id: 'songs', label: t('songs'), count: tracks.length, Icon: Music2 },
      { id: 'albums', label: t('albums'), count: albums.length, Icon: Disc3 },
      { id: 'artists', label: t('artists'), count: artists.length, Icon: Mic2 },
      { id: 'favorites', label: t('favorites'), count: favorites.length, Icon: Heart },
    ],
    [t, tracks.length, albums.length, artists.length, favorites.length]
  );

  const onShuffle = useCallback(() => {
    if (!tracks.length) return;
    usePlayerStore.getState().setShuffle(true);
    void playTracks(tracks, Math.floor(Math.random() * tracks.length), {
      kind: 'library',
      label: t('songs'),
    });
  }, [tracks, t]);

  const cycleViewMode = useCallback(() => {
    const idx = VIEW_MODES.indexOf(viewMode);
    setViewMode(VIEW_MODES[(idx + 1) % VIEW_MODES.length]);
  }, [viewMode, setViewMode]);

  const ViewModeIcon =
    viewMode === 'grid' ? LayoutGrid : viewMode === 'compact' ? Rows3 : List;

  const supportsViewModes =
    tab === 'songs' || tab === 'favorites' || tab === 'albums';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandRow}>
            <Logo size={36} />
            <Text style={[styles.brandName, { color: colors.text }]}>TINVIA</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{t('library')}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {tracks.length} {t('tracks')} · {albums.length} {t('albums')}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {supportsViewModes ? (
            <Pressable
              onPress={cycleViewMode}
              accessibilityRole="button"
              accessibilityLabel={isTurkish ? 'Görünümü değiştir' : 'Change view'}
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: colors.surface1,
                  borderColor: border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <ViewModeIcon size={18} color={colors.text} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={onShuffle}
            accessibilityRole="button"
            accessibilityLabel={isTurkish ? 'Karışık çal' : 'Shuffle'}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.surface1,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Shuffle size={18} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={() => {
              if (!isScanning) void scanDeviceLibrary();
            }}
            accessibilityRole="button"
            accessibilityLabel={isTurkish ? 'Kitaplığı tara' : 'Refresh library'}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.surface1,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <RefreshCw size={18} color={isScanning ? colors.accent : colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.status}>
        <LibraryStatus />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScroll}
        style={styles.tabsWrap}
      >
        {tabs.map(({ id, label, count, Icon }) => {
          const active = id === tab;
          return (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.tabPill,
                {
                  backgroundColor: active ? colors.text : colors.surface1,
                  borderColor: active ? colors.text : border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Icon
                size={16}
                color={active ? colors.bg : colors.textSecondary}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  { color: active ? colors.bg : colors.text },
                ]}
              >
                {label}
              </Text>
              <View
                style={[
                  styles.countChip,
                  {
                    backgroundColor: active
                      ? 'rgba(0,0,0,0.16)'
                      : colors.bgSurface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCount,
                    { color: active ? colors.bg : colors.textSecondary },
                  ]}
                >
                  {count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View
        style={styles.listContainer}
        onLayout={(e) => {
          const w = e.nativeEvent?.layout?.width;
          if (typeof w === 'number' && w > 0 && w !== listWidth) {
            setListWidth(w);
          }
        }}
      >
        {tab === 'songs' && (
          <SongsTab
            tracks={tracks}
            currentTrackId={currentTrackId}
            viewMode={viewMode}
            cardWidth={cardWidth}
            gridArtSize={gridArtSize}
            cardGap={cardGap}
            cardPadding={cardPadding}
            onMenu={setMenuTrack}
          />
        )}

        {tab === 'albums' && (
          <AlbumsTab
            albums={albums}
            tracks={tracks}
            viewMode={viewMode}
            cardWidth={cardWidth}
            gridArtSize={gridArtSize}
            cardGap={cardGap}
            cardPadding={cardPadding}
            onOpen={(id) => navigation.navigate('AlbumDetail', { albumId: id })}
          />
        )}

        {tab === 'artists' && (
          <ArtistsTab
            artists={artists}
            tracks={tracks}
            onOpen={(id) => navigation.navigate('ArtistDetail', { artistId: id })}
          />
        )}

        {tab === 'favorites' && (
          <SongsTab
            tracks={favorites}
            currentTrackId={currentTrackId}
            viewMode={viewMode}
            cardWidth={cardWidth}
            gridArtSize={gridArtSize}
            cardGap={cardGap}
            cardPadding={cardPadding}
            onMenu={setMenuTrack}
            label={t('favorites')}
          />
        )}
      </View>

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)} />
    </SafeAreaView>
  );
}

function SongsTab({
  tracks,
  currentTrackId,
  viewMode,
  cardWidth,
  gridArtSize,
  cardGap,
  cardPadding,
  onMenu,
  label,
}) {
  const { colors } = useTheme();
  const t = useT();
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';

  if (!tracks.length) {
    return <Empty icon={<Music2 size={28} color={colors.accent} />} title={t('noMusic')} />;
  }

  if (viewMode === 'grid') {
    return (
      <FlashList
        data={tracks}
        key="songs-grid"
        numColumns={2}
        estimatedItemSize={gridArtSize + 84}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.gridContent}
        renderItem={({ item, index }) => {
          const active = currentTrackId === item.id;
          const isLeft = index % 2 === 0;
          return (
            <Pressable
              onPress={() =>
                void playTracks(tracks, index, {
                  kind: 'library',
                  label: label || t('songs'),
                })
              }
              onLongPress={() => onMenu(item)}
              style={({ pressed }) => [
                styles.gridCard,
                {
                  width: cardWidth,
                  padding: cardPadding,
                  marginRight: isLeft ? cardGap / 2 : 0,
                  marginLeft: isLeft ? 0 : cardGap / 2,
                  marginBottom: cardGap,
                  backgroundColor: colors.bgSurface,
                  borderColor: active ? colors.accent : border,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.gridArtWrap,
                  { width: gridArtSize, height: gridArtSize, borderRadius: 14 },
                ]}
              >
                <Artwork uri={item.artworkUri} size={gridArtSize} radius={14} />
                <View style={[styles.gridPlayBtn, { backgroundColor: colors.accent }]}>
                  <Play
                    size={14}
                    color={colors.accentContrast}
                    fill={colors.accentContrast}
                  />
                </View>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.gridTitle, { color: active ? colors.accent : colors.text }]}
              >
                {item.title}
              </Text>
              <Text numberOfLines={1} style={[styles.gridSub, { color: colors.textSecondary }]}>
                {item.artist}
              </Text>
            </Pressable>
          );
        }}
      />
    );
  }

  return (
    <FlashList
      data={tracks}
      key={`songs-${viewMode}`}
      estimatedItemSize={viewMode === 'compact' ? 56 : 70}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      renderItem={({ item, index }) => (
        <TrackRow
          track={item}
          index={viewMode === 'compact' ? index : undefined}
          dense={viewMode === 'compact'}
          active={currentTrackId === item.id}
          onPress={() =>
            void playTracks(tracks, index, {
              kind: 'library',
              label: label || t('songs'),
            })
          }
          onLongPress={() => onMenu(item)}
        />
      )}
    />
  );
}

function AlbumsTab({
  albums,
  tracks,
  viewMode,
  cardWidth,
  gridArtSize,
  cardGap,
  cardPadding,
  onOpen,
}) {
  const { colors } = useTheme();
  const t = useT();
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';

  const tracksByAlbum = useMemo(() => {
    const map = new Map();
    for (const track of tracks) {
      const key = `${track.album}__${track.artist}`;
      const list = map.get(key);
      if (list) list.push(track);
      else map.set(key, [track]);
    }
    return map;
  }, [tracks]);

  if (!albums.length) {
    return <Empty icon={<Disc3 size={28} color={colors.accent} />} title={t('noMusic')} />;
  }

  if (viewMode === 'grid') {
    return (
      <FlashList
        data={albums}
        key="albums-grid"
        numColumns={2}
        estimatedItemSize={gridArtSize + 80}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.gridContent}
        renderItem={({ item, index }) => {
          const albumTracks = tracksByAlbum.get(item.id) || [];
          const isLeft = index % 2 === 0;
          return (
            <Pressable
              onPress={() => onOpen(item.id)}
              style={({ pressed }) => [
                styles.gridCard,
                {
                  width: cardWidth,
                  padding: cardPadding,
                  marginRight: isLeft ? cardGap / 2 : 0,
                  marginLeft: isLeft ? 0 : cardGap / 2,
                  marginBottom: cardGap,
                  backgroundColor: colors.bgSurface,
                  borderColor: border,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.gridArtWrap,
                  { width: gridArtSize, height: gridArtSize, borderRadius: 14 },
                ]}
              >
                <Artwork uri={item.artworkUri} size={gridArtSize} radius={14} />
                {albumTracks.length > 0 ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      void playTracks(albumTracks, 0, {
                        kind: 'album',
                        id: item.id,
                        label: item.title,
                      });
                    }}
                    style={[styles.gridPlayBtn, { backgroundColor: colors.accent }]}
                  >
                    <Play
                      size={14}
                      color={colors.accentContrast}
                      fill={colors.accentContrast}
                    />
                  </Pressable>
                ) : null}
              </View>
              <Text numberOfLines={1} style={[styles.gridTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text numberOfLines={1} style={[styles.gridSub, { color: colors.textSecondary }]}>
                {item.artist} · {item.trackCount}
              </Text>
            </Pressable>
          );
        }}
      />
    );
  }

  const isCompact = viewMode === 'compact';

  return (
    <FlashList
      data={albums}
      key={`albums-${viewMode}`}
      estimatedItemSize={isCompact ? 64 : 82}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      renderItem={({ item }) => {
        const albumTracks = tracksByAlbum.get(item.id) || [];
        return (
          <View
            style={[
              styles.collectionRow,
              isCompact && styles.collectionRowCompact,
            ]}
          >
            <Pressable
              onPress={() => onOpen(item.id)}
              style={({ pressed }) => [
                styles.collectionMain,
                { backgroundColor: pressed ? colors.surface1 : 'transparent' },
              ]}
            >
              <Artwork
                uri={item.artworkUri}
                size={isCompact ? 48 : 62}
                radius={isCompact ? 11 : 14}
              />
              <View style={styles.collectionMeta}>
                <Text numberOfLines={1} style={[styles.collectionTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text numberOfLines={1} style={[styles.collectionSub, { color: colors.textSecondary }]}>
                  {item.artist} · {item.trackCount} {t('tracks')}
                </Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() => {
                if (albumTracks.length) {
                  void playTracks(albumTracks, 0, {
                    kind: 'album',
                    id: item.id,
                    label: item.title,
                  });
                }
              }}
              hitSlop={8}
              style={[styles.rowPlay, { backgroundColor: colors.accentSoft }]}
            >
              <Play size={15} color={colors.accent} fill={colors.accent} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}

function ArtistsTab({ artists, tracks, onOpen }) {
  const { colors } = useTheme();
  const t = useT();

  const tracksByArtist = useMemo(() => {
    const map = new Map();
    for (const track of tracks) {
      const key = track.artist || 'Unknown Artist';
      const list = map.get(key);
      if (list) list.push(track);
      else map.set(key, [track]);
    }
    return map;
  }, [tracks]);

  if (!artists.length) {
    return <Empty icon={<Mic2 size={28} color={colors.accent} />} title={t('noMusic')} />;
  }

  return (
    <FlashList
      data={artists}
      estimatedItemSize={78}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      renderItem={({ item }) => {
        const artistTracks = tracksByArtist.get(item.name) || [];
        return (
          <View style={styles.collectionRow}>
            <Pressable
              onPress={() => onOpen(item.id)}
              style={({ pressed }) => [
                styles.collectionMain,
                { backgroundColor: pressed ? colors.surface1 : 'transparent' },
              ]}
            >
              <Artwork uri={item.artworkUri} size={58} radius={29} />
              <View style={styles.collectionMeta}>
                <Text numberOfLines={1} style={[styles.collectionTitle, { color: colors.text }]}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={[styles.collectionSub, { color: colors.textSecondary }]}>
                  {item.trackCount} {t('tracks')}
                </Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() => {
                if (artistTracks.length) {
                  void playTracks(artistTracks, 0, {
                    kind: 'artist',
                    id: item.id,
                    label: item.name,
                  });
                }
              }}
              hitSlop={8}
              style={[styles.rowPlay, { backgroundColor: colors.accentSoft }]}
            >
              <Play size={15} color={colors.accent} fill={colors.accent} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}

function Empty({ icon, title }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.accentSoft }]}>{icon}</View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: { flex: 1, minWidth: 0 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 },
  brandName: { fontSize: 18, fontWeight: '800', letterSpacing: 2 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { fontSize: 12, marginTop: 3, fontVariant: ['tabular-nums'] },
  headerActions: { flexDirection: 'row', gap: 8, paddingTop: 4 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: { paddingHorizontal: 16, marginBottom: 10 },
  tabsWrap: { flexGrow: 0, marginBottom: 12 },
  tabsScroll: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  tabPill: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabLabel: { fontSize: 14, fontWeight: '700', letterSpacing: -0.2 },
  countChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tabCount: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  listContainer: { flex: 1 },
  listContent: { paddingBottom: 132 },
  gridContent: { paddingHorizontal: 14, paddingBottom: 132 },
  gridCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  gridArtWrap: { position: 'relative', overflow: 'hidden' },
  gridPlayBtn: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: { fontSize: 13, fontWeight: '700', marginTop: 9, letterSpacing: -0.2 },
  gridSub: { fontSize: 11, marginTop: 2 },
  collectionRow: {
    minHeight: 78,
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  collectionRowCompact: { minHeight: 62, paddingVertical: 4 },
  collectionMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  collectionMeta: { flex: 1, minWidth: 0 },
  collectionTitle: { fontSize: 15, fontWeight: '700', letterSpacing: -0.25 },
  collectionSub: { fontSize: 12, marginTop: 2 },
  rowPlay: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
