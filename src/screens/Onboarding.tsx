import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isValidPattern, MIN_DOTS, patternStrength, samePattern } from '../core';
import { PatternPad } from '../components/PatternPad';
import { useApp } from '../state/AppContext';
import { Button, Screen } from '../ui/kit';
import { Logo } from '../ui/Icon';
import { colors, fonts, space, text } from '../ui/theme';

const SLIDES: { kicker: string; title: string; accent: string; body: string }[] = [
  { kicker: 'STARLOCK', title: 'Draw a pattern.', accent: 'Open a vault.', body: 'A quiet place on your phone for the photos, IDs and notes that shouldn\u2019t live in your camera roll.' },
  { kicker: 'NO WRONG PATTERN', title: 'Every pattern is', accent: 'its own vault.', body: 'Each pattern opens a separate vault. Nothing shows how many exist or what they hold.' },
  { kicker: 'ONLY ON THIS PHONE', title: 'No account.', accent: 'No cloud.', body: 'Everything is encrypted on your phone. We can\u2019t see it, and we can\u2019t reset a forgotten pattern, so keep yours somewhere safe.' },
];

export function padSize(width: number, height: number) {
  return Math.round(Math.max(220, Math.min(width - 64, height * 0.46, 400)));
}

const START = `Draw a pattern through at least ${MIN_DOTS} dots`;

export default function Onboarding() {
  const { openWithPattern, setPrefs, opening } = useApp();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [first, setFirst] = useState<number[] | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'normal' | 'error' | 'success' }>({ text: START, tone: 'normal' });
  const pad = { paddingTop: insets.top + space(8), paddingBottom: insets.bottom + space(5), paddingHorizontal: space(7) };

  if (step < SLIDES.length) {
    const sl = SLIDES[step];
    return (
      <Screen key={step} style={pad}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingBottom: space(10) }}>
          <Logo size={52} plain />
          <Text style={[text.caps, { marginTop: space(10), color: colors.accent }]}>{sl.kicker}</Text>
          <Text style={st.title} testID="onboarding-title">{sl.title}{'\n'}<Text style={st.titleAccent}>{sl.accent}</Text></Text>
          <Text style={st.body}>{sl.body}</Text>
        </ScrollView>
        <View style={st.progress}>
          {SLIDES.map((_, i) => <View key={i} style={[st.seg, i <= step && st.segOn]} />)}
        </View>
        <Button testID="onboarding-next" title={step === SLIDES.length - 1 ? 'Create my vault' : 'Continue'} onPress={() => setStep(step + 1)} />
      </Screen>
    );
  }

  const size = padSize(width, height - insets.top - insets.bottom - 240);

  const onPattern = async (p: number[]) => {
    if (!isValidPattern(p)) {
      setMsg({ text: `Connect at least ${MIN_DOTS} dots`, tone: 'error' });
      return;
    }
    if (!first) {
      setFirst(p);
      setMsg({ text: patternStrength(p) === 'weak' ? 'Easy to guess. Draw the same pattern again to confirm, or start over for a longer one.' : 'Draw the same pattern again to confirm', tone: 'normal' });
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
    <Screen style={[pad, { justifyContent: 'space-between' }]}>
      <View>
        <Text style={st.setupTitle}>{first ? 'Once more' : 'Draw your pattern'}</Text>
        <Text style={[st.body, { marginTop: space(2), color: msg.tone === 'error' ? colors.danger : colors.muted }]} testID="pattern-message">{msg.text}</Text>
      </View>
      <PatternPad testID="pattern-pad" size={size} onComplete={onPattern} disabled={opening} tone={msg.tone} />
      <View style={{ gap: space(1) }}>
        {first ? (
          <Button kind="ghost" title="Start over" onPress={() => { setFirst(null); setMsg({ text: START, tone: 'normal' }); }} />
        ) : (
          <Text style={st.note}>Write it down somewhere safe. Nobody can reset it, including us.</Text>
        )}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  title: { ...text.display, marginTop: space(3) },
  titleAccent: { fontFamily: fonts.serifItalic, color: colors.accent },
  setupTitle: { ...text.title },
  body: { ...text.body, fontSize: 17, lineHeight: 26, marginTop: space(4), maxWidth: 440 },
  note: { ...text.small, color: colors.faint, textAlign: 'center' },
  progress: { flexDirection: 'row', gap: 6, marginBottom: space(6) },
  seg: { flex: 1, height: 2, borderRadius: 1, backgroundColor: colors.line },
  segOn: { backgroundColor: colors.accent },
});
