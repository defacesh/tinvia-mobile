import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Plus, ListMusic, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
export function PlaylistsScreen({ onOpenPlaylist }) {
    const { colors } = useTheme();
    const t = useT();
    const playlists = usePlaylistStore((s) => s.playlists);
    const createPlaylist = usePlaylistStore((s) => s.create);
    const tracks = useLibraryStore((s) => s.tracks);
    const [showCreate, setShowCreate] = useState(false);
    const [name, setName] = useState('');
    const [invalid, setInvalid] = useState(false);
    const trackById = useMemo(() => new Map(tracks.map((tr) => [tr.id, tr])), [tracks]);
    const coverFor = (p) => {
        if (p.coverUri)
            return p.coverUri;
        for (const id of p.trackIds) {
            const tr = trackById.get(id);
            if (tr?.artworkUri)
                return tr.artworkUri;
        }
        return null;
    };
    const onCreate = () => {
        const n = name.trim();
        if (!n) {
            setInvalid(true);
            return;
        }
        const p = createPlaylist(n);
        setName('');
        setInvalid(false);
        setShowCreate(false);
        onOpenPlaylist(p.id);
    };
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{t('playlists')}</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>{playlists.length} {t('playlists')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('createPlaylist')} onPress={() => setShowCreate(true)} style={[styles.addBtn, { backgroundColor: colors.accent }]}>
          <Plus size={18} color={colors.accentContrast}/>
        </Pressable>
      </View>

      <FlashList data={playlists} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }} ListEmptyComponent={<View style={styles.empty}>
            <ListMusic size={26} color={colors.textTertiary}/>
            <Text style={{ color: colors.textSecondary, marginTop: 10 }}>{t('noPlaylists')}</Text>
          </View>} renderItem={({ item }) => (<Pressable onPress={() => onOpenPlaylist(item.id)} style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surface1 : colors.bgSurface, borderColor: colors.border }]}>
            <Artwork uri={coverFor(item)} size={52} radius={12}/>
            <View style={styles.meta}>
              <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.count, { color: colors.textSecondary }]}>{item.trackIds.length} {t('tracks')}</Text>
            </View>
          </Pressable>)}/>

      <Modal visible={showCreate} transparent animationType="fade" onRequestClose={() => setShowCreate(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShowCreate(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Pressable style={[styles.dialog, { backgroundColor: colors.bgSurface, borderColor: colors.border }]} onPress={() => { }}>
              <View style={styles.dialogHead}>
                <Text style={[styles.dialogTitle, { color: colors.text }]}>{t('createPlaylist')}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setShowCreate(false)} hitSlop={10}><X size={18} color={colors.textSecondary}/></Pressable>
              </View>
              <TextInput value={name} onChangeText={setName} autoFocus placeholder={t('newPlaylist')} placeholderTextColor={colors.textTertiary} onSubmitEditing={onCreate} returnKeyType="done" style={[styles.input, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle, color: colors.text }]}/>
              <Pressable onPress={onCreate} style={[styles.createBtn, { backgroundColor: colors.accent }]}>
                <Text style={[styles.createText, { color: colors.accentContrast }]}>{t('createPlaylist')}</Text>
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 30, fontWeight: '700' },
    sub: { fontSize: 13, marginTop: 4 },
    addBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, marginBottom: 10 },
    meta: { flex: 1, minWidth: 0 },
    name: { fontSize: 15, fontWeight: '600' },
    count: { fontSize: 12, marginTop: 3 },
    empty: { padding: 32, alignItems: 'center' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
    dialog: { borderRadius: 20, borderWidth: 1, padding: 16 },
    dialogHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    dialogTitle: { fontSize: 16, fontWeight: '700' },
    input: { height: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 },
    createBtn: { marginTop: 12, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    createText: { fontSize: 14, fontWeight: '700' },
});
