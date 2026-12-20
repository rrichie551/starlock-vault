import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import * as StoreReview from 'expo-store-review';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FREE_ITEM_LIMIT, type VaultItem } from '../core';
import { pickFiles, pickMedia, takePhoto } from '../platform/media';
import { useApp } from '../state/AppContext';
import { thumbUri } from '../state/thumbs';
import { Header, IconButton, Screen } from '../ui/kit';
import { Icon, type IconName } from '../ui/Icon';
import { colors, MAX_CONTENT, MAX_GRID, radius, space } from '../ui/theme';

export function columnsFor(width: number) {
  const w = Math.min(width, MAX_GRID);
  return Math.max(3, Math.min(8, Math.floor(w / 125)));
}

const KIND_ICON: Record<VaultItem['kind'], IconName> = { photo: 'image', video: 'video', file: 'file', note: 'note' };

function Tile({ item, size, selected, onPress, onLongPress }: { item: VaultItem; size: number; selected: boolean; onPress: () => void; onLongPress: () => void }) {
  const { vault } = useApp();
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (vault && item.thumb) thumbUri(vault, item.id).then((u) => alive && setUri(u)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [vault, item.id, item.thumb]);
  return (
    <Pressable
      testID={`tile-${item.name}`}
      accessibilityRole="button"
      accessibilityLabel={`${item.kind} ${item.name}`}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [st.tile, { width: size, height: size, opacity: pressed ? 0.8 : 1 }]}
    >
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={st.tileIcon}>
          <Icon name={KIND_ICON[item.kind]} color={colors.gold} size={28} />
          <Text style={st.tileName} numberOfLines={2}>{item.name}</Text>
        </View>
      )}
      {item.kind === 'video' ? <View style={st.badge}><Icon name="video" size={14} /></View> : null}
      {selected ? <View style={st.selected}><Icon name="check" color="#1A1300" size={18} /></View> : null}
    </Pressable>
  );
}

