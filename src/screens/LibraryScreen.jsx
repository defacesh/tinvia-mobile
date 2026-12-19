
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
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
  Headphones,
  Sparkles,
  Search,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';
import { scanDeviceLibrary } from '../library/scanner';
import { playTracks } from '../player/controller';
import { TrackActionsSheet } from '../components/TrackActionsSheet';
import { LibraryStatus } from '../components/LibraryStatus';
import { useT } from '../i18n/strings';
import { useSettingsStore } from '../store/settingsStore';

export function LibraryScreen() {
  const { colors } = useTheme();
  const t = useT();
  const navigation = useNavigation();

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const artists = useLibraryStore((s) => s.artists);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const likedIds = useLibraryStore((s) => s.likedIds);

  const currentTrack = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex] : null
  );

  const [tab, setTab] = useState('songs');
  const [menuTrack, setMenuTrack] = useState(null);

  const viewMode = useSettingsStore((s) => s.libraryViewMode);
  const setViewMode = useSettingsStore(
    (s) => s.setLibraryViewMode
  );

  const favorites = useMemo(
    () => tracks.filter((track) => likedIds[track.id]),
    [tracks, likedIds]
  );

  const isTurkish =
    useSettingsStore((s) => s.language) === 'tr';

  const tabs = [
    {
      id: 'songs',
      label: t('songs'),
      count: tracks.length,
      icon: <Music2 size={15} />,
    },
    {
      id: 'albums',
      label: t('albums'),
      count: albums.length,
      icon: <Disc3 size={15} />,
    },
    {
      id: 'artists',
      label: t('artists'),
      count: artists.length,
      icon: <Mic2 size={15} />,
    },
    {
      id: 'favorites',
      label: t('favorites'),
      count: favorites.length,
      icon: <Heart size={15} />,
    },
  ];

  const onShuffle = () => {
    if (!tracks.length) return;

    usePlayerStore.getState().setShuffle(true);

    void playTracks(
      tracks,
      Math.floor(Math.random() * tracks.length),
      {
        kind: 'library',
        label: t('songs'),
      }
    );
  };

  const cycleViewMode = () => {
    setViewMode(
      viewMode === 'list'
        ? 'compact'
        : viewMode === 'compact'
          ? 'grid'
          : 'list'
    );
  };

  const activeTab = tabs.find((item) => item.id === tab);

  return (
    <SafeAreaView
      style={[
        styles.root,
        { backgroundColor: colors.bg },
      ]}
      edges={['top']}
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.headerText}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandIcon,
                { backgroundColor: colors.accent },
              ]}
            >
              <Headphones
                size={15}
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
              size={13}
              color={colors.accent}
            />
          </View>

          <Text
            style={[
              styles.title,
              { color: colors.text },
            ]}
          >
            {t('library')}
          </Text>

          <Text
            style={[
              styles.subtitle,
              { color: colors.textSecondary },
            ]}
          >
            {tracks.length} {t('tracks')} · {albums.length}{' '}
            {t('albums')}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={cycleViewMode}
            accessibilityRole="button"
            accessibilityLabel={
              isTurkish ? 'Görünümü değiştir' : 'Change view'
            }
            style={[
              styles.iconButton,
              {
                backgroundColor: colors.surface1,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            {viewMode === 'list' ? (
              <List size={19} color={colors.text} />
            ) : viewMode === 'compact' ? (
              <Rows3 size={19} color={colors.text} />
            ) : (
              <LayoutGrid size={19} color={colors.text} />
            )}
          </Pressable>

          <Pressable
            onPress={onShuffle}
            accessibilityRole="button"
            accessibilityLabel={
              isTurkish ? 'Karışık çal' : 'Shuffle'
            }
            style={[
              styles.iconButton,
              {
                backgroundColor: colors.surface1,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <Shuffle size={19} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={() => {
              if (!isScanning) {
                void scanDeviceLibrary();
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={
              isTurkish ? 'Kitaplığı tara' : 'Refresh library'
            }
            style={[
              styles.iconButton,
              {
                backgroundColor: colors.surface1,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <RefreshCw
              size={19}
              color={
                isScanning ? colors.accent : colors.text
              }
            />
          </Pressable>
        </View>
      </View>

      {/* LIBRARY STATUS */}

      <View style={styles.status}>
        <LibraryStatus />
      </View>

      {/* TABS */}

      <View style={styles.tabsHeader}>
        <Text
          style={[
            styles.tabsTitle,
            { color: colors.text },
          ]}
        >
          {isTurkish ? 'Koleksiyonun' : 'Your collection'}
        </Text>

        <Text
          style={[
            styles.tabsSubtitle,
            { color: colors.textTertiary },
          ]}
        >
          {isTurkish ? 'Göz at' : 'Browse'}
        </Text>
      </View>

      <View style={styles.tabsContainer}>
        {tabs.map((item) => {
          const active = item.id === tab;

          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.tabButton,
                {
                  backgroundColor: active
                    ? colors.accentSoft
                    : colors.surface1,
                  borderColor: active
                    ? colors.accent
                    : colors.borderSubtle,
                },
              ]}
            >
              <View
                style={{
                  color: active
                    ? colors.accent
                    : colors.textSecondary,
                }}
              >
                {React.cloneElement(item.icon, {
                  color: active
                    ? colors.accent
                    : colors.textSecondary,
                })}
              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: active
                      ? colors.accent
                      : colors.textSecondary,
                  },
                ]}
              >
                {item.label}
              </Text>

              <Text
                style={[
                  styles.tabCount,
                  {
                    color: active
                      ? colors.accent
                      : colors.textTertiary,
                  },
                ]}
              >
                {item.count}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* CONTENT HEADER */}

      <View style={styles.contentHeader}>
        <View>
          <Text
            style={[
              styles.contentTitle,
              { color: colors.text },
            ]}
          >
            {activeTab?.label}
          </Text>

          <Text
            style={[
              styles.contentSubtitle,
              { color: colors.textSecondary },
            ]}
          >
            {activeTab?.count}{' '}
            {isTurkish ? 'öğe' : 'items'}
          </Text>
        </View>

        {tab === 'songs' || tab === 'favorites' ? (
          <View
            style={[
              styles.viewBadge,
              { backgroundColor: colors.surface1 },
            ]}
          >
            {viewMode === 'grid' ? (
              <LayoutGrid
                size={14}
                color={colors.textSecondary}
              />
            ) : viewMode === 'compact' ? (
              <Rows3
                size={14}
                color={colors.textSecondary}
              />
            ) : (
              <List
                size={14}
                color={colors.textSecondary}
              />
            )}

            <Text
              style={[
                styles.viewBadgeText,
                { color: colors.textSecondary },
              ]}
            >
              {viewMode === 'grid'
                ? isTurkish
                  ? 'Izgara'
                  : 'Grid'
                : viewMode === 'compact'
                  ? isTurkish
                    ? 'Kompakt'
                    : 'Compact'
                  : isTurkish
                    ? 'Liste'
                    : 'List'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* TABS CONTENT */}

      <View style={styles.listContainer}>
        {tab === 'songs' && (
          <SongsTab
            tracks={tracks}
            currentTrackId={currentTrack?.id}
            viewMode={viewMode}
            onMenu={setMenuTrack}
          />
        )}

        {tab === 'albums' && (
          <AlbumsTab
            albums={albums}
            tracks={tracks}
            onOpen={(id) =>
              navigation.navigate('AlbumDetail', {
                albumId: id,
              })
            }
          />
        )}

        {tab === 'artists' && (
          <ArtistsTab
            artists={artists}
            tracks={tracks}
            onOpen={(id) =>
              navigation.navigate('ArtistDetail', {
                artistId: id,
              })
            }
          />
        )}

        {tab === 'favorites' && (
          <SongsTab
            tracks={favorites}
            currentTrackId={currentTrack?.id}
            viewMode={viewMode}
            onMenu={setMenuTrack}
            label={t('favorites')}
          />
        )}
      </View>

      <TrackActionsSheet
        track={menuTrack}
        onClose={() => setMenuTrack(null)}
      />
    </SafeAreaView>
  );
}

/* SONGS TAB */

function SongsTab({
  tracks,
  currentTrackId,
  viewMode,
  onMenu,
  label,
}) {
  const { colors } = useTheme();
  const t = useT();

  if (!tracks.length) {
    return (
      <Empty
        icon={<Music2 size={30} color={colors.accent} />}
        title={t('noMusic')}
        subtitle=" "
      />
    );
  }

  if (viewMode === 'grid') {
    return (
      <FlashList
        data={tracks}
        key="grid"
        numColumns={2}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() =>
              void playTracks(
                tracks,
                index,
                {
                  kind: 'library',
                  label: label || t('songs'),
                }
              )
            }
            onLongPress={() => onMenu(item)}
            style={({ pressed }) => [
              styles.gridItem,
              {
                backgroundColor: pressed
                  ? colors.surface1
                  : colors.bgSurface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.gridArtwork}>
              <Artwork
                uri={item.artworkUri}
                size={145}
                radius={17}
              />

              <View
                style={[
                  styles.gridPlay,
                  { backgroundColor: colors.accent },
                ]}
              >
                <Play
                  size={14}
                  color={colors.accentContrast}
                  fill={colors.accentContrast}
                />
              </View>
            </View>

            <Text
              numberOfLines={1}
              style={[
                styles.gridTitle,
                {
                  color:
                    currentTrackId === item.id
                      ? colors.accent
                      : colors.text,
                },
              ]}
            >
              {item.title}
            </Text>

            <Text
              numberOfLines={1}
              style={[
                styles.gridSub,
                { color: colors.textSecondary },
              ]}
            >
              {item.artist}
            </Text>
          </Pressable>
        )}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingBottom: 130,
        }}
      />
    );
  }

  return (
    <FlashList
      data={tracks}
      key={viewMode}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <TrackRow
          track={item}
          index={
            viewMode === 'compact' ? index : undefined
          }
          active={currentTrackId === item.id}
          onPress={() =>
            void playTracks(
              tracks,
              index,
              {
                kind: 'library',
                label: label || t('songs'),
              }
            )
          }
          onLongPress={() => onMenu(item)}
        />
      )}
      contentContainerStyle={{
        paddingBottom: 130,
      }}
    />
  );
}

/* ALBUMS TAB */

function AlbumsTab({ albums, tracks, onOpen }) {
  const { colors } = useTheme();
  const t = useT();

  const tracksByAlbum = useMemo(() => {
    const map = new Map();

    for (const track of tracks) {
      const key = `${track.album}__${track.artist}`;
      const list = map.get(key);

      if (list) {
        list.push(track);
      } else {
        map.set(key, [track]);
      }
    }

    return map;
  }, [tracks]);

  if (!albums.length) {
    return (
      <Empty
        icon={<Disc3 size={30} color={colors.accent} />}
        title={t('noMusic')}
        subtitle=" "
      />
    );
  }

  return (
    <FlashList
      data={albums}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const albumTracks =
          tracksByAlbum.get(item.id) || [];

        return (
          <Pressable
            onPress={() => onOpen(item.id)}
            style={({ pressed }) => [
              styles.collectionRow,
              {
                backgroundColor: pressed
                  ? colors.surface1
                  : 'transparent',
              },
            ]}
          >
            <Artwork
              uri={item.artworkUri}
              size={64}
              radius={15}
            />

            <View style={styles.collectionMeta}>
              <Text
                numberOfLines={1}
                style={[
                  styles.collectionTitle,
                  { color: colors.text },
                ]}
              >
                {item.title}
              </Text>

              <Text
                numberOfLines={1}
                style={[
                  styles.collectionSub,
                  { color: colors.textSecondary },
                ]}
              >
                {item.artist} · {item.trackCount} {t('tracks')}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (albumTracks.length) {
                  void playTracks(
                    albumTracks,
                    0,
                    {
                      kind: 'album',
                      id: item.id,
                      label: item.title,
                    }
                  );
                }
              }}
              hitSlop={8}
              style={[
                styles.rowPlay,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Play
                size={16}
                color={colors.accent}
                fill={colors.accent}
              />
            </Pressable>
          </Pressable>
        );
      }}
      contentContainerStyle={{
        paddingBottom: 130,
      }}
    />
  );
}

/* ARTISTS TAB */

function ArtistsTab({ artists, tracks, onOpen }) {
  const { colors } = useTheme();
  const t = useT();

  const tracksByArtist = useMemo(() => {
    const map = new Map();

    for (const track of tracks) {
      const key = track.artist || 'Unknown Artist';
      const list = map.get(key);

      if (list) {
        list.push(track);
      } else {
        map.set(key, [track]);
      }
    }

    return map;
  }, [tracks]);

  if (!artists.length) {
    return (
      <Empty
        icon={<Mic2 size={30} color={colors.accent} />}
        title={t('noMusic')}
        subtitle=" "
      />
    );
  }

  return (
    <FlashList
      data={artists}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const artistTracks =
          tracksByArtist.get(item.name) || [];

        return (
          <Pressable
            onPress={() => onOpen(item.id)}
            style={({ pressed }) => [
              styles.collectionRow,
              {
                backgroundColor: pressed
                  ? colors.surface1
                  : 'transparent',
              },
            ]}
          >
            <Artwork
              uri={item.artworkUri}
              size={64}
              radius={32}
            />

            <View style={styles.collectionMeta}>
              <Text
                numberOfLines={1}
                style={[
                  styles.collectionTitle,
                  { color: colors.text },
                ]}
              >
                {item.name}
              </Text>

              <Text
                numberOfLines={1}
                style={[
                  styles.collectionSub,
                  { color: colors.textSecondary },
                ]}
              >
                {item.trackCount} {t('tracks')}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (artistTracks.length) {
                  void playTracks(
                    artistTracks,
                    0,
                    {
                      kind: 'artist',
                      id: item.id,
                      label: item.name,
                    }
                  );
                }
              }}
              hitSlop={8}
              style={[
                styles.rowPlay,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Play
                size={16}
                color={colors.accent}
                fill={colors.accent}
              />
            </Pressable>
          </Pressable>
        );
      }}
      contentContainerStyle={{
        paddingBottom: 130,
      }}
    />
  );
}

