import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius, space, text, MAX_CONTENT, MAX_GRID } from './theme';
import { Icon, type IconName } from './Icon';

/** Every screen fades in gently: motion that's felt more than seen. */
export function Screen({ children, style, wide }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; wide?: boolean }) {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(o, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [o]);
  return (
    <View style={s.screen}>
      <Animated.View style={[s.inner, wide && { maxWidth: MAX_GRID }, { opacity: o }, style]}>{children}</Animated.View>
    </View>
  );
}

export function Button({
  title, onPress, kind = 'primary', icon, busy, disabled, testID,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; testID?: string;
}) {
  const bg = kind === 'primary' ? colors.accent : kind === 'secondary' ? colors.surface2 : 'transparent';
  const fg = kind === 'primary' ? colors.accentInk : kind === 'danger' ? colors.danger : kind === 'ghost' ? colors.muted : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        kind === 'secondary' && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
        kind === 'ghost' && { minHeight: 44 },
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={s.row}>
          {icon ? <Icon name={icon} color={fg} size={18} /> : null}
          <Text style={[s.btnText, { color: fg }, kind === 'ghost' && { fontFamily: fonts.medium, fontSize: 15 }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ name, onPress, label, color, testID }: { name: IconName; onPress: () => void; label: string; color?: string; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10} style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: colors.surface2 }]}>
      <Icon name={name} color={color ?? colors.text} size={21} />
    </Pressable>
  );
}

export function Header({ title, left, right }: { title?: string; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.header}>
      <View style={s.side}>{left}</View>
      <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={[s.side, { justifyContent: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Row({ icon, title, detail, onPress, right, danger, testID, last }: { icon?: IconName; title: string; detail?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; testID?: string; last?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.rowItem, !last && s.rowLine, pressed && onPress && { backgroundColor: colors.surface2 }]}>
      {icon ? <Icon name={icon} color={danger ? colors.danger : colors.muted} size={19} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {detail ? <Text style={s.rowDetail}>{detail}</Text> : null}
      </View>
      {right ?? (onPress && !danger ? <Icon name="chevron" size={16} color={colors.faint} /> : null)}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={s.section}>{children.toUpperCase()}</Text>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: MAX_CONTENT },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  btn: { minHeight: 54, borderRadius: radius.pill, paddingHorizontal: space(6), alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0.1 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space(3), minHeight: 54 },
  side: { width: 100, flexDirection: 'row', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', ...text.heading },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: space(3.5), paddingVertical: space(3.5), paddingHorizontal: space(4), minHeight: 58 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowTitle: { ...text.label },
  rowDetail: { ...text.small, marginTop: 2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  section: { ...text.caps, marginBottom: space(2), marginLeft: space(1) },
});
