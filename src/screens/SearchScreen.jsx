import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Search as SearchIcon, Play, X, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';
import { TrackActionsSheet } from '../components/TrackActionsSheet';
import { playTracks } from '../player/controller';
import { useT } from '../i18n/strings';

export function SearchScreen() {
  const { colors } = useTheme();
  const t = useT();
  const navigation = useNavigation();

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const artists = useLibraryStore((s) => s.artists);
  const currentTrackId = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex]?.id : null
  );

  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [menuTrack, setMenuTrack] = useState(null);

  const deferredQ = useDeferredValue(q);
  const query = deferredQ.trim().toLowerCase();

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  const trackResults = useMemo(() => {
    if (!query) return [];
    return tracks.filter(
      (tr) =>
        tr.title.toLowerCase().includes(query) ||
        tr.artist.toLowerCase().includes(query) ||
        tr.album.toLowerCase().includes(query)
    );
  }, [query, tracks]);

  const albumResults = useMemo(() => {
    if (!query) return [];
    return albums.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.artist.toLowerCase().includes(query)
    );
  }, [query, albums]);

  const artistResults = useMemo(() => {
    if (!query) return [];
    return artists.filter((a) => a.name.toLowerCase().includes(query));
  }, [query, artists]);

  const visibleTracks = useMemo(() => {
    if (!query) return [];
    return trackResults.slice(0, filter === 'tracks' ? 80 : 30);
  }, [query, trackResults, filter]);

  const rows = useMemo(() => {
    if (!query) return [];
    const out = [];
    if (filter === 'all' || filter === 'artists') {
      for (const item of artistResults.slice(0, filter === 'artists' ? 40 : 10)) {
        out.push({ type: 'artist', item });
      }
    }
    if (filter === 'all' || filter === 'albums') {
      for (const item of albumResults.slice(0, filter === 'albums' ? 50 : 15)) {
        out.push({ type: 'album', item });
      }
    }
    if (filter === 'all' || filter === 'tracks') {
      visibleTracks.forEach((item, index) => {
        out.push({ type: 'track', item, index });
      });
    }
    return out;
  }, [query, filter, artistResults, albumResults, visibleTracks]);

  const filters = useMemo(
    () => [
      {
        id: 'all',
        label: t('all') ?? t('search'),
        count: artistResults.length + albumResults.length + trackResults.length,
      },
      { id: 'artists', label: t('artists'), count: artistResults.length },
      { id: 'albums', label: t('albums'), count: albumResults.length },
      { id: 'tracks', label: t('songs'), count: trackResults.length },
    ],
    [t, artistResults.length, albumResults.length, trackResults.length]
  );

  const handleClear = useCallback(() => {
    setQ('');
    setFilter('all');
  }, []);

  const showPlayAll = query.length > 0 && visibleTracks.length > 0 && filter !== 'artists' && filter !== 'albums';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('search')}</Text>

        <View
          style={[
            styles.inputWrap,
            {
              backgroundColor: surface,
              borderColor: border,
            },
          ]}
        >
          <SearchIcon size={17} color={muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('search')}
            placeholderTextColor={muted}
            style={[styles.input, { color: colors.text }]}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="never"
            onSubmitEditing={Keyboard.dismiss}
          />
          {q.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={handleClear}
              hitSlop={10}
              style={styles.clearIconBtn}
            >
              <X size={15} color={muted} />
            </Pressable>
          ) : null}
        </View>

        {query.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
            keyboardShouldPersistTaps="handled"
          >
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFilter(f.id)}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.accentSoft || `${accent}22`
                        : surface,
                      borderColor: active ? accent : border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? accent : colors.textSecondary },
                    ]}
                  >
                    {f.label}
                  </Text>
                  <Text
                    style={[
                      styles.chipCount,
                      { color: active ? accent : muted },
                    ]}
                  >
                    {f.count}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {showPlayAll ? (
          <View style={styles.actionRow}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              {t('results') ?? t('search')}
            </Text>

            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                void playTracks(trackResults, 0, {
                  kind: 'search',
                  label: query,
                });
              }}
              style={({ pressed }) => [
                styles.playAll,
                {
                  backgroundColor: accent,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Play size={13} color={accentContrast} fill={accentContrast} />
              <Text style={[styles.playAllText, { color: accentContrast }]}>
                {t('playAll')}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {query.length === 0 ? (
        <View style={styles.idleState}>
          <View style={[styles.idleIcon, { backgroundColor: colors.accentSoft || surface }]}>
            <SearchIcon size={24} color={accent} />
          </View>
          <Text style={[styles.idleTitle, { color: colors.text }]}>
            {t('search')}
          </Text>
          <Text style={[styles.idleSub, { color: colors.textSecondary }]}>
            {tracks.length > 0
              ? `${t('songs')}, ${t('albums')}, ${t('artists')}`
              : t('noMusic')}
          </Text>
        </View>
      ) : (
        <FlashList
          data={rows}
          estimatedItemSize={68}
          getItemType={(row) => row.type}
          keyExtractor={(row) =>
            row.type === 'track'
              ? `t-${row.item.id}`
              : `${row.type}-${row.item.id}`
          }
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('noResults')}
              </Text>
            </View>
          }
          renderItem={({ item: row }) => {
            if (row.type === 'track') {
              const startIndex = Math.max(
                0,
                trackResults.findIndex((tr) => tr.id === row.item.id)
              );
              return (
                <TrackRow
                  track={row.item}
                  active={currentTrackId === row.item.id}
                  onPress={() => {
                    Keyboard.dismiss();
                    void playTracks(trackResults, startIndex, {
                      kind: 'search',
                      label: query,
                    });
                  }}
                  onLongPress={() => setMenuTrack(row.item)}
                />
              );
            }

            const isArtist = row.type === 'artist';
            return (
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  navigation.navigate(
                    isArtist ? 'ArtistDetail' : 'AlbumDetail',
                    isArtist ? { artistId: row.item.id } : { albumId: row.item.id }
                  );
                }}
                style={({ pressed }) => [
                  styles.resultRow,
                  {
                    backgroundColor: pressed ? surface : 'transparent',
                    borderBottomColor: border,
                  },
                ]}
              >
                <Artwork
                  uri={row.item.artworkUri}
                  size={48}
                  radius={isArtist ? 24 : 10}
                />
                <View style={styles.meta}>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowTitle, { color: colors.text }]}
                  >
                    {isArtist ? row.item.name : row.item.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowSub, { color: colors.textSecondary }]}
                  >
                    {isArtist
                      ? `${t('artists')} · ${row.item.trackCount} ${t('tracks')}`
                      : `${row.item.artist} · ${row.item.trackCount} ${t('tracks')}`}
                  </Text>
                </View>
                <ChevronRight size={16} color={muted} />
              </Pressable>
            );
          }}
        />
      )}

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  inputWrap: {
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    height: '100%',
    paddingVertical: 0,
  },
  clearIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipCount: {
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  playAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  playAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  idleState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 96,
    gap: 8,
  },
  idleIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  idleTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  idleSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 132,
  },
  resultRow: {
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.15,
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  empty: {
    padding: 36,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
