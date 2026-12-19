import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useNavigation } from '@react-navigation/native';
import {
  Monitor,
  Palette,
  Languages,
  Headphones,
  LayoutPanelTop,
  Timer,
  ShieldCheck,
  RefreshCw,
  FolderOpen,
  History,
  Trash2,
  Heart,
  ChevronRight,
} from 'lucide-react-native';

import { useTheme } from '../theme/ThemeProvider';
import { useSettingsStore } from '../store/settingsStore';
import { useLibraryStore } from '../store/libraryStore';
import { ACCENT_PRESETS } from '../theme/tokens';
import { useT } from '../i18n/strings';
import { Logo } from '../components/Logo';
import { playTracks } from '../player/controller';
import { resolveUriMetadata } from '../library/nativeMetadata';
import { scanDeviceLibrary } from '../library/scanner';
import { clearTracksDb } from '../library/db';
import pkg from '../../package.json';

export function SettingsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const navigation = useNavigation();

  const mode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);

  const accent = useSettingsStore((s) => s.accentId);
  const setAccent = useSettingsStore((s) => s.setAccentId);

  const lang = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const miniPlayerStyle = useSettingsStore((s) => s.miniPlayerStyle);
  const setMiniPlayerStyle = useSettingsStore((s) => s.setMiniPlayerStyle);

  const navBarStyle = useSettingsStore((s) => s.navBarStyle);
  const setNavBarStyle = useSettingsStore((s) => s.setNavBarStyle);

  const sleepTimerEndsAt = useSettingsStore((s) => s.sleepTimerEndsAt);
  const setSleepTimer = useSettingsStore((s) => s.setSleepTimer);

  const [, setTick] = useState(0);

  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const id = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(id);
  }, [sleepTimerEndsAt]);

  const sleepRemaining = sleepTimerEndsAt
    ? Math.max(0, Math.ceil((sleepTimerEndsAt - Date.now()) / 60000))
    : 0;

  const sleepValue = !sleepTimerEndsAt
    ? 'off'
    : sleepRemaining > 45
      ? '60'
      : sleepRemaining > 20
        ? '30'
        : '15';

  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const artists = useLibraryStore((s) => s.artists);
  const lastScanAt = useLibraryStore((s) => s.lastScanAt);
  const likedCount = useLibraryStore((s) => Object.keys(s.likedIds).length);
  const recentCount = useLibraryStore((s) => s.recentlyPlayedIds.length);
  const isScanning = useLibraryStore((s) => s.isScanning);

  const isTurkish = lang === 'tr';
  const surface = colors.bgSurface || colors.surface1 || '#1C1C1E';
  const separator = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.1)';
  const danger = colors.danger || '#FF453A';
  const accentColor = colors.accent || '#A78BFA';

  const openAudioFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        multiple: true,
        copyToCacheDirectory: false,
      });
      if (res.canceled || !res.assets?.length) return;

      const picked = await Promise.all(
        res.assets.map(async (asset, index) => {
          const meta = await resolveUriMetadata(asset.uri).catch(() => null);
          return {
            id: `picked:${asset.uri}:${index}`,
            uri: asset.uri,
            title:
              meta?.title ||
              (asset.name || 'Audio file').replace(/\.[^/.]+$/, ''),
            artist: meta?.artist || 'Unknown Artist',
            album: meta?.album || 'Unknown Album',
            durationMs: meta?.durationMs || 0,
            artworkUri: meta?.artworkUri || null,
          };
        })
      );

      await playTracks(picked, 0, { kind: 'external', label: t('openFile') });
    } catch {
      Alert.alert('TINVIA', t('cannotOpenFile'));
    }
  };

  const clearLibraryCache = () => {
    Alert.alert(
      isTurkish ? 'Kitaplık önbelleği temizlensin mi?' : 'Clear library cache?',
      isTurkish
        ? 'Bu işlem favorileri silmez.'
        : 'This does not remove favorites.',
      [
        { text: isTurkish ? 'Vazgeç' : 'Cancel', style: 'cancel' },
        {
          text: isTurkish ? 'Temizle' : 'Clear',
          style: 'destructive',
          onPress: () => {
            try {
              clearTracksDb();
            } catch (error) {
              Alert.alert('TINVIA', String(error?.message || error));
              return;
            }
            useLibraryStore.getState().clearLibrary();
            void scanDeviceLibrary();
          },
        },
      ]
    );
  };

  const clearFavorites = () => {
    Alert.alert(
      isTurkish ? 'Beğenilenler temizlensin mi?' : 'Clear favorites?',
      isTurkish
        ? 'Tüm favori kayıtların silinecek.'
        : 'All your favorite records will be removed.',
      [
        { text: isTurkish ? 'Vazgeç' : 'Cancel', style: 'cancel' },
        {
          text: isTurkish ? 'Temizle' : 'Clear',
          style: 'destructive',
          onPress: () => useLibraryStore.getState().clearFavorites(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* BAŞLIK */}
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>
            {t('settings')}
          </Text>
          <Logo size={38} radius={12} />
        </View>

        {/* GÖRÜNÜM */}
        <SectionLabel text={isTurkish ? 'Görünüm' : 'Appearance'} color={colors.textSecondary} />
        <Group surface={surface} separator={separator}>
          <ControlRow
            icon={<Monitor size={18} color={accentColor} strokeWidth={1.9} />}
            label={t('theme')}
            color={colors.text}
          >
            <SegmentedControl
              value={mode}
              options={[
                { id: 'dark', label: t('dark') },
                { id: 'light', label: t('light') },
                { id: 'system', label: t('system') },
              ]}
              onChange={setThemeMode}
              colors={colors}
            />
          </ControlRow>

          <ControlRow
            icon={<Palette size={18} color={accentColor} strokeWidth={1.9} />}
            label={t('accent')}
            color={colors.text}
          >
            <View style={styles.swatches}>
              {ACCENT_PRESETS.map((opt) => {
                const active = accent === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    accessibilityRole="button"
                    accessibilityLabel={opt.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => setAccent(opt.id)}
                    style={[
                      styles.swatchOuter,
                      active && { borderColor: opt.value },
                    ]}
                  >
                    <View style={[styles.swatchInner, { backgroundColor: opt.value }]} />
                  </Pressable>
                );
              })}
            </View>
          </ControlRow>

          <ControlRow
            icon={<Languages size={18} color={accentColor} strokeWidth={1.9} />}
            label={t('language')}
            color={colors.text}
          >
            <SegmentedControl
              value={lang}
              options={[
                { id: 'tr', label: 'Türkçe' },
                { id: 'en', label: 'English' },
              ]}
              onChange={setLanguage}
              colors={colors}
            />
          </ControlRow>
        </Group>

        {/* OYNATICI */}
        <SectionLabel text={isTurkish ? 'Oynatıcı' : 'Player'} color={colors.textSecondary} />
        <Group surface={surface} separator={separator}>
          <ControlRow
            icon={<Headphones size={18} color={accentColor} strokeWidth={1.9} />}
            label={isTurkish ? 'Mini oynatıcı' : 'Mini player'}
            footer={
              isTurkish
                ? 'Klasik: çubuk altında. Yüzen/Kompakt: çubuk üstünde.'
                : 'Bar: below nav bar. Floating/Compact: above nav bar.'
            }
            color={colors.text}
            footerColor={colors.textTertiary}
          >
            <SegmentedControl
              value={miniPlayerStyle}
              options={[
                { id: 'bar', label: isTurkish ? 'Klasik' : 'Bar' },
                { id: 'floating', label: isTurkish ? 'Yüzen' : 'Floating' },
                { id: 'compact', label: isTurkish ? 'Kompakt' : 'Compact' },
              ]}
              onChange={setMiniPlayerStyle}
              colors={colors}
            />
          </ControlRow>

          <ControlRow
            icon={<LayoutPanelTop size={18} color={accentColor} strokeWidth={1.9} />}
            label={isTurkish ? 'Alt çubuk' : 'Navigation bar'}
            color={colors.text}
          >
            <SegmentedControl
              value={navBarStyle}
              options={[
                { id: 'default', label: isTurkish ? 'Varsayılan' : 'Default' },
                { id: 'compact', label: isTurkish ? 'Kompakt' : 'Compact' },
                { id: 'floating', label: isTurkish ? 'Yüzen' : 'Floating' },
              ]}
              onChange={setNavBarStyle}
              colors={colors}
            />
          </ControlRow>

          <ControlRow
            icon={<Timer size={18} color={accentColor} strokeWidth={1.9} />}
            label={isTurkish ? 'Uyku zamanlayıcısı' : 'Sleep timer'}
            footer={
              sleepTimerEndsAt
                ? isTurkish
                  ? `${sleepRemaining} dakika kaldı`
                  : `${sleepRemaining} minutes left`
                : null
            }
            color={colors.text}
            footerColor={accentColor}
          >
            <SegmentedControl
              value={sleepValue}
              options={[
                { id: 'off', label: isTurkish ? 'Kapalı' : 'Off' },
                { id: '15', label: isTurkish ? '15 dk' : '15m' },
                { id: '30', label: isTurkish ? '30 dk' : '30m' },
                { id: '60', label: isTurkish ? '60 dk' : '60m' },
              ]}
              onChange={(v) => setSleepTimer(v === 'off' ? null : Number(v))}
              colors={colors}
            />
          </ControlRow>
        </Group>

        {/* KİTAPLIK */}
        <SectionLabel text={t('library')} color={colors.textSecondary} />
        <Group surface={surface} separator={separator}>
          <View style={styles.metricsRow}>
            <Metric value={tracks.length} label={t('songs')} color={accentColor} subColor={colors.textSecondary} />
            <Metric value={albums.length} label={t('albums')} color={colors.text} subColor={colors.textSecondary} />
            <Metric value={artists.length} label={t('artists')} color={colors.text} subColor={colors.textSecondary} />
            <Metric value={likedCount} label={t('favorites')} color={colors.text} subColor={colors.textSecondary} />
          </View>

          <InfoRow
            label={isTurkish ? 'Son tarama' : 'Last scan'}
            value={lastScanAt ? new Date(lastScanAt).toLocaleString() : '—'}
            color={colors.text}
            mutedColor={colors.textSecondary}
          />

          <NavRow
            icon={<ShieldCheck size={18} color={accentColor} strokeWidth={1.9} />}
            label={isTurkish ? 'Kitaplık sağlığı' : 'Library health'}
            onPress={() => navigation.navigate('Health')}
            color={colors.text}
            chevronColor={colors.textTertiary}
          />

          <NavRow
            icon={<RefreshCw size={18} color={accentColor} strokeWidth={1.9} />}
            label={isScanning ? t('scanning') : t('scanDevice')}
            onPress={() => {
              if (!isScanning) void scanDeviceLibrary();
            }}
            disabled={isScanning}
            color={colors.text}
            chevronColor={colors.textTertiary}
          />

          <NavRow
            icon={<FolderOpen size={18} color={accentColor} strokeWidth={1.9} />}
            label={t('openFile')}
            onPress={openAudioFile}
            color={colors.text}
            chevronColor={colors.textTertiary}
          />
        </Group>

        {/* VERİ */}
        <SectionLabel text={isTurkish ? 'Veri' : 'Data'} color={colors.textSecondary} />
        <Group surface={surface} separator={separator}>
          <NavRow
            icon={<History size={18} color={colors.textSecondary} strokeWidth={1.9} />}
            label={isTurkish ? 'Son çalınanları temizle' : 'Clear recently played'}
            value={String(recentCount)}
            onPress={() => useLibraryStore.getState().clearRecentlyPlayed()}
            color={colors.text}
            mutedColor={colors.textSecondary}
            chevronColor={colors.textTertiary}
          />

          <NavRow
            icon={<Trash2 size={18} color={danger} strokeWidth={1.9} />}
            label={isTurkish ? 'Kitaplık önbelleğini temizle' : 'Clear library cache'}
            onPress={clearLibraryCache}
            color={danger}
            chevronColor={colors.textTertiary}
          />

          <NavRow
            icon={<Heart size={18} color={danger} strokeWidth={1.9} />}
            label={isTurkish ? 'Beğenilenleri temizle' : 'Clear favorites'}
            value={String(likedCount)}
            onPress={clearFavorites}
            color={danger}
            mutedColor={colors.textSecondary}
            chevronColor={colors.textTertiary}
          />
        </Group>

        {/* HAKKINDA */}
        <View style={styles.footer}>
          <Text style={[styles.footerBrand, { color: colors.text }]}>
            TINVIA · {pkg.version}
          </Text>
          <Text style={[styles.footerSub, { color: colors.textTertiary }]}>
            {isTurkish ? 'Müziğin, senin dünyan.' : 'Your music. Your world.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionLabel({ text, color }) {
  return <Text style={[styles.sectionLabel, { color }]}>{text}</Text>;
}

function Group({ surface, separator, children }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: surface, borderColor: separator }]}>
      {items.map((child, idx) => (
        <React.Fragment key={idx}>
          {child}
          {idx < items.length - 1 ? (
            <View style={[styles.insetDivider, { backgroundColor: separator }]} />
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );
}

function ControlRow({ icon, label, footer, color, footerColor, children }) {
  return (
    <View style={styles.controlRow}>
      <View style={styles.rowTitleWrap}>
        {icon}
        <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      </View>
      <View style={styles.controlArea}>{children}</View>
      {footer ? (
        <Text style={[styles.rowFooter, { color: footerColor }]}>{footer}</Text>
      ) : null}
    </View>
  );
}

function SegmentedControl({ value, options, onChange, colors }) {
  const trackBg = colors.surface2 || colors.bg || 'rgba(120,120,128,0.18)';
  const accentBg = colors.accent || '#A78BFA';
  const accentText = colors.accentContrast || '#FFFFFF';

  return (
    <View style={[styles.segTrack, { backgroundColor: trackBg }]}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <Pressable
            key={opt.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.id)}
            style={({ pressed }) => [
              styles.segItem,
              active && { backgroundColor: accentBg },
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segText,
                {
                  color: active ? accentText : colors.textSecondary,
                  fontWeight: active ? '600' : '500',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Metric({ value, label, color, subColor }) {
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: subColor }]}>{label}</Text>
    </View>
  );
}

function InfoRow({ label, value, color, mutedColor }) {
  return (
    <View style={styles.singleRow}>
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      <Text numberOfLines={1} style={[styles.rowValue, { color: mutedColor }]}>
        {value}
      </Text>
    </View>
  );
}

function NavRow({ icon, label, value, onPress, disabled, color, mutedColor, chevronColor }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.singleRow,
        { opacity: disabled ? 0.45 : pressed ? 0.65 : 1 },
      ]}
    >
      <View style={styles.rowTitleWrap}>
        {icon}
        <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      </View>
      <View style={styles.rowRight}>
        {value ? (
          <Text style={[styles.rowValue, { color: mutedColor }]}>{value}</Text>
        ) : null}
        <ChevronRight size={17} color={chevronColor} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 132,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    paddingHorizontal: 2,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.7,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginLeft: 12,
    marginBottom: 7,
    marginTop: 18,
  },
  group: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  controlRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rowTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  controlArea: {
    marginTop: 10,
  },
  singleRow: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.15,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowValue: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  rowFooter: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 8,
  },
  segTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 3,
  },
  segItem: {
    flex: 1,
    minHeight: 34,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segText: {
    fontSize: 13,
  },
  swatches: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  swatchOuter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  metricsRow: {
    flexDirection: 'row',
    paddingVertical: 16,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    marginTop: 28,
    gap: 3,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  footerSub: {
    fontSize: 12,
  },
});