/* EMPTY STATE */

function Empty({ icon, title, subtitle }) {
  const { colors } = useTheme();

  return (
    <View style={styles.empty}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.accentSoft },
        ]}
      >
        {icon}
      </View>

      <Text
        style={[
          styles.emptyTitle,
          { color: colors.text },
        ]}
      >
        {title}
      </Text>

      {subtitle && subtitle.trim() ? (
        <Text
          style={[
            styles.emptySubtitle,
            { color: colors.textSecondary },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerText: {
    flex: 1,
    minWidth: 0,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 13,
  },

  brandIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandName: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
  },

  title: {
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 12,
    marginTop: 5,
  },

  headerActions: {
    flexDirection: 'row',
    gap: 7,
    marginLeft: 10,
  },

  iconButton: {
    width: 39,
    height: 39,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  status: {
    paddingHorizontal: 18,
    marginBottom: 16,
  },

  tabsHeader: {
    paddingHorizontal: 18,
    marginBottom: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  tabsTitle: {
    fontSize: 17,
    fontWeight: '800',
  },

  tabsSubtitle: {
    fontSize: 11,
    fontWeight: '600',
  },

  tabsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingHorizontal: 18,
    paddingBottom: 17,
  },

  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },

  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },

  tabCount: {
    fontSize: 10,
    fontWeight: '700',
  },

  contentHeader: {
    marginHorizontal: 18,
    marginBottom: 9,
    paddingTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  contentTitle: {
    fontSize: 16,
    fontWeight: '800',
  },

  contentSubtitle: {
    fontSize: 11,
    marginTop: 3,
  },

  viewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },

  viewBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  listContainer: {
    flex: 1,
  },

  collectionRow: {
    minHeight: 84,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderRadius: 14,
  },

  collectionMeta: {
    flex: 1,
    minWidth: 0,
  },

  collectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },

  collectionSub: {
    fontSize: 11,
    marginTop: 5,
  },

  rowPlay: {
    width: 37,
    height: 37,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  gridItem: {
    flex: 1,
    margin: 6,
    padding: 10,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'flex-start',
  },

  gridArtwork: {
    position: 'relative',
  },

  gridPlay: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 31,
    height: 31,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  gridTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 11,
  },

  gridSub: {
    fontSize: 11,
    marginTop: 4,
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptySubtitle: {
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
});

