import React, { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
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
import { colors, text as typo } from './src/ui/theme';
import { Button } from './src/ui/kit';
import { loadDemo, type DemoSetup } from './src/demo';

function Router() {
  const { ready, route, bootError, retryBoot } = useApp();
  if (bootError) {
    return (
      <View style={[st.splash, { padding: 32, gap: 16 }]} testID="boot-error">
        <Logo size={48} plain />
        <Text style={[typo.heading, { textAlign: 'center' }]}>Starlock couldn’t reach this phone’s secure storage.</Text>
        <Text style={[typo.small, { textAlign: 'center' }]}>Nothing was changed. Try again, or restart the phone if this keeps happening.</Text>
        <Button title="Try again" onPress={retryBoot} testID="boot-retry" />
      </View>
    );
  }
  if (!ready) return <View style={st.splash}><Logo size={64} plain /></View>;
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
  return <View style={[StyleSheet.absoluteFill, st.splash]} pointerEvents="none"><Logo size={64} plain /></View>;
}

export default function App() {
  const [demo, setDemo] = useState<DemoSetup | null | undefined>(Platform.OS === 'web' ? undefined : null);
  const [fontsReady, fontError] = useFonts({ InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  useEffect(() => {
    if (Platform.OS === 'web') loadDemo().then(setDemo).catch((e) => { console.error('demo failed', e); setDemo(null); });
  }, []);
  if (demo === undefined || (!fontsReady && !fontError)) return <View style={st.splash} />;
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
