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
    const currentTrack = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const [menuTrack, setMenuTrack] = useState(null);
    const artistTracks = useMemo(() => tracks.filter((tr) => (tr.artist || 'Unknown Artist') === artistId), [tracks, artistId]);
    const artistAlbums = useMemo(() => albums.filter((a) => a.artist === artistId), [albums, artistId]);
    const play = (index = 0, shuffle = false) => {
        if (artistTracks.length === 0)
            return;
        if (shuffle) {
            usePlayerStore.getState().setShuffle(true);
            void playTracks(artistTracks, Math.floor(Math.random() * artistTracks.length), { kind: 'artist', id: artistId, label: artistId });
        }
        else {
            void playTracks(artistTracks, index, { kind: 'artist', id: artistId, label: artistId });
        }
    };
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10} style={styles.iconBtn}><ChevronLeft size={24} color={colors.text}/></Pressable>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>{t('artists')}</Text>
        <View style={styles.iconBtn}/>
      </View>

      <View style={styles.hero}>
        <Artwork uri={artist?.artworkUri} size={130} radius={65}/>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{artist?.name ?? 'Artist'}</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {artistAlbums.length} {t('albums')} · {artistTracks.length} {t('tracks')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => play(0)} style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
          <Play size={18} color={colors.accentContrast}/>
          <Text style={[styles.primaryText, { color: colors.accentContrast }]}>{t('playAll')}</Text>
        </Pressable>
        <Pressable onPress={() => play(0, true)} style={[styles.secondaryBtn, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle }]}>
          <Shuffle size={18} color={colors.text}/>
          <Text style={[styles.secondaryText, { color: colors.text }]}>{t('shuffle')}</Text>
        </Pressable>
      </View>

      {artistAlbums.length > 0 && (<View style={styles.albumsBlock}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('albums')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.albumRow}>
            {artistAlbums.map((a) => (<Pressable key={a.id} onPress={() => onOpenAlbum(a.id)} style={styles.albumCard}>
                <Artwork uri={a.artworkUri} size={92} radius={14}/>
                <Text numberOfLines={1} style={[styles.albumTitle, { color: colors.text }]}>{a.title}</Text>
                <Text style={[styles.albumSub, { color: colors.textSecondary }]}>{a.trackCount} {t('tracks')}</Text>
              </Pressable>))}
          </ScrollView>
        </View>)}

      <Text style={[styles.sectionTitle, styles.songsTitle, { color: colors.text }]}>{t('songs')}</Text>
      <FlashList data={artistTracks} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingBottom: 40 }} renderItem={({ item, index }) => (<TrackRow track={item} index={index} active={currentTrack?.id === item.id} onPress={() => play(index)} onLongPress={() => setMenuTrack(item)}/>)}/>

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)}/>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { height: 48, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerTitle: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
    iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    hero: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 4, paddingBottom: 14 },
    title: { fontSize: 22, fontWeight: '700', marginTop: 14, textAlign: 'center' },
    sub: { fontSize: 13, marginTop: 6, textAlign: 'center' },
    actions: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingBottom: 14 },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999 },
    primaryText: { fontSize: 14, fontWeight: '700' },
    secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 999, borderWidth: 1 },
    secondaryText: { fontSize: 14, fontWeight: '600' },
    albumsBlock: { paddingBottom: 8 },
    sectionTitle: { fontSize: 16, fontWeight: '700', paddingHorizontal: 16, marginBottom: 8 },
    songsTitle: { marginTop: 6 },
    albumRow: { paddingHorizontal: 16, gap: 12 },
    albumCard: { width: 92 },
    albumTitle: { fontSize: 12, fontWeight: '600', marginTop: 7 },
    albumSub: { fontSize: 11, marginTop: 2 },
    empty: { padding: 32, alignItems: 'center' },
});
