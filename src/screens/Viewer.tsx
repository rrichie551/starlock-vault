import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toBase64, type VaultItem } from '../core';
import { deleteTempFile, writeTempFile } from '../platform/blobs';
import { shareDecrypted } from '../platform/media';
import { useApp } from '../state/AppContext';
import { Button, Header, IconButton, Screen } from '../ui/kit';
import { Icon } from '../ui/Icon';
import { colors, fonts, space, text } from '../ui/theme';

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

function VideoPane({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (p) => {
    p.loop = false;
  });
  return <VideoView player={player} style={{ flex: 1 }} contentFit="contain" nativeControls />;
}

export default function Viewer({ id }: { id: string }) {
  const { vault, items, back, refresh } = useApp();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const item: VaultItem | undefined = items.find((i) => i.id === id);
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!vault || !item) return;
    let uri: string | null = null;
    let alive = true;
    if (item.kind === 'photo' || item.kind === 'video') {
      vault.readItem(item.id).then((data) => {
        if (!alive) return;
        uri = item.kind === 'photo' ? `data:${item.mime || 'image/jpeg'};base64,` + toBase64(data) : writeTempFile(item.name, data);
        setSrc(uri);
      }).catch(() => Alert.alert('Could not open this item'));
    }
    return () => {
      alive = false;
      if (uri && item.kind === 'video') deleteTempFile(uri);
    };
  }, [vault, item]);

  if (!item || !vault) return null;

  const share = async () => {
    setBusy(true);
    try {
      await shareDecrypted(item.name, item.mime, await vault.readItem(item.id));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete this item?', 'It will be erased from this vault. This can\u2019t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await vault.deleteItems([item.id]); refresh(); back(); } },
    ]);

  return (
    <Screen style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Header
        title={item.name}
        left={<IconButton name="back" label="Back" onPress={back} testID="viewer-back" />}
        right={<View style={{ flexDirection: 'row' }}><IconButton name="share" label="Export or share" onPress={share} /><IconButton name="trash" label="Delete" color={colors.danger} onPress={remove} /></View>}
      />
      <View style={{ flex: 1 }}>
        {item.kind === 'photo' ? (
          src ? (
            <ScrollView maximumZoomScale={5} minimumZoomScale={1} centerContent contentContainerStyle={{ flexGrow: 1 }} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
              <Image source={{ uri: src }} style={{ width, height: height - insets.top - insets.bottom - 60 }} contentFit="contain" />
            </ScrollView>
          ) : <ActivityIndicator style={{ flex: 1 }} color={colors.gold} />
        ) : item.kind === 'video' ? (
          src ? <VideoPane uri={src} /> : <ActivityIndicator style={{ flex: 1 }} color={colors.gold} />
        ) : (
          <View style={st.file}>
            <View style={st.fileIcon}><Icon name="file" size={36} color={colors.accent} /></View>
            <Text style={st.fileName}>{item.name}</Text>
            <Text style={st.fileMeta}>{formatBytes(item.size)} · added {new Date(item.createdAt).toLocaleDateString()}</Text>
            <View style={{ alignSelf: 'stretch', marginTop: space(6) }}>
              <Button title="Open or share a copy" icon="share" onPress={share} busy={busy} />
            </View>
            <Text style={st.fileHint}>Starlock decrypts a temporary copy for the app you choose, then deletes it.</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  file: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space(8), gap: space(2) },
  fileIcon: { width: 88, height: 88, borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', marginBottom: space(4) },
  fileName: { fontFamily: fonts.serif, color: colors.text, fontSize: 28, textAlign: 'center' },
  fileMeta: { ...text.small },
  fileHint: { ...text.small, color: colors.faint, textAlign: 'center', marginTop: space(3) },
});
