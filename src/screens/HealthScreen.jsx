
import React, { useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  RefreshCw,
  AlertTriangle,
  ImageOff,
  UserX,
  Disc3,
  Clock3,
  Copy,
  CheckCircle2,
  Music2,
  ShieldCheck,
} from 'lucide-react-native';

import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { scanDeviceLibrary } from '../library/scanner';
import { Artwork } from '../components/Artwork';
import { useT } from '../i18n/strings';
import { useSettingsStore } from '../store/settingsStore';

export function HealthScreen({ onBack }) {
  const { colors } = useTheme();
  const t = useT();

  const tracks = useLibraryStore((s) => s.tracks);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const language = useSettingsStore((s) => s.language);

  const isTr = language === 'tr';

  const report = useMemo(() => {
    const noArtwork = tracks.filter((tr) => !tr.artworkUri);

    const unknownArtist = tracks.filter(
      (tr) => !tr.artist || tr.artist === 'Unknown Artist'
    );

    const unknownAlbum = tracks.filter(
      (tr) => !tr.album || tr.album === 'Unknown Album'
    );

    const zeroDuration = tracks.filter(
      (tr) => !tr.durationMs || tr.durationMs <= 0
    );

    const byKey = new Map();

    for (const tr of tracks) {
      const key = `${(tr.title || '').trim().toLowerCase()}|${(
        tr.artist || ''
      )
        .trim()
        .toLowerCase()}`;

      const list = byKey.get(key);

      if (list) {
        list.push(tr);
      } else {
        byKey.set(key, [tr]);
      }
    }

    const duplicates = [...byKey.values()].filter(
      (list) => list.length > 1
    );

    return {
      noArtwork,
      unknownArtist,
      unknownAlbum,
      zeroDuration,
      duplicates,
    };
  }, [tracks]);

  const totalIssues =
    report.noArtwork.length +
    report.unknownArtist.length +
    report.unknownAlbum.length +
    report.zeroDuration.length +
    report.duplicates.length;

  const isHealthy = tracks.length > 0 && totalIssues === 0;

  const cards = [
    {
      key: 'duplicates',
      icon: Copy,
      label: isTr ? 'Yinelenen' : 'Duplicates',
      value: report.duplicates.length,
    },
    {
      key: 'artwork',
      icon: ImageOff,
      label: isTr ? 'Kapaksız' : 'No artwork',
      value: report.noArtwork.length,
    },
    {
      key: 'artist',
      icon: UserX,
      label: isTr ? 'Sanatçı yok' : 'Unknown artist',
      value: report.unknownArtist.length,
    },
    {
      key: 'album',
      icon: Disc3,
      label: isTr ? 'Albüm yok' : 'Unknown album',
      value: report.unknownAlbum.length,
    },
    {
      key: 'duration',
      icon: Clock3,
      label: isTr ? 'Süre hatalı' : 'Zero duration',
      value: report.zeroDuration.length,
    },
  ];

  const handleScan = () => {
    if (!isScanning) {
      void scanDeviceLibrary();
    }
  };

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={styles.headerButton}
        >
          <ChevronLeft size={23} color={colors.text} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text
            style={[
              styles.headerEyebrow,
              { color: colors.textTertiary },
            ]}
          >
            TINVIA
          </Text>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {isTr ? 'Kütüphane sağlığı' : 'Library health'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh library"
          onPress={handleScan}
          hitSlop={10}
          style={[
            styles.headerButton,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.border,
              borderWidth: 1,
            },
          ]}
        >
          {isScanning ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <RefreshCw size={18} color={colors.text} />
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            {isTr ? 'KÜTÜPHANE ANALİZİ' : 'LIBRARY OVERVIEW'}
          </Text>

          <Text style={[styles.pageTitle, { color: colors.text }]}>
            {isTr ? 'Her şey yolunda mı?' : 'Everything in order?'}
          </Text>

          <Text
            style={[
              styles.pageSubtitle,
              { color: colors.textSecondary },
            ]}
          >
            {isTr
              ? 'Müzik arşivindeki eksikleri ve yinelenen parçaları kontrol et.'
              : 'Check your music collection for missing details and duplicates.'}
          </Text>
        </View>

        <View
          style={[
            styles.summary,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.summaryTop}>
            <View
              style={[
                styles.summaryIcon,
                {
                  backgroundColor: isHealthy
                    ? colors.surface1
                    : colors.accentSoft,
                },
              ]}
            >
              {tracks.length === 0 ? (
                <Music2
                  size={25}
                  color={colors.textSecondary}
                />
              ) : isHealthy ? (
                <ShieldCheck size={25} color={colors.success} />
              ) : (
                <AlertTriangle size={25} color={colors.accent} />
              )}
            </View>

            <View style={styles.summaryStatus}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      isHealthy && tracks.length > 0
                        ? colors.success
                        : tracks.length === 0
                          ? colors.textTertiary
                          : colors.accent,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: colors.textSecondary },
                ]}
              >
                {tracks.length === 0
                  ? isTr
                    ? 'Boş kütüphane'
                    : 'Empty library'
                  : isHealthy
                    ? isTr
                      ? 'Sorun bulunmadı'
                      : 'All clear'
                    : isTr
                      ? 'İnceleme gerekiyor'
                      : 'Needs attention'}
              </Text>
            </View>
          </View>

          <Text style={[styles.summaryTitle, { color: colors.text }]}>
            {tracks.length === 0
              ? t('noMusic')
              : totalIssues > 0
                ? `${totalIssues} ${t('issuesFound')}`
                : t('libraryHealthy')}
          </Text>

          <Text
            style={[
              styles.summarySubtitle,
              { color: colors.textSecondary },
            ]}
          >
            {tracks.length} {t('tracks')}{' '}
            {isTr ? 'tarandı' : 'scanned'}
          </Text>

          <View
            style={[
              styles.summaryDivider,
              { backgroundColor: colors.border },
            ]}
          />

          <View style={styles.summaryFooter}>
            <View>
              <Text
                style={[
                  styles.summaryFooterLabel,
                  { color: colors.textTertiary },
                ]}
              >
                {isTr ? 'TOPLAM PARÇA' : 'TOTAL TRACKS'}
              </Text>
              <Text
                style={[
                  styles.summaryFooterValue,
                  { color: colors.text },
                ]}
              >
                {tracks.length}
              </Text>
            </View>

            <View style={styles.summaryFooterRight}>
              <Text
                style={[
                  styles.summaryFooterLabel,
                  { color: colors.textTertiary },
                ]}
              >
                {isTr ? 'BULUNAN SORUN' : 'ISSUES FOUND'}
              </Text>
              <Text
                style={[
                  styles.summaryFooterValue,
                  {
                    color:
                      totalIssues > 0
                        ? colors.accent
                        : colors.success,
                  },
                ]}
              >
                {totalIssues}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {isTr ? 'Kontrol sonuçları' : 'Scan results'}
          </Text>

          <Text
            style={[
              styles.sectionCaption,
              { color: colors.textTertiary },
            ]}
          >
            {isTr ? '5 KATEGORİ' : '5 CATEGORIES'}
          </Text>
        </View>

        <View style={styles.grid}>
          {cards.map((card) => {
            const Icon = card.icon;
            const hasIssue = card.value > 0;

            return (
              <View
                key={card.key}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.cardIcon,
                      {
                        backgroundColor: hasIssue
                          ? colors.accentSoft
                          : colors.surface1,
                      },
                    ]}
                  >
                    <Icon
                      size={17}
                      color={
                        hasIssue
                          ? colors.accent
                          : colors.textSecondary
                      }
                    />
                  </View>

                  {hasIssue ? (
                    <View
                      style={[
                        styles.issueIndicator,
                        { backgroundColor: colors.accent },
                      ]}
                    />
                  ) : (
                    <CheckCircle2
                      size={15}
                      color={colors.success}
                    />
                  )}
                </View>

                <Text
                  style={[styles.cardValue, { color: colors.text }]}
                >
                  {card.value}
                </Text>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.cardLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  {card.label}
                </Text>
              </View>
            );
          })}
        </View>

        {report.duplicates.length > 0 && (
          <View style={styles.duplicatesSection}>
            <View style={styles.sectionHeader}>
              <View>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text },
                  ]}
                >
                  {t('duplicates')}
                </Text>

                <Text
                  style={[
                    styles.sectionCaption,
                    {
                      color: colors.textTertiary,
                      marginTop: 4,
                    },
                  ]}
                >
                  {isTr
                    ? `${report.duplicates.length} grup bulundu`
                    : `${report.duplicates.length} groups found`}
                </Text>
              </View>

              <View
                style={[
                  styles.countBadge,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    { color: colors.accent },
                  ]}
                >
                  {report.duplicates.length}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.listCard,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.border,
                },
              ]}
            >
              {report.duplicates.slice(0, 20).map((group, index) => (
                <View
                  key={`${group[0].id}-${index}`}
                  style={[
                    styles.dupRow,
                    index <
                      Math.min(report.duplicates.length, 20) - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Artwork
                    uri={group[0].artworkUri}
                    size={46}
                    radius={11}
                  />

                  <View style={styles.dupInfo}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dupTitle,
                        { color: colors.text },
                      ]}
                    >
                      {group[0].title}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dupSub,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {group[0].artist}
                    </Text>

                    <Text
                      style={[
                        styles.dupCopies,
                        { color: colors.textTertiary },
                      ]}
                    >
                      {group.length}{' '}
                      {isTr ? 'kopya' : 'copies'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.dupCount,
                      { backgroundColor: colors.accentSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dupCountText,
                        { color: colors.accent },
                      ]}
                    >
                      {group.length}×
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {report.duplicates.length > 20 && (
              <Text
                style={[
                  styles.moreText,
                  { color: colors.textTertiary },
                ]}
              >
                {isTr
                  ? `+${report.duplicates.length - 20} grup daha`
                  : `+${report.duplicates.length - 20} more groups`}
              </Text>
            )}
          </View>
        )}

        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.infoIcon,
              { backgroundColor: colors.surface1 },
            ]}
          >
            <ShieldCheck
              size={17}
              color={colors.textSecondary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text
              style={[styles.infoTitle, { color: colors.text }]}
            >
              {isTr ? 'Tarama hakkında' : 'About this scan'}
            </Text>

            <Text
              style={[
                styles.footnote,
                { color: colors.textSecondary },
              ]}
            >
              {isTr
                ? 'Tarama, MediaStore metadata ve kapakları yeniler. Yinelenen tespiti başlık + sanatçı eşleşmesine göre yapılır.'
                : 'Scan refreshes MediaStore metadata and artwork. Duplicate detection matches title + artist.'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleScan}
          disabled={isScanning}
          style={[
            styles.scanButton,
            {
              backgroundColor: colors.accent,
              opacity: isScanning ? 0.65 : 1,
            },
          ]}
        >
          {isScanning ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <RefreshCw size={17} color="#FFFFFF" />
          )}

          <Text style={styles.scanButtonText}>
            {isScanning
              ? isTr
                ? 'Taranıyor...'
                : 'Scanning...'
              : isTr
                ? 'Kütüphaneyi yeniden tara'
                : 'Rescan library'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  header: {
    height: 58,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },

  headerEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
  },

  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 40,
  },

  intro: {
    marginBottom: 20,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 9,
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.8,
  },

  pageSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    maxWidth: 310,
  },

  summary: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },

  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  summaryIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  summaryTitle: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 17,
  },

  summarySubtitle: {
    fontSize: 12,
    marginTop: 5,
  },

  summaryDivider: {
    height: 1,
    marginTop: 18,
    marginBottom: 14,
  },

  summaryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  summaryFooterRight: {
    alignItems: 'flex-end',
  },

  summaryFooterLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },

  summaryFooterValue: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },

  sectionCaption: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  card: {
    width: '31%',
    flexGrow: 1,
    minHeight: 112,
    borderRadius: 17,
    borderWidth: 1,
    padding: 12,
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  cardIcon: {
    width: 31,
    height: 31,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  issueIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  cardValue: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 10,
  },

  cardLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },

  duplicatesSection: {
    marginTop: 4,
  },

  countBadge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },

  listCard: {
    borderRadius: 19,
    borderWidth: 1,
    overflow: 'hidden',
  },

  dupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },

  dupInfo: {
    flex: 1,
    minWidth: 0,
  },

  dupTitle: {
    fontSize: 13,
    fontWeight: '700',
  },

  dupSub: {
    fontSize: 11,
    marginTop: 3,
  },

  dupCopies: {
    fontSize: 10,
    marginTop: 4,
  },

  dupCount: {
    minWidth: 36,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dupCountText: {
    fontSize: 12,
    fontWeight: '800',
  },

  moreText: {
    fontSize: 11,
    marginTop: 10,
    textAlign: 'center',
  },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 14,
    borderRadius: 17,
    borderWidth: 1,
    marginTop: 24,
  },

  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },

  footnote: {
    fontSize: 11,
    lineHeight: 17,
  },

  scanButton: {
    minHeight: 52,
    borderRadius: 16,
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  scanButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});

