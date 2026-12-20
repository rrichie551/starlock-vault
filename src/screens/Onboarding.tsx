import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isValidPattern, MIN_DOTS, patternStrength, samePattern } from '../core';
import { PatternPad } from '../components/PatternPad';
import { useApp } from '../state/AppContext';
import { Button, Screen } from '../ui/kit';
import { Icon, Logo, type IconName } from '../ui/Icon';
import { colors, space } from '../ui/theme';

const SLIDES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'star', title: 'Draw a pattern.\nOpen a vault.', body: 'Starlock keeps your private photos, videos, IDs and notes encrypted on this phone.' },
  { icon: 'grid', title: 'Every pattern is its own vault', body: 'There is no wrong pattern. Each one opens a separate vault, so nobody can tell what you keep, or how much.' },
  { icon: 'shield', title: 'Nothing leaves your phone', body: 'No account, no cloud, no servers. Your files are encrypted on the device, and only your pattern opens them. We can\u2019t see them, and we can\u2019t recover them.' },
];

export function padSize(width: number, height: number) {
  return Math.round(Math.max(220, Math.min(width - 56, height * 0.46, 420)));
}

export default function Onboarding() {
  const { openWithPattern, setPrefs, opening } = useApp();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [first, setFirst] = useState<number[] | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'normal' | 'error' | 'success' }>({ text: `Draw a pattern through at least ${MIN_DOTS} dots`, tone: 'normal' });

  if (step < SLIDES.length) {
    const sl = SLIDES[step];
    return (
      <Screen style={{ paddingTop: insets.top + space(6), paddingBottom: insets.bottom + space(5), paddingHorizontal: space(6) }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          {step === 0 ? <Logo size={88} /> : <View style={st.bubble}><Icon name={sl.icon} size={40} color={colors.gold} /></View>}
          <Text style={st.title} testID="onboarding-title">{sl.title}</Text>
          <Text style={st.body}>{sl.body}</Text>
        </ScrollView>
        <View style={st.dots}>
          {SLIDES.map((_, i) => <View key={i} style={[st.dot, i === step && st.dotOn]} />)}
        </View>
        <Button testID="onboarding-next" title={step === SLIDES.length - 1 ? 'Create my first vault' : 'Continue'} onPress={() => setStep(step + 1)} />
      </Screen>
    );
  }

  const size = padSize(width, height - insets.top - insets.bottom - 220);

  const onPattern = async (p: number[]) => {
    if (!isValidPattern(p)) {
      setMsg({ text: `Connect at least ${MIN_DOTS} dots`, tone: 'error' });
      return;
    }
    if (!first) {
      setFirst(p);
      const strength = patternStrength(p);
      setMsg({ text: strength === 'weak' ? 'Easy to guess. Draw the same pattern again to confirm, or tap Start over for a longer one.' : 'Draw the same pattern again to confirm', tone: 'normal' });
      return;
    }
    if (!samePattern(first, p)) {
      setFirst(null);
      setMsg({ text: 'Those didn\u2019t match. Start again.', tone: 'error' });
      return;
    }
    setMsg({ text: 'Opening your vault\u2026', tone: 'success' });
    setPrefs({ onboarded: true });
    await openWithPattern(p);
  };

  return (
    <Screen style={{ paddingTop: insets.top + space(6), paddingBottom: insets.bottom + space(5), paddingHorizontal: space(6), justifyContent: 'space-between' }}>
      <View>
        <Text style={st.title}>{first ? 'Confirm your pattern' : 'Draw your pattern'}</Text>
        <Text style={[st.body, { color: msg.tone === 'error' ? colors.danger : colors.muted }]} testID="pattern-message">{msg.text}</Text>
      </View>
      <PatternPad testID="pattern-pad" size={size} onComplete={onPattern} disabled={opening} tone={msg.tone} />
      <View style={{ gap: space(2) }}>
        <Text style={st.note}>Write your pattern down somewhere safe. If you forget it, nobody can open that vault, including us.</Text>
        {first ? <Button kind="ghost" title="Start over" onPress={() => { setFirst(null); setMsg({ text: `Draw a pattern through at least ${MIN_DOTS} dots`, tone: 'normal' }); }} /> : null}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  bubble: { width: 88, height: 88, borderRadius: 24, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: space(6) },
  body: { color: colors.muted, fontSize: 17, lineHeight: 24, marginTop: space(3) },
  note: { color: colors.faint, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: space(5) },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.gold, width: 22 },
});
