import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, space, MAX_CONTENT, MAX_GRID } from './theme';
import { Icon, type IconName } from './Icon';

export function Screen({ children, style, wide }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; wide?: boolean }) {
  return (
    <View style={s.screen}>
      <View style={[s.inner, wide && { maxWidth: MAX_GRID }, style]}>{children}</View>
    </View>
  );
}

export function Button({
  title, onPress, kind = 'primary', icon, busy, disabled, testID,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; testID?: string;
}) {
  const bg = kind === 'primary' ? colors.gold : kind === 'secondary' ? colors.surface2 : kind === 'danger' ? '#3A1D2C' : 'transparent';
  const fg = kind === 'primary' ? '#1A1300' : kind === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={s.row}>
          {icon ? <Icon name={icon} color={fg} size={20} /> : null}
          <Text style={[s.btnText, { color: fg }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ name, onPress, label, color, testID }: { name: IconName; onPress: () => void; label: string; color?: string; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10} style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.6 }]}>
      <Icon name={name} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Header({ title, left, right }: { title?: string; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.header}>
      <View style={s.side}>{left}</View>
      <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={[s.side, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Row({ icon, title, detail, onPress, right, danger, testID }: { icon?: IconName; title: string; detail?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.rowItem, pressed && onPress && { backgroundColor: colors.surface2 }]}>
      {icon ? <View style={s.rowIcon}><Icon name={icon} color={danger ? colors.danger : colors.gold} size={20} /></View> : null}
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {detail ? <Text style={s.rowDetail}>{detail}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: MAX_CONTENT },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  btn: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: space(5), alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 17, fontWeight: '700' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space(3), minHeight: 52 },
  side: { width: 96, flexDirection: 'row', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', color: colors.text, fontSize: 17, fontWeight: '700' },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3.5), paddingHorizontal: space(4), minHeight: 56 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowDetail: { color: colors.muted, fontSize: 13, marginTop: 2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
});
