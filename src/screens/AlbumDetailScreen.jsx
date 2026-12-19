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
import { useT } from '../i18n/strings';
export function AlbumDetailScreen({ albumId, onBack }) {
    const { colors } = useTheme();
    const t = useT();
    const album = useLibraryStore((s) => s.albums.find((a) => a.id === albumId));
    const tracks = useLibraryStore((s) => s.tracks);
    const currentTrack = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const [menuTrack, setMenuTrack] = useState(null);
    const albumTracks = useMemo(() => tracks
        .filter((tr) => `${tr.album}__${tr.artist}` === albumId)
        .sort((a, b) => (a.trackNumber ?? 0) - (b.trackNumber ?? 0) || a.title.localeCompare(b.title)), [tracks, albumId]);
    const play = (index = 0, shuffle = false) => {
        if (albumTracks.length === 0)
            return;
        if (shuffle) {
            usePlayerStore.getState().setShuffle(true);
            void playTracks(albumTracks, Math.floor(Math.random() * albumTracks.length), { kind: 'album', id: albumId, label: album?.title ?? 'Album' });
        }
        else {
            void playTracks(albumTracks, index, { kind: 'album', id: albumId, label: album?.title ?? 'Album' });
        }
    };
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10} style={styles.iconBtn}><ChevronLeft size={24} color={colors.text}/></Pressable>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>{t('albums')}</Text>
        <View style={styles.iconBtn}/>
      </View>

      <View style={styles.hero}>
        <Artwork uri={album?.artworkUri} size={180} radius={20}/>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{album?.title ?? 'Album'}</Text>
        <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>
          {album?.artist ?? 'Unknown Artist'}{album?.year ? ` · ${album.year}` : ''} · {albumTracks.length} {t('tracks')}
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

      <FlashList data={albumTracks} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingBottom: 40 }} renderItem={({ item, index }) => (<TrackRow track={item} index={index} active={currentTrack?.id === item.id} onPress={() => play(index)} onLongPress={() => setMenuTrack(item)}/>)}/>

      <TrackActionsSheet track={menuTrack} onClose={() => setMenuTrack(null)}/>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { height: 48, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerTitle: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
    iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    hero: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 4, paddingBottom: 14 },
    title: { fontSize: 22, fontWeight: '700', marginTop: 16, textAlign: 'center' },
    sub: { fontSize: 13, marginTop: 6, textAlign: 'center' },
    actions: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingBottom: 14 },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999 },
    primaryText: { fontSize: 14, fontWeight: '700' },
    secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 999, borderWidth: 1 },
    secondaryText: { fontSize: 14, fontWeight: '600' },
    empty: { padding: 32, alignItems: 'center' },
});
