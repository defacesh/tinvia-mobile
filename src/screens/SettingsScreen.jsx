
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
  Moon,
  Sun,
  Monitor,
  Palette,
  Languages,
  Music2,
  Headphones,
  Timer,
  Library,
  RefreshCw,
  FolderOpen,
  Trash2,
  Heart,
  Clock,
  Info,
  ChevronRight,
  Sparkles,
  Database,
  Disc3,
  Mic2,
} from 'lucide-react-native';

import { useTheme } from '../theme/ThemeProvider';
import { useSettingsStore } from '../store/settingsStore';
import { useLibraryStore } from '../store/libraryStore';
import { ACCENT_PRESETS } from '../theme/tokens';
import { useT } from '../i18n/strings';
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

  const miniPlayerStyle = useSettingsStore(
    (s) => s.miniPlayerStyle
  );
  const setMiniPlayerStyle = useSettingsStore(
    (s) => s.setMiniPlayerStyle
  );

  const navBarStyle = useSettingsStore((s) => s.navBarStyle);
  const setNavBarStyle = useSettingsStore(
    (s) => s.setNavBarStyle
  );

  const sleepTimerEndsAt = useSettingsStore(
    (s) => s.sleepTimerEndsAt
  );
  const setSleepTimer = useSettingsStore(
    (s) => s.setSleepTimer
  );

  const [, setTick] = useState(0);

  useEffect(() => {
    if (!sleepTimerEndsAt) return;

    const id = setInterval(() => {
      setTick((x) => x + 1);
    }, 30000);

    return () => clearInterval(id);
  }, [sleepTimerEndsAt]);

  const sleepRemaining = sleepTimerEndsAt
    ? Math.max(
        0,
        Math.ceil((sleepTimerEndsAt - Date.now()) / 60000)
      )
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
  const likedCount = useLibraryStore(
    (s) => Object.keys(s.likedIds).length
  );
  const recentCount = useLibraryStore(
    (s) => s.recentlyPlayedIds.length
  );
  const isScanning = useLibraryStore((s) => s.isScanning);

  const isTurkish = lang === 'tr';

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
          const meta = await resolveUriMetadata(
            asset.uri
          ).catch(() => null);

          return {
            id: `picked:${asset.uri}:${index}`,
            uri: asset.uri,
            title:
              meta?.title ||
              (asset.name || 'Audio file').replace(
                /\.[^/.]+$/,
                ''
              ),
            artist: meta?.artist || 'Unknown Artist',
            album: meta?.album || 'Unknown Album',
            durationMs: meta?.durationMs || 0,
            artworkUri: meta?.artworkUri || null,
          };
        })
      );

      await playTracks(
        picked,
        0,
        { kind: 'external', label: t('openFile') }
      );
    } catch (error) {
      Alert.alert('TINVIA', t('cannotOpenFile'));
    }
  };

  const clearLibraryCache = () => {
    Alert.alert(
      isTurkish
        ? 'Kitaplık önbelleği temizlensin mi?'
        : 'Clear library cache?',
      isTurkish
        ? 'Bu işlem favorileri silmez.'
        : 'This does not remove favorites.',
      [
        {
          text: isTurkish ? 'Vazgeç' : 'Cancel',
          style: 'cancel',
        },
        {
          text: isTurkish ? 'Temizle' : 'Clear',
          style: 'destructive',
          onPress: () => {
            try {
              clearTracksDb();
            } catch (error) {
              Alert.alert(
                'TINVIA',
                String(error?.message || error)
              );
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
      isTurkish
        ? 'Beğenilenler temizlensin mi?'
        : 'Clear favorites?',
      isTurkish
        ? 'Tüm favori kayıtların silinecek.'
        : 'All your favorite records will be removed.',
      [
        {
          text: isTurkish ? 'Vazgeç' : 'Cancel',
          style: 'cancel',
        },
        {
          text: isTurkish ? 'Temizle' : 'Clear',
          style: 'destructive',
          onPress: () =>
            useLibraryStore.getState().clearFavorites(),
        },
      ]
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.root,
        { backgroundColor: colors.bg },
      ]}
      edges={['top']}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.brandIcon,
                  { backgroundColor: colors.accent },
                ]}
              >
                <Headphones
                  size={17}
                  color={colors.accentContrast}
                />
              </View>

              <Text
                style={[
                  styles.brandName,
                  { color: colors.text },
                ]}
              >
                TINVIA
              </Text>
            </View>

            <Text
              style={[
                styles.headerTitle,
                { color: colors.text },
              ]}
            >
              {t('settings')}
            </Text>

            <Text
              style={[
                styles.headerSubtitle,
                { color: colors.textSecondary },
              ]}
            >
              {isTurkish
                ? 'Deneyimini kişiselleştir.'
                : 'Make it yours.'}
            </Text>
          </View>

          <View
            style={[
              styles.headerDecoration,
              { backgroundColor: colors.accentSoft },
            ]}
          >
            <Sparkles
              size={25}
              color={colors.accent}
            />
          </View>
        </View>

        {/* APPEARANCE */}

        <Section
          title={isTurkish ? 'Görünüm' : 'Appearance'}
          subtitle={
            isTurkish
              ? 'TINVIA tarzını belirle'
              : 'Customize your TINVIA experience'
          }
          icon={<Palette size={18} color={colors.accent} />}
          colors={colors}
        >
          <SettingRow
            icon={<Monitor size={18} color={colors.accent} />}
            label={t('theme')}
            colors={colors}
          >
            <Segmented
              value={mode}
              options={[
                { id: 'dark', label: t('dark') },
                { id: 'light', label: t('light') },
                { id: 'system', label: t('system') },
              ]}
              onChange={setThemeMode}
            />
          </SettingRow>

          <View style={styles.innerDivider}>
            <View
              style={[
                styles.divider,
                { backgroundColor: colors.borderSubtle },
              ]}
            />
          </View>

          <SettingRow
            icon={<Sparkles size={18} color={colors.accent} />}
            label={t('accent')}
            colors={colors}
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
                      styles.swatch,
                      {
                        backgroundColor: opt.value,
                        borderColor: active
                          ? colors.text
                          : 'transparent',
                        transform: [
                          { scale: active ? 1.12 : 1 },
                        ],
                      },
                    ]}
                  >
                    {active ? (
                      <View style={styles.swatchDot} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </SettingRow>
        </Section>

        {/* LANGUAGE */}

        <Section
          title={t('language')}
          subtitle={
            isTurkish
              ? 'Uygulama dilini seç'
              : 'Choose your app language'
          }
          icon={<Languages size={18} color={colors.accent} />}
          colors={colors}
        >
          <SettingRow
            icon={<Languages size={18} color={colors.accent} />}
            label={t('language')}
            colors={colors}
          >
            <Segmented
              value={lang}
              options={[
                { id: 'tr', label: 'Türkçe' },
                { id: 'en', label: 'English' },
              ]}
              onChange={setLanguage}
            />
          </SettingRow>
        </Section>

        {/* PLAYER */}

        <Section
          title={isTurkish ? 'Oynatıcı' : 'Player'}
          subtitle={
            isTurkish
              ? 'Dinleme deneyimini ayarla'
              : 'Configure your listening experience'
          }
          icon={<Music2 size={18} color={colors.accent} />}
          colors={colors}
        >
          <SettingRow
            icon={<Headphones size={18} color={colors.accent} />}
            label={
              isTurkish
                ? 'Mini oynatıcı görünümü'
                : 'Mini player style'
            }
            colors={colors}
          >
            <Segmented
              value={miniPlayerStyle}
              options={[
                {
                  id: 'bar',
                  label: isTurkish ? 'Klasik' : 'Bar',
                },
                {
                  id: 'floating',
                  label: isTurkish ? 'Yüzen' : 'Floating',
                },
                {
                  id: 'compact',
                  label: isTurkish ? 'Kompakt' : 'Compact',
                },
              ]}
              onChange={setMiniPlayerStyle}
            />

            <Text
              style={[
                styles.helperText,
                { color: colors.textTertiary },
              ]}
            >
              {isTurkish
                ? 'Klasik: navbar altında. Yüzen/Kompakt: navbar üstünde.'
                : 'Bar: below navbar. Floating/Compact: above navbar.'}
            </Text>
          </SettingRow>

          <View style={styles.innerDivider}>
            <View
              style={[
                styles.divider,
                { backgroundColor: colors.borderSubtle },
              ]}
            />
          </View>

          <SettingRow
            icon={<Music2 size={18} color={colors.accent} />}
            label={
              isTurkish
                ? 'Navbar görünümü'
                : 'Navbar style'
            }
            colors={colors}
          >
            <Segmented
              value={navBarStyle}
              options={[
                {
                  id: 'default',
                  label: isTurkish ? 'Varsayılan' : 'Default',
                },
                {
                  id: 'compact',
                  label: isTurkish ? 'Kompakt' : 'Compact',
                },
                {
                  id: 'floating',
                  label: isTurkish ? 'Yüzen' : 'Floating',
                },
              ]}
              onChange={setNavBarStyle}
            />
          </SettingRow>

          <View style={styles.innerDivider}>
            <View
              style={[
                styles.divider,
                { backgroundColor: colors.borderSubtle },
              ]}
            />
          </View>

          <SettingRow
            icon={<Timer size={18} color={colors.accent} />}
            label={
              isTurkish
                ? 'Uyku zamanlayıcısı'
                : 'Sleep timer'
            }
            colors={colors}
          >
            <Segmented
              value={sleepValue}
              options={[
                {
                  id: 'off',
                  label: isTurkish ? 'Kapalı' : 'Off',
                },
                {
                  id: '15',
                  label: `15 ${isTurkish ? 'dk' : 'min'}`,
                },
                {
                  id: '30',
                  label: `30 ${isTurkish ? 'dk' : 'min'}`,
                },
                {
                  id: '60',
                  label: `60 ${isTurkish ? 'dk' : 'min'}`,
                },
              ]}
              onChange={(value) =>
                setSleepTimer(
                  value === 'off' ? null : Number(value)
                )
              }
            />

            {sleepTimerEndsAt ? (
              <View style={styles.timerInfo}>
                <Clock
                  size={14}
                  color={colors.accent}
                />

                <Text
                  style={[
                    styles.helperText,
                    { color: colors.textSecondary, marginTop: 0 },
                  ]}
                >
                  {isTurkish
                    ? `Kalan süre: ${sleepRemaining} dakika`
                    : `Remaining: ${sleepRemaining} minutes`}
                </Text>
              </View>
            ) : null}
          </SettingRow>
        </Section>

        {/* LIBRARY */}

        <Section
          title={t('library')}
          subtitle={
            isTurkish
              ? 'Müzik koleksiyonun'
              : 'Your music collection'
          }
          icon={<Library size={18} color={colors.accent} />}
          colors={colors}
        >
          <View
            style={[
              styles.statsCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.statsGrid}>
              <MiniStat
                icon={<Music2 size={18} color={colors.accent} />}
                value={tracks.length}
                label={t('songs')}
                colors={colors}
              />

              <MiniStat
                icon={<Disc3 size={18} color={colors.accent} />}
                value={albums.length}
                label={t('albums')}
                colors={colors}
              />

              <MiniStat
                icon={<Mic2 size={18} color={colors.accent} />}
                value={artists.length}
                label={t('artists')}
                colors={colors}
              />

              <MiniStat
                icon={<Heart size={18} color={colors.accent} />}
                value={likedCount}
                label={t('favorites')}
                colors={colors}
              />
            </View>

            <View
              style={[
                styles.lastScan,
                { borderTopColor: colors.borderSubtle },
              ]}
            >
              <Text
                style={[
                  styles.lastScanLabel,
                  { color: colors.textSecondary },
                ]}
              >
                {isTurkish ? 'Son tarama' : 'Last scan'}
              </Text>

              <Text
                style={[
                  styles.lastScanValue,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                {lastScanAt
                  ? new Date(lastScanAt).toLocaleString()
                  : '-'}
              </Text>
            </View>
          </View>

          <ActionButton
            icon={<Library size={19} color={colors.accent} />}
            label={
              isTurkish
                ? 'Kitaplık sağlığı'
                : 'Library health'
            }
            sub={
              isTurkish
                ? 'Yinelenen parçalar, eksik kapak ve metadata'
                : 'Duplicates, missing artwork and metadata'
            }
            onPress={() => navigation.navigate('Health')}
            colors={colors}
          />

          <ActionButton
            icon={<RefreshCw size={19} color={colors.accent} />}
            label={isScanning ? t('scanning') : t('scanDevice')}
            sub={
              isTurkish
                ? 'Cihazdaki ses dosyalarını yeniden tara'
                : 'Rescan audio files on this device'
            }
            onPress={() => {
              if (!isScanning) {
                void scanDeviceLibrary();
              }
            }}
            colors={colors}
            disabled={isScanning}
          />

          <ActionButton
            icon={<FolderOpen size={19} color={colors.accent} />}
            label={t('openFile')}
            sub={
              isTurkish
                ? 'Cihazından ses dosyası seç ve çal'
                : 'Pick and play an audio file'
            }
            onPress={openAudioFile}
            colors={colors}
          />

          <ActionButton
            icon={<Trash2 size={19} color="#E05A6A" />}
            label={
              isTurkish
                ? 'Kitaplık önbelleğini temizle'
                : 'Clear library cache'
            }
            sub={
              isTurkish
                ? 'Tarama verilerini siler, müzikleri yeniden tarar'
                : 'Removes scan data; music will be scanned again'
            }
            onPress={clearLibraryCache}
            colors={colors}
            danger
          />
        </Section>

        {/* DATA */}

        <Section
          title={isTurkish ? 'Veri yönetimi' : 'Data management'}
          subtitle={
            isTurkish
              ? 'Dinleme geçmişini ve kayıtlarını yönet'
              : 'Manage your listening history and records'
          }
          icon={<Database size={18} color={colors.accent} />}
          colors={colors}
        >
          <ActionButton
            icon={<Clock size={19} color={colors.accent} />}
            label={
              isTurkish
                ? 'Son çalınanları temizle'
                : 'Clear recently played'
            }
            sub={`${recentCount} ${
              isTurkish ? 'kayıt' : 'items'
            }`}
            onPress={() =>
              useLibraryStore.getState().clearRecentlyPlayed()
            }
            colors={colors}
          />

          <ActionButton
            icon={<Heart size={19} color="#E05A6A" />}
            label={
              isTurkish
                ? 'Beğenilenleri temizle'
                : 'Clear favorites'
            }
            sub={`${likedCount} ${
              isTurkish ? 'şarkı' : 'songs'
            }`}
            onPress={clearFavorites}
            colors={colors}
            danger
          />
        </Section>

        {/* ABOUT */}

        <Section
          title={t('about')}
          subtitle={
            isTurkish
              ? 'TINVIA hakkında'
              : 'About TINVIA'
          }
          icon={<Info size={18} color={colors.accent} />}
          colors={colors}
        >
          <View
            style={[
              styles.aboutCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.aboutIcon,
                { backgroundColor: colors.accent },
              ]}
            >
              <Headphones
                size={26}
                color={colors.accentContrast}
              />
            </View>

            <Text
              style={[
                styles.aboutName,
                { color: colors.text },
              ]}
            >
              TINVIA
            </Text>

            <Text
              style={[
                styles.aboutVersion,
                { color: colors.textSecondary },
              ]}
            >
              {t('version')} {pkg.version}
            </Text>

            <View
              style={[
                styles.aboutDivider,
                { backgroundColor: colors.borderSubtle },
              ]}
            />

            <Text
              style={[
                styles.aboutDescription,
                { color: colors.textTertiary },
              ]}
            >
              Local music player for Android
            </Text>
          </View>
        </Section>

        {/* FOOTER */}

        <View style={styles.footer}>
          <View
            style={[
              styles.footerLine,
              { backgroundColor: colors.border },
            ]}
          />

          <Text
            style={[
              styles.footerBrand,
              { color: colors.textTertiary },
            ]}
          >
            TINVIA
          </Text>

          <Text
            style={[
              styles.footerText,
              { color: colors.textTertiary },
            ]}
          >
            {isTurkish
              ? 'Müziğin, senin dünyan.'
              : 'Your music. Your world.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* SECTION */

function Section({ title, subtitle, icon, children }) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View
          style={[
            styles.sectionIcon,
            { backgroundColor: colors.accentSoft },
          ]}
        >
          {icon}
        </View>

        <View style={styles.sectionHeading}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text },
            ]}
          >
            {title}
          </Text>

          <Text
            style={[
              styles.sectionSubtitle,
              { color: colors.textSecondary },
            ]}
          >
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.sectionBody}>
        {children}
      </View>
    </View>
  );
}