export default function VaultScreen() {
  const { items, vault, isPro, navigate, lock, importPicked, importing, requirePro, refresh, prefs, setPrefs } = useApp();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const cols = columnsFor(width);
  const gap = 3;
  const contentW = Math.min(width, MAX_GRID);
  const tile = Math.floor((contentW - gap * (cols + 1)) / cols);
  const selecting = selected.length > 0;

  const nearLimit = !isPro && items.length >= FREE_ITEM_LIMIT - 10;
  const showNudge = nearLimit && Date.now() - prefs.nudgeDismissedAt > 3 * 86400_000;

  // Soft paywall once the vault holds a few things (people pay once there's something worth protecting),
  // and a one-time rating request for engaged users. Neither blocks anything.
  useEffect(() => {
    if (importing) return;
    if (!isPro && !prefs.sawLaunchPaywall && items.length >= 3) {
      setPrefs({ sawLaunchPaywall: true });
      navigate({ name: 'paywall', source: 'launch' });
    } else if (Platform.OS !== 'web' && !prefs.reviewAskedAt && prefs.opens >= 5 && items.length >= 5) {
      setPrefs({ reviewAskedAt: Date.now() });
      StoreReview.isAvailableAsync().then((ok) => (ok ? StoreReview.requestReview() : undefined)).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, importing]);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const add = async (what: 'media' | 'camera' | 'files' | 'note') => {
    setSheet(false);
    if (what === 'note') return navigate({ name: 'note' });
    if (what === 'files' && !requirePro('files', 'add-files')) return;
    const picked = what === 'media' ? await pickMedia(true) : what === 'camera' ? await takePhoto() : await pickFiles();
    if (picked === null) {
      Alert.alert('Permission needed', 'Allow access in Settings to add items.');
      return;
    }
    await importPicked(picked);
  };

  const remove = () => {
    Alert.alert(`Delete ${selected.length} item(s)?`, 'They will be erased from this vault. This can\u2019t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await vault?.deleteItems(selected);
          setSelected([]);
          refresh();
        },
      },
    ]);
  };

  const title = useMemo(() => (selecting ? `${selected.length} selected` : 'Vault'), [selecting, selected.length]);

  return (
    <Screen wide style={{ paddingTop: insets.top }}>
      <Header
        title={title}
        left={selecting ? <IconButton name="close" label="Cancel selection" onPress={() => setSelected([])} /> : <IconButton testID="lock-button" name="lock" label="Lock" onPress={lock} />}
        right={selecting ? <IconButton name="trash" label="Delete selected" color={colors.danger} onPress={remove} /> : <IconButton testID="settings-button" name="gear" label="Settings" onPress={() => navigate({ name: 'settings' })} />}
      />
      {importing ? (
        <View style={st.progressWrap}>
          <Text style={st.progressText}>Encrypting {importing.done} of {importing.total}…</Text>
          <View style={st.progressTrack}><View style={[st.progressBar, { width: `${(importing.done / importing.total) * 100}%` }]} /></View>
        </View>
      ) : null}
      {showNudge ? (
        <Pressable style={st.nudge} onPress={() => navigate({ name: 'paywall', feature: 'unlimited', source: 'nudge' })} testID="nudge">
          <Icon name="star" color={colors.gold} size={20} />
          <Text style={st.nudgeText}>{Math.max(0, FREE_ITEM_LIMIT - items.length)} free spaces left in this vault. Go unlimited with Pro.</Text>
          <IconButton name="close" label="Dismiss" onPress={() => setPrefs({ nudgeDismissedAt: Date.now() })} />
        </Pressable>
      ) : null}
      {items.length === 0 ? (
        <View style={st.empty} testID="empty-vault">
          <View style={st.emptyIcon}><Icon name="shield" size={40} color={colors.gold} /></View>
          <Text style={st.emptyTitle}>{vault?.isNew ? 'This vault is empty' : 'Nothing here yet'}</Text>
          <Text style={st.emptyBody}>Add photos, videos, files or notes. They're encrypted before they're saved.</Text>
          <Text style={st.emptyHint}>Every pattern opens its own vault. If you expected to see your files, lock and draw your usual pattern.</Text>
        </View>
      ) : (
        <FlatList
          key={cols}
          testID="vault-grid"
          data={items}
          numColumns={cols}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: gap, paddingBottom: insets.bottom + 120 }}
          columnWrapperStyle={{ gap }}
          ItemSeparatorComponent={() => <View style={{ height: gap }} />}
          renderItem={({ item }) => (
            <Tile
              item={item}
              size={tile}
              selected={selected.includes(item.id)}
              onPress={() => (selecting ? toggle(item.id) : item.kind === 'note' ? navigate({ name: 'note', id: item.id }) : navigate({ name: 'viewer', id: item.id }))}
              onLongPress={() => toggle(item.id)}
            />
          )}
        />
      )}
      {!selecting ? (
        <Pressable testID="add-button" accessibilityRole="button" accessibilityLabel="Add to vault" onPress={() => setSheet(true)} style={[st.fab, { bottom: insets.bottom + space(6) }]}>
          <Icon name="plus" color="#1A1300" size={28} />
        </Pressable>
      ) : null}
      <Modal visible={sheet} transparent animationType="fade" onRequestClose={() => setSheet(false)}>
        <Pressable style={st.backdrop} onPress={() => setSheet(false)}>
          <View style={[st.sheet, { paddingBottom: insets.bottom + space(4) }]}>
            <Text style={st.sheetTitle}>Add to vault</Text>
            {([
              ['media', 'image', 'Photos & videos', isPro ? undefined : 'Videos need Pro'],
              ['camera', 'camera', 'Take a photo', 'Goes straight into the vault, never to Photos'],
              ['files', 'file', 'Files & documents', isPro ? 'PDFs, IDs, wallet backups' : 'Pro'],
              ['note', 'note', 'Secure note', 'Passwords, seed phrases, codes'],
            ] as const).map(([k, icon, label, detail]) => (
              <Pressable key={k} testID={`add-${k}`} style={st.sheetRow} onPress={() => add(k)}>
                <View style={st.sheetIcon}><Icon name={icon} color={colors.gold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.sheetLabel}>{label}</Text>
                  {detail ? <Text style={st.sheetDetail}>{detail}</Text> : null}
                </View>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const st = StyleSheet.create({
  tile: { borderRadius: 6, overflow: 'hidden', backgroundColor: colors.surface },
  tileIcon: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 6 },
  tileName: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  badge: { position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 3 },
  selected: { position: 'absolute', right: 6, top: 6, backgroundColor: colors.gold, borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(8), gap: space(3) },
  emptyIcon: { width: 84, height: 84, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  emptyBody: { color: colors.muted, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  emptyHint: { color: colors.faint, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: space(2) },
  fab: { position: 'absolute', alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: MAX_CONTENT, backgroundColor: colors.bg2, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space(5), gap: space(1) },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: space(2) },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3) },
  sheetIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  sheetLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  sheetDetail: { color: colors.muted, fontSize: 13, marginTop: 2 },
  progressWrap: { paddingHorizontal: space(4), paddingBottom: space(3) },
  progressText: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.surface2, overflow: 'hidden' },
  progressBar: { height: 4, backgroundColor: colors.gold },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: space(2), marginHorizontal: space(3), marginBottom: space(2), paddingLeft: space(3), borderRadius: radius.md, backgroundColor: colors.surface },
  nudgeText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 19, paddingVertical: space(2) },
});
