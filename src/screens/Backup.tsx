import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBackup, readBackup } from '../core';
import { random } from '../platform/random';
import { readUri, saveExportFile, deleteTempFile } from '../platform/blobs';
import { useApp } from '../state/AppContext';
import { Button, Card, Header, IconButton, Screen } from '../ui/kit';
import { colors, fonts, radius, space, text } from '../ui/theme';

export default function Backup() {
  const { vault, back, refresh, items } = useApp();
  const insets = useSafeAreaInsets();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const exportNow = async () => {
    if (!vault) return;
    if (pw.length < 8) return Alert.alert('Use at least 8 characters');
    if (pw !== pw2) return Alert.alert('The passwords don\u2019t match');
    setBusy('export');
    try {
      const file = await createBackup(vault, pw, random);
      const uri = saveExportFile(`Starlock-backup-${new Date().toISOString().slice(0, 10)}.starlock`, file);
      await Sharing.shareAsync(uri, { dialogTitle: 'Save your encrypted backup', mimeType: 'application/octet-stream' });
      setTimeout(() => deleteTempFile(uri), 120_000);
      setPw('');
      setPw2('');
    } catch (e) {
      Alert.alert('Backup failed', String((e as Error).message));
    } finally {
      setBusy(null);
    }
  };

  const importNow = async () => {
    if (!vault) return;
    if (!pw) return Alert.alert('Enter the backup password first');
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (res.canceled) return;
    setBusy('import');
    try {
      const restored = await readBackup(await readUri(res.assets[0].uri), pw);
      for (const r of restored) await vault.addItem(r);
      refresh();
      Alert.alert('Restored', `${restored.length} item(s) were added to this vault.`);
      setPw('');
    } catch (e) {
      Alert.alert('Could not restore', String((e as Error).message));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen style={{ paddingTop: insets.top }}>
      <Header title="Encrypted backup" left={<IconButton name="back" label="Back" onPress={back} />} />
      <ScrollView contentContainerStyle={{ padding: space(5), gap: space(4), paddingBottom: insets.bottom + space(8) }} keyboardShouldPersistTaps="handled">
        <Text style={st.p}>A backup is one file that holds this vault{'\u2019'}s {items.length} item(s), encrypted with a password you choose. Save it to Files, iCloud Drive or Google Drive. Without the password, nobody can open it.</Text>
        <Card style={{ padding: space(4), gap: space(3) }}>
          <TextInput testID="backup-pw" style={st.input} placeholder="Backup password" placeholderTextColor={colors.faint} secureTextEntry value={pw} onChangeText={setPw} autoCapitalize="none" autoComplete="off" />
          <TextInput testID="backup-pw2" style={st.input} placeholder="Repeat password (for export)" placeholderTextColor={colors.faint} secureTextEntry value={pw2} onChangeText={setPw2} autoCapitalize="none" autoComplete="off" />
          <Button title="Export backup" icon="upload" onPress={exportNow} busy={busy === 'export'} disabled={!!busy} />
          <Button kind="secondary" title="Restore from a backup" icon="download" onPress={importNow} busy={busy === 'import'} disabled={!!busy} />
        </Card>
        <View>
          <Text style={st.hint}>Restoring adds the backup{'\u2019'}s items to the vault that{'\u2019'}s open now.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  p: { ...text.body, fontSize: 15, lineHeight: 23 },
  hint: { ...text.small, color: colors.faint },
  input: { fontFamily: fonts.regular, backgroundColor: colors.bg2, color: colors.text, borderRadius: radius.md, paddingHorizontal: space(4), paddingVertical: space(3.5), fontSize: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
});
