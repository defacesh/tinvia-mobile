import React, { useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Music2, Disc3, Users, Heart, Clock3 } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
import { useSettingsStore } from '../store/settingsStore';
import pkg from '../../package.json';
export function ProfileScreen({ onBack }) {
    const { colors } = useTheme();
    const t = useT();
    const lang = useSettingsStore((s) => s.language);
    const tracks = useLibraryStore((s) => s.tracks);
    const albums = useLibraryStore((s) => s.albums);
    const artists = useLibraryStore((s) => s.artists);
    const likedIds = useLibraryStore((s) => s.likedIds);
    const recentlyPlayedIds = useLibraryStore((s) => s.recentlyPlayedIds);
    const playCounts = useLibraryStore((s) => s.playCounts);
    const lastScanAt = useLibraryStore((s) => s.lastScanAt);
    const recentlyPlayed = useMemo(() => {
        const map = new Map(tracks.map((tr) => [tr.id, tr]));
        return recentlyPlayedIds.map((id) => map.get(id)).filter(Boolean).slice(0, 10);
    }, [tracks, recentlyPlayedIds]);
    const topArtists = useMemo(() => [...artists].sort((a, b) => b.trackCount - a.trackCount).slice(0, 5), [artists]);
    const topTracks = useMemo(() => {
        const map = new Map(tracks.map((tr) => [tr.id, tr]));
        return Object.entries(playCounts)
            .map(([id, count]) => ({ track: map.get(id), count }))
            .filter((x) => !!x.track)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [tracks, playCounts]);
    const totalMs = useMemo(() => tracks.reduce((acc, tr) => acc + (tr.durationMs || 0), 0), [tracks]);
    const totalMinutes = Math.round(totalMs / 60_000);
    const stats = [
        { icon: <Music2 size={16} color={colors.accent}/>, label: t('songs'), value: String(tracks.length) },
        { icon: <Disc3 size={16} color={colors.accent}/>, label: t('albums'), value: String(albums.length) },
        { icon: <Users size={16} color={colors.accent}/>, label: t('artists'), value: String(artists.length) },
        { icon: <Heart size={16} color={colors.accent}/>, label: t('favorites'), value: String(Object.keys(likedIds).length) },
        { icon: <Clock3 size={16} color={colors.accent}/>, label: t('recentlyPlayed'), value: String(recentlyPlayedIds.length) },
        { icon: <Music2 size={16} color={colors.accent}/>, label: t('version'), value: `v${pkg.version}` },
    ];
    return (<SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.iconBtn}><ChevronLeft size={24} color={colors.text}/></Pressable>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>{t('about')}</Text>
        <View style={styles.iconBtn}/>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
          <View style={[styles.logo, { backgroundColor: colors.accentSoft }]}>
            <Music2 size={30} color={colors.accent}/>
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>TINVIA</Text>
          <Text style={[styles.appSub, { color: colors.textSecondary }]}>Local music player · v{pkg.version}</Text>
          <Text style={[styles.appMeta, { color: colors.textTertiary }]}>
            {totalMinutes > 0 ? (lang === 'tr' ? `Kitaplıkta ${totalMinutes} dk` : `${totalMinutes} min in library`) : (lang === 'tr' ? 'Müziğin, sade.' : 'Your music, simple.')}
            {lastScanAt ? ` · ${new Date(lastScanAt).toLocaleDateString()}` : ''}
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('library')}</Text>
        <View style={styles.grid}>
          {stats.map((st) => (<View key={st.label} style={[styles.stat, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <View style={[styles.statIcon, { backgroundColor: colors.surface1 }]}>{st.icon}</View>
              <Text style={[styles.statValue, { color: colors.text }]}>{st.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{st.label}</Text>
            </View>))}
        </View>

        {topArtists.length > 0 && (<>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('artists')}</Text>
            <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              {topArtists.map((a, i) => (<View key={a.id} style={[styles.artistRow, i < topArtists.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }]}>
                  <Artwork uri={a.artworkUri} size={36} radius={18}/>
                  <Text numberOfLines={1} style={[styles.artistName, { color: colors.text }]}>{a.name}</Text>
                  <Text style={[styles.artistCount, { color: colors.textTertiary }]}>{a.trackCount} {t('tracks')}</Text>
                </View>))}
            </View>
          </>)}

        {topTracks.length > 0 && (<>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('songs')}</Text>
            <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              {topTracks.map(({ track: tr, count }, i) => (<View key={tr.id} style={[styles.artistRow, i < topTracks.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }]}>
                  <Artwork uri={tr.artworkUri} size={36} radius={9}/>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={[styles.artistName, { color: colors.text }]}>{tr.title}</Text>
                    <Text numberOfLines={1} style={[styles.artistCount, { color: colors.textTertiary }]}>{tr.artist}</Text>
                  </View>
                  <Text style={[styles.artistCount, { color: colors.accent }]}>{count}×</Text>
                </View>))}
            </View>
          </>)}

        {recentlyPlayed.length > 0 && (<>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('recentlyPlayed')}</Text>
            <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              {recentlyPlayed.map((tr, i) => (<View key={tr.id} style={[styles.artistRow, i < recentlyPlayed.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }]}>
                  <Artwork uri={tr.artworkUri} size={36} radius={9}/>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={[styles.artistName, { color: colors.text }]}>{tr.title}</Text>
                    <Text numberOfLines={1} style={[styles.artistCount, { color: colors.textTertiary }]}>{tr.artist}</Text>
                  </View>
                </View>))}
            </View>
          </>)}
      </ScrollView>
    </SafeAreaView>);
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    header: { height: 48, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerTitle: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
    iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    content: { padding: 16, paddingBottom: 40 },
    hero: { borderRadius: 22, borderWidth: 1, padding: 18, alignItems: 'center' },
    logo: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    appName: { fontSize: 24, fontWeight: '800', letterSpacing: 2, marginTop: 12 },
    appSub: { fontSize: 13, marginTop: 4 },
    appMeta: { fontSize: 11, marginTop: 10 },
    sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 22, marginBottom: 10 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    stat: { width: '31%', flexGrow: 1, borderRadius: 16, borderWidth: 1, padding: 12, gap: 6 },
    statIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    statValue: { fontSize: 18, fontWeight: '700' },
    statLabel: { fontSize: 11 },
    card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
    artistRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
    artistName: { flex: 1, fontSize: 14, fontWeight: '500' },
    artistCount: { fontSize: 11 },
});
