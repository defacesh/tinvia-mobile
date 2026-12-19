import React, { useDeferredValue, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Search as SearchIcon, Play, X } from 'lucide-react-native';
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
    const currentTrack = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const [q, setQ] = useState('');
    const [filter, setFilter] = useState('all');
    const [menuTrack, setMenuTrack] = useState(null);
    const deferredQ = useDeferredValue(q);
  const query = deferredQ.trim().toLowerCase();
    const trackResults = useMemo(() => {
        if (!query)
            return tracks.slice(0, 50);
        return tracks.filter((tr) => tr.title.toLowerCase().includes(query) ||
            tr.artist.toLowerCase().includes(query) ||
            tr.album.toLowerCase().includes(query));
    }, [query, tracks]);
    const albumResults = useMemo(() => {
        if (!query)
            return [];
        return albums.filter((a) => a.title.toLowerCase().includes(query) || a.artist.toLowerCase().includes(query));
    }, [query, albums]);
    const artistResults = useMemo(() => {
        if (!query)
            return [];
        return artists.filter((a) => a.name.toLowerCase().includes(query));
    }, [query, artists]);
    const rows = useMemo(() => {
        const out = [];
        if (filter === 'all' || filter === 'artists') {
            for (const item of artistResults.slice(0, 20))
                out.push({ type: 'artist', item });
        }
        if (filter === 'all' || filter === 'albums') {
            for (const item of albumResults.slice(0, 30))
                out.push({ type: 'album', item });
        }
        if (filter === 'all' || filter === 'tracks') {
            trackResults.slice(0, 100).forEach((item, index) => out.push({ type: 'track', item, index }));
        }
        return out;
    }, [filter, artistResults, albumResults, trackResults]);
    const filters = [
        { id: 'all', label: t('search'), count: artistResults.length + albumResults.length + trackResults.length },
        { id: 'artists', label: t('artists'), count: artistResults.length },
        { id: 'albums', label: t('albums'), count: albumResults.length },
        { id: 'tracks', label: t('songs'), count: trackResults.length },
    ];
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('search')}</Text>
        <View style={[styles.inputWrap, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle }]}>
          <SearchIcon size={17} color={colors.textTertiary}/>
          <TextInput value={q} onChangeText={setQ} placeholder={t('search')} placeholderTextColor={colors.textTertiary} style={[styles.input, { color: colors.text }]} autoCorrect={false} returnKeyType="search"/>
          {q.length > 0 && (<Pressable onPress={() => setQ('')} hitSlop={8}>
              <X size={16} color={colors.textTertiary}/>
            </Pressable>)}
        </View>
        <View style={styles.filterRow}>
          {filters.map((f) => {
            const active = filter === f.id;
            return (<Pressable key={f.id} onPress={() => setFilter(f.id)} style={[styles.chip, { backgroundColor: active ? colors.accentSoft : colors.surface1, borderColor: active ? colors.accent : colors.borderSubtle }]}>
                <Text style={[styles.chipText, { color: active ? colors.accent : colors.textSecondary }]}>{f.label}</Text>
                <Text style={[styles.chipCount, { color: active ? colors.accent : colors.textTertiary }]}>{f.count}</Text>
              </Pressable>);
        })}
        </View>
        {trackResults.length > 0 && (<Pressable onPress={() => void playTracks(trackResults, 0, { kind: 'search', label: query || t('search') })} style={[styles.playAll, { backgroundColor: colors.accent }]}>
            <Play size={16} color={colors.accentContrast}/>
            <Text style={[styles.playAllText, { color: colors.accentContrast }]}>{t('playAll')}</Text>
          </Pressable>)}
      </View>

      <FlashList data={rows} keyExtractor={(row) => row.type === 'track' ? `t-${row.item.id}` : `${row.type}-${row.item.id}`} contentContainerStyle={{ paddingBottom: 120 }} ListEmptyComponent={<View style={styles.empty}>
            <Text style={{ color: colors.textSecondary }}>{query ? t('noResults') : (tracks.length ? t('recentlyAdded') : t('noMusic'))}</Text>
          </View>} renderItem={({ item: row }) => {
            if (row.type === 'track') {
                return (<TrackRow track={row.item} active={currentTrack?.id === row.item.id} onPress={() => void playTracks(trackResults, row.index, { kind: 'search', label: query || t('search') })} onLongPress={() => setMenuTrack(row.item)}/>);
            }
            const isArtist = row.type === 'artist';
            return (<Pressable onPress={() => navigation.navigate(isArtist ? 'ArtistDetail' : 'AlbumDetail', isArtist ? { artistId: row.item.id } : { albumId: row.item.id })} style={({ pressed }) => [styles.resultRow, { backgroundColor: pressed ? colors.surface1 : 'transparent' }]}>
              <Artwork uri={row.item.artworkUri} size={48} radius={isArtist ? 24 : 10}/>
              <View style={styles.meta}>
                <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>{isArtist ? row.item.name : row.item.title}</Text>
                <Text numberOfLines={1} style={[styles.rowSub, { color: colors.textSecondary }]}>
                  {isArtist ? `${row.item.trackCount} ${t('tracks')}` : `${row.item.artist} · ${row.item.trackCount} ${t('tracks')}`}
                </Text>
              </View>
              <Text style={[styles.rowKind, { color: colors.textTertiary }]}>{isArtist ? t('artists') : t('albums')}</Text>
            </Pressable>);
        }}/>

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)}/>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 10 },
    title: { fontSize: 30, fontWeight: '700' },
    inputWrap: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: { flex: 1, fontSize: 15, height: '100%' },
    filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
    chipText: { fontSize: 12, fontWeight: '600' },
    chipCount: { fontSize: 11, fontVariant: ['tabular-nums'] },
    playAll: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
    playAllText: { fontSize: 13, fontWeight: '700' },
    resultRow: { minHeight: 68, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
    meta: { flex: 1, minWidth: 0 },
    rowTitle: { fontSize: 15, fontWeight: '600' },
    rowSub: { fontSize: 12, marginTop: 3 },
    rowKind: { fontSize: 11 },
    empty: { padding: 24, alignItems: 'center' },
});
