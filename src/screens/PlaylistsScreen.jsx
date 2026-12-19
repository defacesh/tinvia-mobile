import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Plus, ListMusic, X, ChevronRight } from 'lucide-react-native';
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

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || colors.bgSurface || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;
  const danger = colors.danger || '#FF453A';

  const trackById = useMemo(
    () => new Map(tracks.map((tr) => [tr.id, tr])),
    [tracks]
  );

  const coverFor = useCallback(
    (p) => {
      if (p.coverUri) return p.coverUri;
      for (const id of p.trackIds ?? []) {
        const tr = trackById.get(id);
        if (tr?.artworkUri) return tr.artworkUri;
      }
      return null;
    },
    [trackById]
  );

  const closeModal = useCallback(() => {
    setShowCreate(false);
    setName('');
    setInvalid(false);
  }, []);

  const onCreate = useCallback(() => {
    const n = name.trim();
    if (!n) {
      setInvalid(true);
      return;
    }
    const p = createPlaylist(n);
    closeModal();
    if (p?.id) onOpenPlaylist?.(p.id);
  }, [name, createPlaylist, closeModal, onOpenPlaylist]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('playlists')}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {playlists.length} {t('playlists')}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('createPlaylist')}
          onPress={() => setShowCreate(true)}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: accent,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Plus size={20} color={accentContrast} />
        </Pressable>
      </View>

      <FlashList
        data={playlists}
        estimatedItemSize={78}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.accentSoft || surface }]}>
              <ListMusic size={28} color={accent} />
            </View>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('noPlaylists')}
            </Text>
            <Pressable
              onPress={() => setShowCreate(true)}
              style={({ pressed }) => [
                styles.emptyBtn,
                {
                  backgroundColor: accent,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Plus size={16} color={accentContrast} />
              <Text style={[styles.emptyBtnText, { color: accentContrast }]}>
                {t('createPlaylist')}
              </Text>
            </Pressable>
          </View>
        }
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => onOpenPlaylist?.(item.id)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed ? surface : 'transparent',
                borderBottomColor:
                  index < playlists.length - 1 ? border : 'transparent',
              },
            ]}
          >
            <Artwork uri={coverFor(item)} size={56} radius={13} />

            <View style={styles.meta}>
              <Text
                numberOfLines={1}
                style={[styles.name, { color: colors.text }]}
              >
                {item.name}
              </Text>
              <Text style={[styles.count, { color: colors.textSecondary }]}>
                {item.trackIds?.length ?? 0} {t('tracks')}
              </Text>
            </View>

            <ChevronRight size={18} color={muted} />
          </Pressable>
        )}
      />

      <Modal
        visible={showCreate}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.dialogWrap}
          >
            <View
              style={[
                styles.dialog,
                {
                  backgroundColor: colors.bgSurface || surface,
                  borderColor: border,
                },
              ]}
            >
              <View style={styles.dialogHead}>
                <Text style={[styles.dialogTitle, { color: colors.text }]}>
                  {t('createPlaylist')}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={closeModal}
                  hitSlop={10}
                >
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (invalid && text.trim()) {
                    setInvalid(false);
                  }
                }}
                autoFocus
                placeholder={t('newPlaylist')}
                placeholderTextColor={muted}
                onSubmitEditing={onCreate}
                returnKeyType="done"
                style={[
                  styles.input,
                  {
                    backgroundColor: surface,
                    borderColor: invalid ? danger : border,
                    color: colors.text,
                  },
                ]}
              />

              {invalid ? (
                <Text style={[styles.errorText, { color: danger }]}>
                  {t('playlistNameRequired') ?? 'Lütfen bir çalma listesi adı girin.'}
                </Text>
              ) : null}

              <Pressable
                onPress={onCreate}
                style={({ pressed }) => [
                  styles.createBtn,
                  {
                    backgroundColor: accent,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.createText, { color: accentContrast }]}>
                  {t('createPlaylist')}
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  sub: {
    fontSize: 13,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 132,
  },
  row: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  count: {
    fontSize: 13,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 12,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center',
    padding: 24,
  },
  dialogWrap: {
    width: '100%',
  },
  dialog: {
    width: '100%',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
  },
  dialogHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 15,
  },
  errorText: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
  },
  createBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
