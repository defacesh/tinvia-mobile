import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { RootNavigator } from './src/app/RootNavigator';
function AppInner() {
    const { isDark } = useTheme();
    return (<>
      <StatusBar style={isDark ? 'light' : 'dark'}/>
      <RootNavigator />
    </>);
}
export default function App() {
    return (<GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppInner />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>);
}
