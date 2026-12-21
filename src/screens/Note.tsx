import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { canAdd, fromUtf8, utf8 } from '../core';
import { useApp } from '../state/AppContext';
import { Button, Header, IconButton, Screen } from '../ui/kit';
import { colors, fonts, space } from '../ui/theme';

export default function Note({ id }: { id?: string }) {
  const { vault, back, refresh, isPro, navigate } = useApp();
  const insets = useSafeAreaInsets();
  const existing = id ? vault?.items.find((i) => i.id === id) : undefined;
  const [title, setTitle] = useState(existing?.name ?? '');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const bodyRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (vault && existing) vault.readItem(existing.id).then((b) => setText(fromUtf8(b))).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!vault) return;
    setSaving(true);
    try {
      if (existing) {
        await vault.updateNote(existing.id, title.trim() || 'Untitled note', text);
      } else {
        const check = canAdd('note', vault.count, 1, isPro);
        if (!check.ok) {
          navigate({ name: 'paywall', feature: check.feature, source: 'limit' });
          return;
        }
        await vault.addItem({ kind: 'note', name: title.trim() || 'Untitled note', mime: 'text/plain', data: utf8(text) });
      }
      refresh();
      back();
    } catch (e) {
      Alert.alert('Could not save', String((e as Error).message));
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    existing && Alert.alert('Delete this note?', 'This can\u2019t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await vault?.deleteItems([existing.id]); refresh(); back(); } },
    ]);

  return (
    <Screen style={{ paddingTop: insets.top }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header
          title={existing ? 'Edit note' : 'New note'}
          left={<IconButton name="back" label="Back" onPress={back} />}
          right={existing ? <IconButton name="trash" label="Delete note" color={colors.danger} onPress={remove} /> : undefined}
        />
        <View style={{ flex: 1, paddingHorizontal: space(5), gap: space(3) }}>
          <TextInput
            testID="note-title"
            placeholder="Title"
            placeholderTextColor={colors.faint}
            value={title}
            onChangeText={setTitle}
            style={st.title}
            maxLength={200}
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => bodyRef.current?.focus()}
          />
          <TextInput
            ref={bodyRef}
            testID="note-body"
            placeholder="Passwords, recovery codes, seed phrases, anything private"
            placeholderTextColor={colors.faint}
            value={text}
            onChangeText={setText}
            style={st.body}
            multiline
            textAlignVertical="top"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            importantForAutofill="no"
          />
        </View>
        <View style={{ padding: space(5), paddingBottom: insets.bottom + space(4) }}>
          <Button testID="note-save" title="Save encrypted" icon="lock" onPress={save} busy={saving} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const st = StyleSheet.create({
  title: { fontFamily: fonts.serif, color: colors.text, fontSize: 30, paddingVertical: space(2), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  body: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 23, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
});
