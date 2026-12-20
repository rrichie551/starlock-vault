import React, { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/state/AppContext';
import Onboarding from './src/screens/Onboarding';
import Lock from './src/screens/Lock';
import VaultScreen from './src/screens/Vault';
import Viewer from './src/screens/Viewer';
import Note from './src/screens/Note';
import Settings from './src/screens/Settings';
import Paywall from './src/screens/Paywall';
import Backup from './src/screens/Backup';
import { Logo } from './src/ui/Icon';
import { colors } from './src/ui/theme';
import { loadDemo, type DemoSetup } from './src/demo';

function Router() {
  const { ready, route } = useApp();
  if (!ready) return <View style={st.splash}><Logo size={72} /></View>;
  switch (route.name) {
    case 'onboarding': return <Onboarding />;
    case 'lock': return <Lock />;
    case 'vault': return <VaultScreen />;
    case 'viewer': return <Viewer id={route.id} />;
    case 'note': return <Note id={route.id} />;
    case 'settings': return <Settings />;
    case 'paywall': return <Paywall feature={route.feature} source={route.source} />;
    case 'backup': return <Backup />;
  }
}

/** Covers the screen in the app switcher so vault contents never show in the preview. */
function PrivacyCover() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setHidden(s !== 'active'));
    return () => sub.remove();
  }, []);
  if (!hidden) return null;
  return <View style={[StyleSheet.absoluteFill, st.splash]} pointerEvents="none"><Logo size={72} /></View>;
}

export default function App() {
  const [demo, setDemo] = useState<DemoSetup | null | undefined>(Platform.OS === 'web' ? undefined : null);
  useEffect(() => {
    if (Platform.OS === 'web') loadDemo().then(setDemo).catch((e) => { console.error('demo failed', e); setDemo(null); });
  }, []);
  if (demo === undefined) return <View style={st.splash} />;
  return (
    <SafeAreaProvider>
      <AppProvider initial={demo ?? undefined}>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <Router />
          <PrivacyCover />
        </View>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
});
