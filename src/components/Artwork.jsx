import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import { Music2 } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';

function candidatesFor(uri) {
  if (!uri || typeof uri !== 'string') return [];
  const out = [uri];
  const m = uri.match(/^content:\/\/media\/external\/audio\/albumart\/(\d+)$/);
  if (m) {
    out.push(`content://media/external/audio/albums/${m[1]}/albumart`);
    out.push(`content://media/external/audio/media/${m[1]}/albumart`);
  }
  const m2 = uri.match(/^content:\/\/media\/external\/audio\/media\/(\d+)\/albumart$/);
  if (m2) {
    out.push(`content://media/external/audio/albumart/${m2[1]}`);
  }
  return [...new Set(out)];
}

export function Artwork({ uri, size = 48, radius = 10 }) {
  const { colors } = useTheme();
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState('expo');

  const list = useMemo(() => candidatesFor(uri), [uri]);
  const current = list[idx] ?? null;

  useEffect(() => {
    setIdx(0);
    setMode('expo');
  }, [uri]);

  const surface = colors.surface2 || colors.surface1 || '#2C2C2E';
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.08)';
  const muted = colors.textTertiary || colors.textSecondary;

  const frameStyle = {
    width: size,
    height: size,
    borderRadius: radius,
    borderCurve: 'continuous',
    backgroundColor: surface,
  };

  if (!current) {
    return (
      <View style={[styles.fallback, frameStyle, { borderColor: border }]}>
        <Music2 size={Math.round(size * 0.42)} color={muted} />
      </View>
    );
  }

  const onFail = () => {
    if (mode === 'expo') {
      setMode('rn');
      return;
    }
    if (idx < list.length - 1) {
      setIdx(idx + 1);
      setMode('expo');
      return;
    }
    setIdx(list.length);
  };

  if (mode === 'rn') {
    return (
      <RNImage
        source={{ uri: current }}
        style={[frameStyle, styles.frameBorder, { borderColor: border }]}
        onError={onFail}
      />
    );
  }

  return (
    <Image
      source={{ uri: current }}
      style={[frameStyle, styles.frameBorder, { borderColor: border }]}
      contentFit="cover"
      transition={120}
      onError={onFail}
      cachePolicy="memory-disk"
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  frameBorder: {
    borderWidth: StyleSheet.hairlineWidth,
  },
});
