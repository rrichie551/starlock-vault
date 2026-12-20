import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { restore } from '../purchases';
import { useApp } from '../state/AppContext';
import { Card, Header, IconButton, Row, Screen } from '../ui/kit';
import { colors, space } from '../ui/theme';
import { LINKS } from '../config/links';
import { formatBytes } from './Viewer';

export const bioName = Platform.OS === 'ios' ? 'Face ID' : 'Fingerprint unlock';

const LOCK_OPTIONS = [
  { s: 0, label: 'Immediately' },
  { s: 60, label: 'After 1 minute' },
  { s: 300, label: 'After 5 minutes' },
];

function Toggle({ value, onChange, testID }: { value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  return <Switch testID={testID} value={value} onValueChange={onChange} trackColor={{ true: colors.gold, false: colors.line }} thumbColor="#fff" />;
}

export default function Settings() {
  const { back, isPro, navigate, prefs, setPrefs, quickOn, setQuick, vault, items, lock, requirePro } = useApp();
  const insets = useSafeAreaInsets();
  const [bioOk, setBioOk] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setBioOk((await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync()));
      } catch {
        setBioOk(false);
      }
    })();
  }, []);

  const toggleQuick = async (on: boolean) => {
    if (on && !requirePro('faceId', 'settings')) return;
    if (on) {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: `Turn on ${bioName}` });
      if (!r.success) return;
    }
    await setQuick(on);
  };

  const nextLock = () => {
    const i = LOCK_OPTIONS.findIndex((o) => o.s === prefs.autoLockSeconds);
    setPrefs({ autoLockSeconds: LOCK_OPTIONS[(i + 1) % LOCK_OPTIONS.length].s });
  };

  const erase = () =>
    Alert.alert('Erase this vault?', `All ${items.length} item(s) in this vault will be permanently deleted. Other vaults are not affected.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Erase', style: 'destructive', onPress: async () => {
          if (quickOn) await setQuick(false);
          await vault?.wipe();
          lock();
        },
      },
    ]);

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen style={{ paddingTop: insets.top }}>
      <Header title="Settings" left={<IconButton name="back" label="Back" onPress={back} testID="settings-back" />} />
      <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: insets.bottom + space(8), gap: space(5) }}>
        <Card>
          {isPro ? (
            <Row icon="star" title="Starlock Pro" detail="Thanks for your support. Everything is unlocked." />
          ) : (
            <Row testID="settings-upgrade" icon="star" title="Upgrade to Pro" detail="Unlimited items, videos, files, backups" onPress={() => navigate({ name: 'paywall', source: 'settings' })} />
          )}
        </Card>

        <View>
          <Text style={st.section}>Security</Text>
          <Card>
            <Row icon="face" title={bioName} detail={bioOk ? 'Opens this vault. Other vaults still need their pattern.' : 'Set up biometrics in your phone settings first'} right={<Toggle value={quickOn} onChange={toggleQuick} testID="toggle-quick" />} />
            <Row icon="lock" title="Auto-lock" detail={LOCK_OPTIONS.find((o) => o.s === prefs.autoLockSeconds)?.label ?? 'Immediately'} onPress={nextLock} />
            <Row icon="eyeoff" title="Block screenshots" detail="Hides the vault from screenshots and screen recording" right={<Toggle value={prefs.blockScreenshots} onChange={(v) => setPrefs({ blockScreenshots: v })} />} />
            {Platform.OS === 'ios' ? <Row icon="image" title="Offer to remove originals" detail="After importing, ask to delete them from Photos" right={<Toggle value={prefs.offerDeleteOriginals} onChange={(v) => setPrefs({ offerDeleteOriginals: v })} />} /> : null}
          </Card>
        </View>

        <View>
          <Text style={st.section}>This vault</Text>
          <Card>
            <Row icon="grid" title={`${items.length} item(s)`} detail={`${formatBytes(vault?.totalBytes ?? 0)} encrypted on this device`} />
            <Row testID="settings-backup" icon="download" title="Encrypted backup" detail="Export or restore a password-locked backup file" onPress={() => requirePro('backup', 'settings') && navigate({ name: 'backup' })} />
            <Row icon="trash" title="Erase this vault" danger onPress={erase} />
          </Card>
        </View>

        <View>
          <Text style={st.section}>How Starlock works</Text>
          <Card style={{ padding: space(4) }}>
            <Text style={st.p}>Every pattern you draw opens its own vault. There are no wrong patterns, and nothing on your phone shows how many vaults exist or what they hold.</Text>
            <Text style={st.p}>Files are encrypted with XChaCha20-Poly1305 using a key made from your pattern and a secret kept in your phone{'\u2019'}s secure hardware. No account, no cloud, no servers.</Text>
            <Text style={st.p}>That also means nobody can reset a forgotten pattern, including us. Keep a note of it somewhere safe, and make encrypted backups.</Text>
          </Card>
        </View>

        <Card>
          <Row icon="star" title="Restore purchases" onPress={async () => { const ok = await restore(); Alert.alert(ok ? 'Pro restored' : 'Nothing to restore'); }} />
          <Row icon="shield" title="Privacy policy" onPress={() => Linking.openURL(LINKS.privacy)} />
          <Row icon="file" title="Terms of use" onPress={() => Linking.openURL(LINKS.terms)} />
          <Row icon="note" title="Contact support" onPress={() => Linking.openURL(LINKS.support)} />
        </Card>
        <Text style={st.version}>Starlock {version}</Text>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  section: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: space(2), marginLeft: space(1) },
  p: { color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: space(2) },
  version: { color: colors.faint, fontSize: 12, textAlign: 'center' },
});
