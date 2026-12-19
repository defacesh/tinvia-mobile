import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { AlertTriangle, RefreshCw, Settings } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useLibraryStore } from '../store/libraryStore';
import { requestAudioPermission, scanDeviceLibrary } from '../library/scanner';
import { useT } from '../i18n/strings';

export function LibraryStatus() {
  const { colors } = useTheme();
  const t = useT();

  const hasPermission = useLibraryStore((s) => s.hasPermission);
  const canAskAgain = useLibraryStore((s) => s.canAskAgain);
  const scanError = useLibraryStore((s) => s.scanError);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const tracks = useLibraryStore((s) => s.tracks);

  const accent = colors.accent || '#A78BFA';
  const accentContrast = colors.accentContrast || '#FFFFFF';
  const surface = colors.surface1 || '#1C1C1E';
  const bgSurface = colors.bgSurface || surface;
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const danger = colors.danger || '#FF453A';

  if (hasPermission === false) {
    const label = canAskAgain ? t('grantPermission') : t('openSettings');

    return (
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          { backgroundColor: bgSurface, borderColor: border },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: colors.accentSoft || `${accent}1A` },
          ]}
        >
          <AlertTriangle size={17} color={accent} />
        </View>

        <View style={styles.meta}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('permissionNeeded')}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          hitSlop={8}
          onPress={() => {
            if (canAskAgain) {
              void requestAudioPermission();
            } else {
              void Linking.openSettings();
            }
          }}
          style={({ pressed }) => [
            styles.btn,
            {
              backgroundColor: accent,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          {canAskAgain ? (
            <RefreshCw size={13} color={accentContrast} />
          ) : (
            <Settings size={13} color={accentContrast} />
          )}
          <Text style={[styles.btnText, { color: accentContrast }]}>
            {label}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (scanError) {
    return (
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          { backgroundColor: bgSurface, borderColor: border },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: `${danger}1A` },
          ]}
        >
          <AlertTriangle size={17} color={danger} />
        </View>

        <View style={styles.meta}>
          <Text
            numberOfLines={2}
            style={[styles.title, { color: colors.text }]}
          >
            {scanError}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('refresh')}
          hitSlop={8}
          onPress={() => {
            void scanDeviceLibrary();
          }}
          style={({ pressed }) => [
            styles.btn,
            {
              backgroundColor: surface,
              borderColor: border,
              borderWidth: StyleSheet.hairlineWidth,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <RefreshCw size={13} color={colors.text} />
          <Text style={[styles.btnText, { color: colors.text }]}>
            {t('refresh')}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (isScanning && tracks.length === 0) {
    return (
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          { backgroundColor: bgSurface, borderColor: border },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: surface }]}>
          <ActivityIndicator size="small" color={accent} />
        </View>
        <View style={styles.meta}>
          <Text style={[styles.title, { color: colors.textSecondary }]}>
            {t('scanning')}
          </Text>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
