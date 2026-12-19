import React from 'react';
import { Image } from 'expo-image';

export function Logo({ size = 24, radius, style }) {
  return (
    <Image
      source={require('../../assets/logo.png')}
      style={[
        { width: size, height: size, borderRadius: typeof radius === 'number' ? radius : Math.round(size * 0.28) },
        style,
      ]}
      contentFit="cover"
      accessibilityLabel="TINVIA"
      cachePolicy="memory-disk"
    />
  );
}
