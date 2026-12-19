import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { ChevronLeft, Play, Pencil, Trash2, Check, X, ListMusic } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { playTracks } from '../player/controller';
import { useT } from '../i18n/strings';
export function PlaylistDetailScreen({ playlistId, onBack }) {
    const { colors } = useTheme();
    const t = useT();
    const playlist = usePlaylistStore((s) => s.playlists.find((p) => p.id === playlistId));
    const rename = usePlaylistStore((s) => s.rename);
    const remove = usePlaylistStore((s) => s.remove);
    const removeTrack = usePlaylistStore((s) => s.removeTrack);
    const tracks = useLibraryStore((s) => s.tracks);
    const currentTrack = usePlayerStore((s) => (s.currentIndex >= 0 ? s.queue[s.currentIndex] : null));
    const [editing, setEditing] = useState(false);
    const [draftName, setDraftName] = useState(playlist?.name ?? '');
    const trackById = useMemo(() => new Map(tracks.map((tr) => [tr.id, tr])), [tracks]);
    const playlistTracks = useMemo(() => (playlist?.trackIds ?? []).map((id) => trackById.get(id)).filter(Boolean), [playlist, trackById]);
    if (!playlist) {
        return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.iconBtn}><ChevronLeft size={24} color={colors.text}/></Pressable>
        </View>
        <View style={styles.empty}><Text style={{ color: colors.textSecondary }}>{t('playlistNotFound')}</Text></View>
      </SafeAreaView>);
    }
    const commitRename = () => {
        const n = draftName.trim();
        if (n)
            rename(playlist.id, n);
        setEditing(false);
    };
    const confirmDelete = () => {
        Alert.alert(playlist.name, t('remove') + '?', [
            { text: 'Cancel', style: 'cancel' },
            { text: t('remove'), style: 'destructive', onPress: () => { remove(playlist.id); onBack(); } },
        ]);
    };
    const onPlay = (index = 0) => {
        if (playlistTracks.length === 0)
            return;
        void playTracks(playlistTracks, index, { kind: 'playlist', id: playlist.id, label: playlist.name });
    };
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={10} style={styles.iconBtn}><ChevronLeft size={24} color={colors.text}/></Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('changeCover')}
          onPress={() => { void (async () => { const uri = await pickAndStorePlaylistCover(playlist.id).catch(() => null); if (uri) setCover(playlist.id, uri); })(); }}
          onLongPress={() => Alert.alert(t('removeCover'), playlist.name, [
            { text: 'Cancel', style: 'cancel' },
            { text: t('removeCover'), style: 'destructive', onPress: () => { removeStoredPlaylistCover(playlist.id, playlist.coverUri); setCover(playlist.id, null); } },
          ])}
          style={styles.coverBtn}
        >
          <Artwork uri={playlist.coverUri} size={40} radius={10}/>
        </Pressable>
        <View style={styles.headerMeta}>
          {editing ? (<View style={styles.editRow}>
              <TextInput value={draftName} onChangeText={setDraftName} autoFocus onSubmitEditing={commitRename} style={[styles.editInput, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle, color: colors.text }]}/>
              <Pressable onPress={commitRename} hitSlop={8} style={styles.iconBtn}><Check size={18} color={colors.accent}/></Pressable>
              <Pressable onPress={() => setEditing(false)} hitSlop={8} style={styles.iconBtn}><X size={18} color={colors.textSecondary}/></Pressable>
            </View>) : (<>
              <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{playlist.name}</Text>
              <Text style={[styles.sub, { color: colors.textSecondary }]}>{playlistTracks.length} {t('tracks')}</Text>
            </>)}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit" onPress={() => { setDraftName(playlist.name); setEditing(true); }} hitSlop={8} style={styles.iconBtn}><Pencil size={17} color={colors.textSecondary}/></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Delete" onPress={confirmDelete} hitSlop={8} style={styles.iconBtn}><Trash2 size={17} color={colors.textSecondary}/></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Play" onPress={() => onPlay(0)} hitSlop={8} style={[styles.playBtn, { backgroundColor: colors.accent }]}><Play size={18} color={colors.accentContrast}/></Pressable>
      </View>

      <FlashList data={playlistTracks} keyExtractor={(item, index) => `${item.id}-${index}`} contentContainerStyle={{ paddingBottom: 60 }} ListEmptyComponent={<View style={styles.empty}>
            <ListMusic size={26} color={colors.textTertiary}/>
            <Text style={{ color: colors.textSecondary, marginTop: 10 }}>{t('playlistEmpty')}</Text>
          </View>} renderItem={({ item, index }) => (<TrackRow track={item} active={currentTrack?.id === item.id} onPress={() => onPlay(index)} onLongPress={() => Alert.alert(item.title, t('remove') + '?', [
                { text: 'Cancel', style: 'cancel' },
                { text: t('remove'), style: 'destructive', onPress: () => removeTrack(playlist.id, item.id) },
            ])}/>)}/>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 2 },
    headerMeta: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
    title: { fontSize: 20, fontWeight: '700' },
    sub: { fontSize: 12, marginTop: 3 },
    iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  coverBtn: { marginRight: 2 },
    playBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
    editRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    editInput: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, fontSize: 15 },
    empty: { padding: 32, alignItems: 'center' },
});