/* SETTING ROW */

function SettingRow({ icon, label, children }) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.settingCard,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.settingHeading}>
        {icon}

        <Text
          style={[
            styles.settingLabel,
            { color: colors.text },
          ]}
        >
          {label}
        </Text>
      </View>

      <View style={styles.settingContent}>
        {children}
      </View>
    </View>
  );
}

/* SEGMENTED */

function Segmented({ value, options, onChange }) {
  const { colors } = useTheme();

  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const active = opt.id === value;

        return (
          <Pressable
            key={opt.id}
            accessibilityRole="button"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.id)}
            style={[
              styles.segment,
              {
                backgroundColor: active
                  ? colors.accentSoft
                  : colors.surface1,
                borderColor: active
                  ? colors.accent
                  : colors.borderSubtle,
              },
            ]}
          >
            <Text
              style={{
                color: active
                  ? colors.accent
                  : colors.textSecondary,
                fontSize: 12,
                fontWeight: active ? '800' : '600',
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* MINI STAT */

function MiniStat({ icon, value, label, colors }) {
  return (
    <View style={styles.miniStat}>
      <View
        style={[
          styles.miniStatIcon,
          { backgroundColor: colors.surface1 },
        ]}
      >
        {icon}
      </View>

      <Text
        style={[
          styles.miniStatValue,
          { color: colors.text },
        ]}
      >
        {value}
      </Text>

      <Text
        style={[
          styles.miniStatLabel,
          { color: colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

/* ACTION BUTTON */

function ActionButton({
  icon,
  label,
  sub,
  onPress,
  colors,
  danger,
  disabled,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.actionCard,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.border,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.actionIcon,
          {
            backgroundColor: danger
              ? 'rgba(224,90,106,0.10)'
              : colors.surface1,
          },
        ]}
      >
        {icon}
      </View>

      <View style={styles.actionContent}>
        <Text
          style={[
            styles.actionLabel,
            {
              color: danger ? '#E05A6A' : colors.text,
            },
          ]}
        >
          {label}
        </Text>

        {sub ? (
          <Text
            style={[
              styles.actionSub,
              { color: colors.textSecondary },
            ]}
          >
            {sub}
          </Text>
        ) : null}
      </View>

      <ChevronRight
        size={18}
        color={colors.textTertiary}
      />
    </Pressable>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 130,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 17,
  },

  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandName: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },

  headerTitle: {
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },

  headerSubtitle: {
    fontSize: 13,
    marginTop: 5,
  },

  headerDecoration: {
    width: 57,
    height: 57,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  section: {
    marginTop: 27,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 13,
  },

  sectionIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    fontSize: 11,
    marginTop: 3,
  },

  sectionBody: {
    gap: 10,
  },

  settingCard: {
    borderWidth: 1,
    borderRadius: 19,
    padding: 15,
  },

  settingHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
  },

  settingContent: {
    marginTop: 14,
  },

  segmented: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },

  segment: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },

  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
    paddingVertical: 5,
  },

  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  swatchDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },

  helperText: {
    fontSize: 11,
    lineHeight: 17,
    marginTop: 11,
  },

  timerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
  },

  innerDivider: {
    paddingVertical: 13,
  },

  divider: {
    height: 1,
    width: '100%',
  },

  statsCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 15,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 19,
  },

  miniStat: {
    width: '50%',
    alignItems: 'center',
  },

  miniStatIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  miniStatValue: {
    fontSize: 21,
    fontWeight: '900',
  },

  miniStatLabel: {
    fontSize: 11,
    marginTop: 4,
  },

  lastScan: {
    borderTopWidth: 1,
    marginTop: 17,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  lastScanLabel: {
    fontSize: 12,
  },

  lastScanValue: {
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },

  actionCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionContent: {
    flex: 1,
  },

  actionLabel: {
    fontSize: 13,
    fontWeight: '800',
  },

  actionSub: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },

  aboutCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 23,
    alignItems: 'center',
  },

  aboutIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  aboutName: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 2,
  },

  aboutVersion: {
    fontSize: 12,
    marginTop: 6,
  },

  aboutDivider: {
    width: 38,
    height: 2,
    borderRadius: 2,
    marginTop: 17,
    marginBottom: 12,
  },

  aboutDescription: {
    fontSize: 11,
  },

  footer: {
    alignItems: 'center',
    marginTop: 36,
    marginBottom: 12,
  },

  footerLine: {
    width: 45,
    height: 3,
    borderRadius: 3,
    marginBottom: 15,
  },

  footerBrand: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 3,
  },

  footerText: {
    fontSize: 11,
    marginTop: 6,
  },
});

