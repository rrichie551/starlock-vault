import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isValidPattern } from '../core';
import { PatternPad } from '../components/PatternPad';
import { useApp } from '../state/AppContext';
import { Screen } from '../ui/kit';
import { Icon, Logo } from '../ui/Icon';
import { colors, space } from '../ui/theme';
import { padSize } from './Onboarding';
import { bioName } from './Settings';

export default function Lock() {
  const { openWithPattern, openWithQuick, opening, quickOn } = useApp();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const size = padSize(width, height - insets.top - insets.bottom - 240);

  useEffect(() => {
    if (quickOn) openWithQuick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickOn]);

  return (
    <Screen style={{ paddingTop: insets.top + space(8), paddingBottom: insets.bottom + space(6), paddingHorizontal: space(6), justifyContent: 'space-between' }}>
      <View style={{ alignItems: 'center' }}>
        <Logo size={56} />
        <Text style={st.title} testID="lock-title">Starlock</Text>
        <Text style={st.sub}>{opening ? 'Opening\u2026' : 'Draw a pattern to open a vault'}</Text>
      </View>
      <View>
        <PatternPad testID="lock-pad" size={size} disabled={opening} onComplete={(p) => isValidPattern(p) && openWithPattern(p)} />
        {opening ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.gold} size="large" /> : null}
      </View>
      <View style={{ alignItems: 'center', minHeight: 48 }}>
        {quickOn ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Unlock with ${bioName}`} onPress={openWithQuick} style={st.quick}>
            <Icon name="face" color={colors.gold} />
            <Text style={st.quickText}>Use {bioName}</Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  title: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: space(3) },
  sub: { color: colors.muted, fontSize: 15, marginTop: space(1) },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.surface },
  quickText: { color: colors.text, fontWeight: '600', fontSize: 15 },
});
