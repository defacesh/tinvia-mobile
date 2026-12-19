import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import { Music2 } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
function candidatesFor(uri) {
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
    const list = uri ? candidatesFor(uri) : [];
    const current = list[idx] ?? null;
    useEffect(() => { setIdx(0); setMode('expo'); }, [uri]);
    if (!current) {
        return (<View style={[styles.fallback, { width: size, height: size, borderRadius: radius, backgroundColor: colors.surface2 }]}>
        <Music2 size={Math.round(size * 0.42)} color={colors.textTertiary}/>
      </View>);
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
        setIdx(list.length); // give up
    };
    if (mode === 'rn') {
        return (<RNImage source={{ uri: current }} style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.surface2 }} onError={onFail}/>);
    }
    return (<Image source={{ uri: current }} style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.surface2 }} contentFit="cover" transition={120} onError={onFail} cachePolicy="memory-disk"/>);
}
const styles = StyleSheet.create({
    fallback: { alignItems: 'center', justifyContent: 'center' },
});
