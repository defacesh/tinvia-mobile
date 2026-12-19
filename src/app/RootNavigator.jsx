import React, { useEffect } from 'react';
import { View, StyleSheet, Platform, PermissionsAndroid } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Music2, Search, Settings, ListMusic } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MiniPlayer } from '../components/MiniPlayer';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { PlaylistsScreen } from '../screens/PlaylistsScreen';
import { PlaylistDetailScreen } from '../screens/PlaylistDetailScreen';
import { AlbumDetailScreen } from '../screens/AlbumDetailScreen';
import { ArtistDetailScreen } from '../screens/ArtistDetailScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { HealthScreen } from '../screens/HealthScreen';
import { NowPlayingScreen } from '../screens/NowPlayingScreen';
import { QueueScreen } from '../screens/QueueScreen';
import { usePlayerSync } from '../player/usePlayerSync';
import { listenForOpenedFiles } from '../library/openFile';
import { pause } from '../player/controller';
import { useT } from '../i18n/strings';
import { navigationRef } from './navigation';
import { scanDeviceLibrary } from '../library/scanner';
import { loadTracksFromDb } from '../library/db';
import { useLibraryStore } from '../store/libraryStore';
import { useSettingsStore } from '../store/settingsStore';
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
function Tabs({ navigation }) {
    const { colors } = useTheme();
    const t = useT();
    const miniPlayerStyle = useSettingsStore((s) => s.miniPlayerStyle);
    const navBarStyle = useSettingsStore((s) => s.navBarStyle);
    const isFloating = miniPlayerStyle === 'floating' || miniPlayerStyle === 'compact';
    const tabBarStyle = navBarStyle === 'floating'
        ? {
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 12,
            height: 64,
            borderRadius: 22,
            backgroundColor: colors.bgSurface,
            borderTopColor: 'transparent',
            borderColor: colors.border,
            borderWidth: 1,
            paddingBottom: 8,
            paddingTop: 8,
            elevation: 8,
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
        }
        : navBarStyle === 'compact'
            ? { backgroundColor: colors.bgSurface, borderTopColor: colors.border, height: 56, paddingBottom: 6, paddingTop: 6 }
            : { backgroundColor: colors.bgSurface, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 8 };
    return (<View style={styles.flex}>
      <Tab.Navigator screenOptions={{
            headerShown: false,
            tabBarStyle,
            tabBarShowLabel: navBarStyle !== 'compact',
            tabBarActiveTintColor: colors.accent,
            tabBarInactiveTintColor: colors.textTertiary,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        }}>
        <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home'), tabBarIcon: ({ color, size }) => <Home color={color} size={size}/> }}/>
        <Tab.Screen name="Library" component={LibraryScreen} options={{ title: t('library'), tabBarIcon: ({ color, size }) => <Music2 color={color} size={size}/> }}/>
        <Tab.Screen name="Playlists" options={{ title: t('playlists'), tabBarIcon: ({ color, size }) => <ListMusic color={color} size={size}/> }}>
          {() => <PlaylistsScreen onOpenPlaylist={(playlistId) => navigation.navigate('PlaylistDetail', { playlistId })}/>}
        </Tab.Screen>
        <Tab.Screen name="Search" component={SearchScreen} options={{ title: t('search'), tabBarIcon: ({ color, size }) => <Search color={color} size={size}/> }}/>
        <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: t('settings'), tabBarIcon: ({ color, size }) => <Settings color={color} size={size}/> }}/>
      </Tab.Navigator>
      <MiniPlayer variant={miniPlayerStyle} bottomOffset={isFloating ? (navBarStyle === 'floating' ? 86 : 64) : 0} onOpen={() => navigation.navigate('NowPlaying')}/>
    </View>);
}
export function RootNavigator() {
    const { colors, isDark } = useTheme();
    const t = useT();
    usePlayerSync();
    useEffect(() => {
        return listenForOpenedFiles();
    }, []);
    useEffect(() => {
        // Fast boot: hydrate from SQLite, then refresh scan only when stale.
        let cancelled = false;
        let timer = null;
        (async () => {
            try {
                const cached = loadTracksFromDb();
                if (!cancelled && cached.length > 0 && useLibraryStore.getState().tracks.length === 0) {
                    useLibraryStore.getState().setTracks(cached);
                }
            }
            catch (e) {
                console.warn('[Tinvia] db load failed:', e);
            }
            if (cancelled)
                return;
            const lastScanAt = useLibraryStore.getState().lastScanAt;
            const stale = !lastScanAt || (Date.now() - lastScanAt > 10 * 60 * 1000);
            const hasTracks = useLibraryStore.getState().tracks.length > 0;
            if (!hasTracks || stale) {
                // Defer scan so first paint/navigation is not blocked by JS work.
                timer = setTimeout(() => { if (!cancelled)
                    void scanDeviceLibrary(); }, hasTracks ? 1200 : 0);
            }
        })();
        return () => { cancelled = true; if (timer)
            clearTimeout(timer); };
    }, []);
    const sleepTimerEndsAt = useSettingsStore((s) => s.sleepTimerEndsAt);
    useEffect(() => {
        if (!sleepTimerEndsAt)
            return;
        const remaining = sleepTimerEndsAt - Date.now();
        if (remaining <= 0) {
            useSettingsStore.getState().setSleepTimer(null);
            void pause();
            return;
        }
        const timer = setTimeout(() => {
            useSettingsStore.getState().setSleepTimer(null);
            void pause();
        }, remaining);
        return () => clearTimeout(timer);
    }, [sleepTimerEndsAt]);
    useEffect(() => {
        if (Platform.OS === 'android' && Platform.Version >= 33) {
            void PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(() => { });
        }
    }, []);
    const navTheme = {
        ...(isDark ? DarkTheme : DefaultTheme),
        colors: {
            ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
            background: colors.bg,
            card: colors.bgSurface,
            text: colors.text,
            border: colors.border,
            primary: colors.accent,
        },
    };
    return (<NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs}/>
        <Stack.Screen name="NowPlaying" component={NowPlayingScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}/>
        <Stack.Screen name="Queue" component={QueueScreen} options={{ presentation: 'modal', headerShown: true, title: t('queue') }}/>
        <Stack.Screen name="PlaylistDetail" options={{ animation: 'slide_from_right' }}>
          {(props) => (<PlaylistDetailScreen playlistId={props.route.params.playlistId} onBack={() => props.navigation.goBack()}/>)}
        </Stack.Screen>
        <Stack.Screen name="AlbumDetail" options={{ animation: 'slide_from_right' }}>
          {(props) => (<AlbumDetailScreen albumId={props.route.params.albumId} onBack={() => props.navigation.goBack()}/>)}
        </Stack.Screen>
        <Stack.Screen name="Profile" options={{ animation: 'slide_from_right' }}>
          {(props) => <ProfileScreen onBack={() => props.navigation.goBack()}/>}
        </Stack.Screen>
        <Stack.Screen name="Health" options={{ animation: 'slide_from_right' }}>
          {(props) => <HealthScreen onBack={() => props.navigation.goBack()}/>}
        </Stack.Screen>
        <Stack.Screen name="ArtistDetail" options={{ animation: 'slide_from_right' }}>
          {(props) => (<ArtistDetailScreen artistId={props.route.params.artistId} onBack={() => props.navigation.goBack()} onOpenAlbum={(albumId) => props.navigation.navigate('AlbumDetail', { albumId })}/>)}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>);
}
const styles = StyleSheet.create({
    flex: { flex: 1 },
});
