import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  X,
  ListPlus,
  ListEnd,
  Heart,
  Plus,
  ChevronRight,
  ChevronLeft,
  Check,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { Artwork } from './Artwork';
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
  const [addedToId, setAddedToId] = useState(null);

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  const liked = track ? !!likedIds[track.id] : false;
  const visible = !!track;

  const close = () => {
    setMode('actions');
    setNewName('');
    setAddedToId(null);
    onClose();
  };

  const playlistRows = useMemo(() => playlists, [playlists]);

  const addToPlaylist = (playlistId) => {
    if (!track) return;
    addTracks(playlistId, [track.id]);
    setAddedToId(playlistId);
  };

  const onCreate = () => {
    if (!track) return;
    const name = newName.trim();
    if (!name) return;
    const playlist = createPlaylist(name);
    addTracks(playlist.id, [track.id]);
    setNewName('');
    setAddedToId(playlist.id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={close}
    >
      <Pressable style={styles.backdrop} onPress={close}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kav}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.bgSurface || surface,
                borderColor: border,
              },
            ]}
            onPress={() => {}}
          >
            {/* Üst Tutamaç ve Kapat / Geri */}
            <View style={styles.handleRow}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.surface3 || 'rgba(255,255,255,0.22)' },
                ]}
              />
            </View>

            <View style={styles.headerBar}>
              {mode === 'playlists' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => {
                    setMode('actions');
                    setAddedToId(null);
                  }}
                  hitSlop={10}
                  style={[styles.iconBtn, { backgroundColor: surface }]}
                >
                  <ChevronLeft size={18} color={colors.text} />
                </Pressable>
              ) : (
                <View style={styles.iconBtnPlaceholder} />
              )}

              <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
                {mode === 'playlists' ? t('addToPlaylist') : ''}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={close}
                hitSlop={10}
                style={[styles.iconBtn, { backgroundColor: surface }]}
              >
                <X size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Şarkı Bilgisi + Artwork */}
            {track && (
              <View style={[styles.trackHead, { borderBottomColor: border }]}>
                <Artwork uri={track.artworkUri} size={48} radius={10} />
                <View style={styles.trackMeta}>
                  <Text
                    numberOfLines={1}
                    style={[styles.trackTitle, { color: colors.text }]}
                  >
                    {track.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.trackSub, { color: colors.textSecondary }]}
                  >
                    {track.artist || t('unknownArtist')}
                  </Text>
                </View>
              </View>
            )}

            {/* Aksiyonlar */}
            {mode === 'actions' && (
              <View style={styles.actions}>
                <ActionRow
                  icon={<ListPlus size={18} color={colors.text} />}
                  label={t('playNext')}
                  onPress={() => {
                    if (track) playNextInQueue([track]);
                    close();
                  }}
                />
                <ActionRow
                  icon={<ListEnd size={18} color={colors.text} />}
                  label={t('addToQueue')}
                  onPress={() => {
                    if (track) addToQueue([track]);
                    close();
                  }}
                />
                <ActionRow
                  icon={<Plus size={18} color={colors.text} />}
                  label={t('addToPlaylist')}
                  onPress={() => setMode('playlists')}
                  chevron
                />
                <ActionRow
                  icon={
                    <Heart
                      size={18}
                      color={liked ? accent : colors.text}
                      fill={liked ? accent : 'transparent'}
                    />
                  }
                  label={liked ? t('unlike') : t('like')}
                  onPress={() => {
                    if (track) toggleLike(track.id);
                    close();
                  }}
                  isLast
                />
              </View>
            )}

            {/* Çalma Listesi Seçimi */}
            {mode === 'playlists' && (
              <View style={styles.playlistsWrap}>
                <View style={styles.createRow}>
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder={t('newPlaylist')}
                    placeholderTextColor={muted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: surface,
                        borderColor: border,
                        color: colors.text,
                      },
                    ]}
                    onSubmitEditing={onCreate}
                    returnKeyType="done"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('createPlaylist')}
                    onPress={onCreate}
                    style={({ pressed }) => [
                      styles.createBtn,
                      {
                        backgroundColor: accent,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Plus size={18} color={accentContrast} />
                  </Pressable>
                </View>

                <ScrollView
                  style={styles.playlistScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {playlistRows.length === 0 && (
                    <Text
                      style={[
                        styles.emptyText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t('noPlaylists')}
                    </Text>
                  )}

                  {playlistRows.map((p, idx) => {
                    const isAdded = addedToId === p.id;
                    const isLast = idx === playlistRows.length - 1;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => addToPlaylist(p.id)}
                        style={({ pressed }) => [
                          styles.playlistRow,
                          {
                            backgroundColor: pressed ? surface : 'transparent',
                            borderBottomColor: border,
                            borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.playlistName, { color: colors.text }]}
                        >
                          {p.name}
                        </Text>
                        {isAdded ? (
                          <Check size={16} color={accent} />
                        ) : (
                          <Text style={[styles.playlistCount, { color: muted }]}>
                            {p.trackIds.length}
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

function ActionRow({ icon, label, onPress, chevron, isLast }) {
  const { colors } = useTheme();
  const surface = colors.surface1 || '#1C1C1E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionRow,
        {
          backgroundColor: pressed ? surface : 'transparent',
          borderBottomColor: border,
          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={[styles.actionIcon, { backgroundColor: surface }]}>
        {icon}
      </View>
      <Text style={[styles.actionLabel, { color: colors.text }]}>{label}</Text>
      {chevron && <ChevronRight size={16} color={muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  kav: {
    width: '100%',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handleRow: {
    alignItems: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPlaceholder: {
    width: 30,
    height: 30,
  },
  trackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  trackSub: {
    fontSize: 13,
    marginTop: 2,
  },
  actions: {
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  playlistsWrap: {
    marginTop: 12,
  },
  createRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistScroll: {
    maxHeight: 260,
  },
  emptyText: {
    fontSize: 13,
    paddingVertical: 18,
    textAlign: 'center',
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
    paddingHorizontal: 6,
  },
  playlistName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  playlistCount: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
