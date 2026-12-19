import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import {
  ChevronLeft,
  Play,
  Shuffle,
  Pencil,
  Trash2,
  Check,
  X,
  ListMusic,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';
import { playTracks } from '../player/controller';
import { formatDuration } from '../utils/format';
import { useT } from '../i18n/strings';

export function PlaylistDetailScreen({ playlistId, onBack }) {
  const { colors } = useTheme();
  const t = useT();

  const playlist = usePlaylistStore((s) =>
    s.playlists.find((p) => p.id === playlistId)
  );
  const rename = usePlaylistStore((s) => s.rename);
  const remove = usePlaylistStore((s) => s.remove);
  const removeTrack = usePlaylistStore((s) => s.removeTrack);

  const tracks = useLibraryStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) =>
    s.currentIndex >= 0 ? s.queue[s.currentIndex]?.id : null
  );

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(playlist?.name ?? '');

  useEffect(() => {
    setDraftName(playlist?.name ?? '');
    setEditing(false);
  }, [playlist?.id, playlist?.name]);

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

  const playlistTracks = useMemo(
    () =>
      (playlist?.trackIds ?? [])
        .map((id) => trackById.get(id))
        .filter(Boolean),
    [playlist?.trackIds, trackById]
  );

  const totalDurationMs = useMemo(
    () =>
      playlistTracks.reduce(
        (sum, tr) => sum + (Number.isFinite(tr?.durationMs) ? tr.durationMs : 0),
        0
      ),
    [playlistTracks]
  );

  const coverUri = useMemo(() => {
    if (playlist?.coverUri) return playlist.coverUri;
    const firstWithArt = playlistTracks.find((tr) => tr?.artworkUri);
    return firstWithArt?.artworkUri ?? null;
  }, [playlist?.coverUri, playlistTracks]);

  if (!playlist) {
    return (
      <SafeAreaView
        style={[styles.root, { backgroundColor: colors.bg }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.roundIconBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <ChevronLeft size={22} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {t('playlistNotFound')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const commitRename = () => {
    const n = draftName.trim();
    if (n && n !== playlist.name) rename(playlist.id, n);
    setEditing(false);
  };

  const confirmDelete = () => {
    Alert.alert(playlist.name, `${t('remove')}?`, [
      { text: t('cancel') ?? 'İptal', style: 'cancel' },
      {
        text: t('remove'),
        style: 'destructive',
        onPress: () => {
          remove(playlist.id);
          onBack();
        },
      },
    ]);
  };

  const onPlay = (index = 0, shuffled = false) => {
    if (playlistTracks.length === 0) return;
    if (shuffled) {
      usePlayerStore.getState().setShuffle(true);
      const startIndex = Math.floor(Math.random() * playlistTracks.length);
      void playTracks(playlistTracks, startIndex, {
        kind: 'playlist',
        id: playlist.id,
        label: playlist.name,
      });
      return;
    }
    void playTracks(playlistTracks, index, {
      kind: 'playlist',
      id: playlist.id,
      label: playlist.name,
    });
  };

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          hitSlop={10}
          style={({ pressed }) => [
            styles.roundIconBtn,
            {
              backgroundColor: surface,
              borderColor: border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit"
            onPress={() => {
              setDraftName(playlist.name);
              setEditing(true);
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.roundIconBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Pencil size={16} color={colors.text} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete"
            onPress={confirmDelete}
            hitSlop={8}
            style={({ pressed }) => [
              styles.roundIconBtn,
              {
                backgroundColor: surface,
                borderColor: border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Trash2 size={16} color={danger} />
          </Pressable>
        </View>
      </View>

      <FlashList
        data={playlistTracks}
        estimatedItemSize={68}
        keyExtractor={(item, index) => `${playlist.id}-${item.id}-${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.hero}>
            <View style={styles.coverWrap}>
              <Artwork uri={coverUri} size={172} radius={20} />
            </View>

            {editing ? (
              <View style={styles.editRow}>
                <TextInput
                  value={draftName}
                  onChangeText={setDraftName}
                  autoFocus
                  onSubmitEditing={commitRename}
                  returnKeyType="done"
                  style={[
                    styles.editInput,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                      color: colors.text,
                    },
                  ]}
                />
                <Pressable
                  onPress={commitRename}
                  hitSlop={8}
                  style={[styles.editActionBtn, { backgroundColor: accent }]}
                >
                  <Check size={17} color={accentContrast} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    setDraftName(playlist.name);
                    setEditing(false);
                  }}
                  hitSlop={8}
                  style={[
                    styles.editActionBtn,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <X size={17} color={colors.textSecondary} />
                </Pressable>
              </View>
            ) : (
              <>
                <Text
                  numberOfLines={2}
                  style={[styles.title, { color: colors.text }]}
                >
                  {playlist.name}
                </Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  {playlistTracks.length} {t('tracks')}
                  {totalDurationMs > 0
                    ? ` · ${formatDuration(totalDurationMs)}`
                    : ''}
                </Text>
              </>
            )}

            <View style={styles.heroActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Play"
                disabled={playlistTracks.length === 0}
                onPress={() => onPlay(0, false)}
                style={({ pressed }) => [
                  styles.playBtn,
                  {
                    backgroundColor: accent,
                    opacity:
                      playlistTracks.length === 0 ? 0.4 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Play size={18} color={accentContrast} fill={accentContrast} />
                <Text style={[styles.playBtnText, { color: accentContrast }]}>
                  {t('playAll') ?? 'Oynat'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Shuffle"
                disabled={playlistTracks.length === 0}
                onPress={() => onPlay(0, true)}
                style={({ pressed }) => [
                  styles.shuffleBtn,
                  {
                    backgroundColor: surface,
                    borderColor: border,
                    opacity:
                      playlistTracks.length === 0 ? 0.4 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Shuffle size={17} color={colors.text} />
              </Pressable>
            </View>

            {playlistTracks.length > 0 && (
              <View style={[styles.divider, { backgroundColor: border }]} />
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <ListMusic size={30} color={muted} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('playlistEmpty')}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TrackRow
            track={item}
            active={currentTrackId === item.id}
            onPress={() => onPlay(index, false)}
            onLongPress={() =>
              Alert.alert(item.title, `${t('remove')}?`, [
                { text: t('cancel') ?? 'İptal', style: 'cancel' },
                {
                  text: t('remove'),
                  style: 'destructive',
                  onPress: () => removeTrack(playlist.id, item.id),
                },
              ])
            }
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roundIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 132,
  },
  hero: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 14,
  },
  coverWrap: {
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  editRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  editInput: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  editActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActions: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 26,
    height: 44,
    borderRadius: 999,
  },
  playBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  shuffleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: '100%',
    height: StyleSheet.hairlineWidth,
    marginTop: 20,
  },
  empty: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 10,
  },
});
