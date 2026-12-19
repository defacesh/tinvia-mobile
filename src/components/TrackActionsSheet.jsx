import React, { useMemo, useState } from 'react';
import { Modal, View, Text, Pressable, StyleSheet, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { X, ListPlus, ListEnd, Heart, Plus, ChevronRight, Check } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { playNextInQueue, addToQueue } from '../player/controller';
import { useT } from '../i18n/strings';
export function TrackActionsSheet({ track, onClose }) {
    const { colors } = useTheme();
    const t = useT();
    const likedIds = useLibraryStore((s) => s.likedIds);
    const toggleLike = useLibraryStore((s) => s.toggleLike);
    const playlists = usePlaylistStore((s) => s.playlists);
    const createPlaylist = usePlaylistStore((s) => s.create);
    const addTracks = usePlaylistStore((s) => s.addTracks);
    const [mode, setMode] = useState('actions');
    const [newName, setNewName] = useState('');
    const [addedTo, setAddedTo] = useState(null);
    const liked = track ? !!likedIds[track.id] : false;
    const visible = !!track;
    const close = () => {
        setMode('actions');
        setNewName('');
        setAddedTo(null);
        onClose();
    };
    const playlistRows = useMemo(() => playlists, [playlists]);
    const addToPlaylist = (playlistId, name) => {
        if (!track)
            return;
        addTracks(playlistId, [track.id]);
        setAddedTo(name);
    };
    const onCreate = () => {
        if (!track)
            return;
        const name = newName.trim();
        if (!name)
            return;
        const playlist = createPlaylist(name);
        addTracks(playlist.id, [track.id]);
        setNewName('');
        setAddedTo(playlist.name);
    };
    return (<Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.bgSurface, borderColor: colors.border }]} onPress={() => { }}>
            <View style={styles.handleRow}>
              <View style={[styles.handle, { backgroundColor: colors.surface3 }]}/>
              <Pressable onPress={close} hitSlop={10} style={styles.closeBtn}>
                <X size={18} color={colors.textSecondary}/>
              </Pressable>
            </View>

            {track && (<View style={styles.trackHead}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={[styles.trackTitle, { color: colors.text }]}>{track.title}</Text>
                  <Text numberOfLines={1} style={[styles.trackSub, { color: colors.textSecondary }]}>{track.artist}</Text>
                </View>
              </View>)}

            {mode === 'actions' && (<View style={styles.actions}>
                <ActionRow icon={<ListPlus size={18} color={colors.text}/>} label={t('playNext')} onPress={() => { if (track)
            playNextInQueue([track]); close(); }}/>
                <ActionRow icon={<ListEnd size={18} color={colors.text}/>} label={t('addToQueue')} onPress={() => { if (track)
            addToQueue([track]); close(); }}/>
                <ActionRow icon={<Plus size={18} color={colors.text}/>} label={t('addToPlaylist')} onPress={() => setMode('playlists')} chevron/>
                <ActionRow icon={<Heart size={18} color={liked ? colors.accent : colors.text} fill={liked ? colors.accent : 'transparent'}/>} label={liked ? t('unlike') : t('like')} onPress={() => { if (track)
            toggleLike(track.id); close(); }}/>
              </View>)}

            {mode === 'playlists' && (<View>
                <View style={styles.createRow}>
                  <TextInput value={newName} onChangeText={setNewName} placeholder={t('newPlaylist')} placeholderTextColor={colors.textTertiary} style={[styles.input, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle, color: colors.text }]} onSubmitEditing={onCreate} returnKeyType="done"/>
                  <Pressable onPress={onCreate} style={[styles.createBtn, { backgroundColor: colors.accent }]}>
                    <Plus size={18} color={colors.accentContrast}/>
                  </Pressable>
                </View>
                <ScrollView style={{ maxHeight: 260 }}>
                  {playlistRows.length === 0 && (<Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noPlaylists')}</Text>)}
                  {playlistRows.map((p) => (<Pressable key={p.id} onPress={() => addToPlaylist(p.id, p.name)} style={({ pressed }) => [styles.playlistRow, { backgroundColor: pressed ? colors.surface1 : 'transparent', borderColor: colors.borderSubtle }]}>
                      <Text numberOfLines={1} style={[styles.playlistName, { color: colors.text }]}>{p.name}</Text>
                      {addedTo === p.name
                    ? <Check size={16} color={colors.accent}/>
                    : <Text style={[styles.playlistCount, { color: colors.textTertiary }]}>{p.trackIds.length}</Text>}
                    </Pressable>))}
                </ScrollView>
              </View>)}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>);
}
function ActionRow({ icon, label, onPress, chevron }) {
    const { colors } = useTheme();
    return (<Pressable onPress={onPress} style={({ pressed }) => [styles.actionRow, { backgroundColor: pressed ? colors.surface1 : 'transparent' }]}>
      <View style={[styles.actionIcon, { backgroundColor: colors.surface1 }]}>{icon}</View>
      <Text style={[styles.actionLabel, { color: colors.text }]}>{label}</Text>
      {chevron && <ChevronRight size={16} color={colors.textTertiary}/>}
    </Pressable>);
}
const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    kav: { width: '100%' },
    sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 16, paddingBottom: 28 },
    handleRow: { alignItems: 'center', marginBottom: 6 },
    handle: { width: 40, height: 4, borderRadius: 2 },
    closeBtn: { position: 'absolute', right: 0, top: -2, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    trackHead: { flexDirection: 'row', paddingVertical: 8, gap: 10 },
    trackTitle: { fontSize: 17, fontWeight: '700' },
    trackSub: { fontSize: 13, marginTop: 3 },
    actions: { marginTop: 4 },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14 },
    actionIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    actionLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
    createRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 6 },
    input: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
    createBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontSize: 13, paddingVertical: 16, textAlign: 'center' },
    playlistRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth },
    playlistName: { flex: 1, fontSize: 14, fontWeight: '600' },
    playlistCount: { fontSize: 12 },
});
