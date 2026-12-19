import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Music2, ListMusic, Search, Settings } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useSettingsStore } from '../store/settingsStore';

const ICONS = {
  Home,
  Library: Music2,
  Playlists: ListMusic,
  Search,
  Settings,
};

// Single source of truth for tab-bar geometry (shared with the mini player).
export const TAB_BAR_METRICS = {
  default: { height: 64, top: 0, gap: 0 },
  compact: { height: 52, top: 0, gap: 0 },
  floating: { height: 60, top: 6, gap: 10 },
};

// Vertical space the bar reserves, including the safe-area inset.
export function tabBarSpace(styleId, insetsBottom = 0) {
  const m = TAB_BAR_METRICS[styleId] ?? TAB_BAR_METRICS.default;
  return { ...m, reserved: insetsBottom + m.top + m.height + m.gap };
}

export function TinviaTabBar({ state, descriptors, navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styleId = useSettingsStore((s) => s.navBarStyle);
  const [barWidth, setBarWidth] = useState(0);
  const indicator = useRef(new Animated.Value(state.index)).current;

  useEffect(() => {
    Animated.spring(indicator, {
      toValue: state.index,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start();
  }, [state.index, indicator]);

  const count = state.routes.length;
  const itemWidth = barWidth > 0 && count > 0 ? barWidth / count : 0;
  const maxIndex = Math.max(1, count - 1);
  const slide = indicator.interpolate({
    inputRange: [0, maxIndex],
    outputRange: [0, itemWidth * maxIndex],
    extrapolate: 'clamp',
  });

  const isDock = styleId === 'floating';
  const isRail = styleId === 'compact';
  const metrics = TAB_BAR_METRICS[styleId] ?? TAB_BAR_METRICS.default;

  const accent = colors.accent || '#A78BFA';
  const accentSoft = colors.accentSoft || `${accent}22`;
  const border = colors.borderSubtle || colors.border || 'rgba(255,255,255,0.12)';
  const surface = colors.bgSurface || colors.surface1 || '#1C1C1E';

  const indicatorSize = isDock
    ? Math.min(44, Math.max(0, itemWidth - 16))
    : isRail
      ? 5
      : Math.max(0, itemWidth - 12);
  const indicatorLeft = isDock
    ? Math.max(0, (itemWidth - indicatorSize) / 2)
    : isRail
      ? Math.max(0, (itemWidth - indicatorSize) / 2)
      : 6;
  const indicatorTop = isDock ? 8 : isRail ? undefined : 10;
  const indicatorBottom = isDock ? undefined : isRail ? 6 : 10;

  return (
    <View
      style={[
        styles.shell,
        isDock ? [styles.shellDock, { paddingHorizontal: 16, paddingTop: metrics.top }] : null,
        { paddingBottom: insets.bottom + (isDock ? metrics.gap : 0) },
        !isDock && {
          backgroundColor: surface,
          borderTopColor: border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View
        onLayout={(e) => {
          const w = e.nativeEvent?.layout?.width ?? 0;
          if (w > 0 && w !== barWidth) setBarWidth(w);
        }}
        style={[
          styles.row,
          isDock && [
            styles.dock,
            { backgroundColor: surface, borderColor: border, shadowColor: '#000' },
          ],
          { height: metrics.height },
        ]}
      >
        {barWidth > 0 && indicatorSize > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              {
                width: indicatorSize,
                left: indicatorLeft,
                top: indicatorTop,
                bottom: indicatorBottom,
                borderRadius: isDock ? indicatorSize / 2 : isRail ? 999 : 18,
                backgroundColor: isRail ? accent : accentSoft,
                transform: [{ translateX: slide }],
              },
            ]}
          />
        ) : null}

        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const Icon = ICONS[route.name] ?? Home;
          const color = focused ? accent : colors.textTertiary;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.72 : 1 }]}
            >
              <Icon size={isRail ? 21 : 22} color={color} strokeWidth={focused ? 2.3 : 1.9} />
              {!isRail ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    { color, opacity: focused ? 1 : 0.65, fontWeight: focused ? '700' : '500' },
                  ]}
                >
                  {label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { width: '100%' },
  // Floating dock overlays the content instead of reserving a solid strip.
  shellDock: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', position: 'relative' },
  dock: {
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    elevation: 8,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  indicator: { position: 'absolute' },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 2 },
  label: { fontSize: 10, letterSpacing: 0.15 },
});
