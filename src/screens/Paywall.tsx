import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRO_FEATURES, type ProFeature } from '../core';
import { purchase, restore, type Plan, type PlanKind } from '../purchases';
import { useApp } from '../state/AppContext';
import { Button, IconButton, Screen } from '../ui/kit';
import { Icon } from '../ui/Icon';
import { colors, fonts, radius, space, text } from '../ui/theme';
import { LINKS } from '../config/links';

// Opened only when the person asks for something Pro or taps a Pro card. Always closeable,
// lifetime first, and the price and renewal terms in plain words.

const HEADLINE: Partial<Record<ProFeature, [string, string]>> = {
  unlimited: ['Room for', 'everything.'],
  videos: ['Keep videos', 'private too.'],
  files: ['IDs, PDFs and keys,', 'locked away.'],
  faceId: ['Open it with', 'a glance.'],
  backup: ['Never lose', 'your vault.'],
};

export function planLabel(kind: PlanKind) {
  return kind === 'lifetime' ? 'Lifetime' : kind === 'annual' ? 'Yearly' : 'Weekly';
}

export function planDetail(p: Plan, all: Plan[]) {
  if (p.kind === 'lifetime') return 'Pay once. Yours forever.';
  if (p.kind === 'annual') {
    const weekly = all.find((x) => x.kind === 'weekly');
    const save = weekly ? Math.round((1 - p.priceValue / (weekly.priceValue * 52)) * 100) : 0;
    return save > 0 ? `${p.price} a year · save ${save}%` : `${p.price} a year`;
  }
  return `${p.price} a week`;
}

export default function Paywall({ feature, source }: { feature?: ProFeature; source: string }) {
  const { plans, back, isPro, setPrefs } = useApp();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 760;
  const sorted = [...plans].sort((a, b) => ['lifetime', 'annual', 'weekly'].indexOf(a.kind) - ['lifetime', 'annual', 'weekly'].indexOf(b.kind));
  const [pick, setPick] = useState<PlanKind>('lifetime');
  const [busy, setBusy] = useState(false);
  const chosen = sorted.find((p) => p.kind === pick) ?? sorted[0];
  const [h1, h2] = (feature && HEADLINE[feature]) || ['Everything private,', 'in one place.'];

  useEffect(() => {
    if (source === 'launch' || source === 'card') setPrefs({ sawLaunchPaywall: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPro) back();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPro]);

  const buy = async () => {
    if (!chosen) return;
    setBusy(true);
    const r = await purchase(chosen);
    setBusy(false);
    if (r === 'unavailable') Alert.alert('Store unavailable', 'Purchases aren\u2019t available right now. Please try again later.');
    if (r === 'error') Alert.alert('Purchase didn\u2019t go through', 'You weren\u2019t charged. Please try again.');
  };

  const doRestore = async () => {
    setBusy(true);
    const ok = await restore();
    setBusy(false);
    Alert.alert(ok ? 'Pro restored' : 'Nothing to restore', ok ? 'Welcome back.' : 'We couldn\u2019t find an earlier Pro purchase for this account.');
  };

  const sub = chosen && chosen.kind !== 'lifetime';
  const store = Platform.OS === 'ios' ? 'Apple ID' : 'Google Play account';

  return (
    <Screen style={{ paddingTop: insets.top }}>
      <View style={st.top}>
        <IconButton testID="paywall-close" name="close" label="Close" onPress={back} color={colors.muted} />
        <Pressable onPress={doRestore} accessibilityRole="button" hitSlop={8}><Text style={st.restore}>Restore</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space(6), paddingBottom: space(4) }}>
        <Text style={[text.caps, { color: colors.accent, marginTop: compact ? 0 : space(4) }]}>STARLOCK PRO</Text>
        <Text style={[st.title, compact && { fontSize: 32, lineHeight: 36 }]} testID="paywall-title">{h1}{'\n'}<Text style={st.titleAccent}>{h2}</Text></Text>
        <View style={[st.features, compact && { marginVertical: space(4), gap: space(1.5) }]}>
          {PRO_FEATURES.map((f) => (
            <View key={f.key} style={st.feature}>
              <Icon name="check" size={16} color={f.key === feature ? colors.accent : colors.muted} />
              <Text style={[st.fTitle, f.key === feature && { color: colors.text }]}>{f.title}</Text>
            </View>
          ))}
        </View>
        <View style={{ gap: space(2.5) }}>
          {sorted.map((p) => {
            const on = p.kind === pick;
            return (
              <Pressable key={p.kind} testID={`plan-${p.kind}`} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setPick(p.kind)} style={[st.plan, on && st.planOn, compact && { paddingVertical: space(3) }]}>
                <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                    <Text style={st.planName}>{planLabel(p.kind)}</Text>
                    {p.kind === 'lifetime' ? <Text style={st.tag}>BEST VALUE</Text> : null}
                  </View>
                  <Text style={st.planDetail}>{planDetail(p, sorted)}</Text>
                </View>
                <Text style={st.planPrice}>{p.price}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: space(6), paddingBottom: insets.bottom + space(3), paddingTop: space(2), gap: space(2) }}>
        <Button testID="paywall-buy" title={chosen?.kind === 'lifetime' ? `Unlock forever for ${chosen.price}` : `Continue with ${planLabel(chosen?.kind ?? 'annual')}`} onPress={buy} busy={busy} />
        <Text style={st.legal}>
          {sub
            ? `${chosen.price} per ${chosen.kind === 'annual' ? 'year' : 'week'}, charged to your ${store}. Renews automatically unless cancelled at least 24 hours before the period ends. Cancel any time in your account settings.`
            : `One payment of ${chosen?.price ?? ''} to your ${store}. No subscription, nothing renews.`}
        </Text>
        <View style={st.links}>
          <Text style={st.link} onPress={() => Linking.openURL(LINKS.terms)}>Terms</Text>
          <Text style={st.link} onPress={() => Linking.openURL(LINKS.privacy)}>Privacy</Text>
          {Platform.OS === 'ios' ? <Text style={st.link} onPress={() => Linking.openURL(LINKS.appleEula)}>EULA</Text> : null}
          <Text style={st.link} onPress={back}>Not now</Text>
        </View>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space(3), minHeight: 50 },
  restore: { fontFamily: fonts.medium, color: colors.muted, fontSize: 15, padding: space(2) },
  title: { ...text.display, marginTop: space(2) },
  titleAccent: { fontFamily: fonts.serifItalic, color: colors.accent },
  features: { marginVertical: space(7), gap: space(3) },
  feature: { flexDirection: 'row', gap: space(3), alignItems: 'center' },
  fTitle: { fontFamily: fonts.medium, color: colors.muted, fontSize: 15, flexShrink: 1 },
  fDetail: { fontFamily: fonts.regular, color: colors.faint, fontSize: 13 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space(3.5), paddingVertical: space(4), paddingHorizontal: space(4), borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg2 },
  planOn: { borderColor: colors.accent, backgroundColor: colors.surface },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  planName: { fontFamily: fonts.semibold, color: colors.text, fontSize: 16 },
  planDetail: { ...text.small, marginTop: 2 },
  planPrice: { fontFamily: fonts.semibold, color: colors.text, fontSize: 16 },
  tag: { fontFamily: fonts.semibold, color: colors.accent, fontSize: 10, letterSpacing: 1.2 },
  legal: { ...text.small, fontSize: 11, lineHeight: 15, color: colors.faint, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space(5) },
  link: { fontFamily: fonts.regular, color: colors.muted, fontSize: 12, paddingVertical: 4 },
});
