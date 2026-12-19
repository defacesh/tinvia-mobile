import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, Linking } from 'react-native';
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

  if (hasPermission === false) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        <AlertTriangle size={18} color={colors.accent} />
        <View style={styles.meta}>
          <Text style={[styles.title, { color: colors.text }]}>{t('permissionNeeded')}</Text>
        </View>
        <Pressable
          onPress={() => { if (canAskAgain) { void requestAudioPermission(); } else { void Linking.openSettings(); } }}
          style={[styles.btn, { backgroundColor: colors.accent }]}
        >
          {canAskAgain ? <RefreshCw size={14} color={colors.accentContrast} /> : <Settings size={14} color={colors.accentContrast} />}
          <Text style={[styles.btnText, { color: colors.accentContrast }]}>
            {canAskAgain ? t('grantPermission') : t('openSettings')}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (scanError) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        <AlertTriangle size={18} color={colors.danger} />
        <View style={styles.meta}>
          <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{scanError}</Text>
        </View>
        <Pressable onPress={() => { void scanDeviceLibrary(); }} style={[styles.btn, { backgroundColor: colors.surface1, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
          <RefreshCw size={14} color={colors.text} />
          <Text style={[styles.btnText, { color: colors.text }]}>{t('refresh')}</Text>
        </Pressable>
      </View>
    );
  }

  if (isScanning && tracks.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={[styles.title, { color: colors.textSecondary, marginLeft: 6 }]}>{t('scanning')}</Text>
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
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  meta: { flex: 1, minWidth: 0 },
  title: { fontSize: 12, lineHeight: 17 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  btnText: { fontSize: 12, fontWeight: '700' },
});
