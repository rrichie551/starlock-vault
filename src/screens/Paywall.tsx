import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRO_FEATURES, type ProFeature } from '../core';
import { purchase, restore, type Plan, type PlanKind } from '../purchases';
import { useApp } from '../state/AppContext';
import { Button, IconButton, Screen } from '../ui/kit';
import { Icon, Logo } from '../ui/Icon';
import { colors, radius, space } from '../ui/theme';
import { LINKS } from '../config/links';

const HEADLINE: Partial<Record<ProFeature, string>> = {
  unlimited: 'Keep adding to your vault',
  videos: 'Hide videos too',
  files: 'Lock away IDs, PDFs and keys',
  faceId: 'Open your vault with a glance',
  backup: 'Never lose your vault',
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
  const compact = useWindowDimensions().height < 760;
  const tiny = useWindowDimensions().height < 680;
  const sorted = [...plans].sort((a, b) => ['lifetime', 'annual', 'weekly'].indexOf(a.kind) - ['lifetime', 'annual', 'weekly'].indexOf(b.kind));
  const [pick, setPick] = useState<PlanKind>('lifetime');
  const [busy, setBusy] = useState(false);
  const chosen = sorted.find((p) => p.kind === pick) ?? sorted[0];

  useEffect(() => {
    if (source === 'launch') setPrefs({ sawLaunchPaywall: true });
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
    Alert.alert(ok ? 'Pro restored' : 'Nothing to restore', ok ? 'Welcome back.' : 'We couldn\u2019t find an earlier Pro purchase for this Apple ID or Google account.');
  };

  const sub = chosen && chosen.kind !== 'lifetime';
  const store = Platform.OS === 'ios' ? 'Apple ID' : 'Google Play account';

  return (
    <Screen style={{ paddingTop: insets.top }}>
      <View style={st.top}>
        <IconButton testID="paywall-close" name="close" label="Close" onPress={back} color={colors.muted} />
        <Pressable onPress={doRestore} accessibilityRole="button"><Text style={st.restore}>Restore</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space(6), paddingBottom: space(4) }}>
        <View style={{ alignItems: 'center' }}>
          {compact ? null : <Logo size={64} />}
          <Text style={[st.kicker, compact && { marginTop: 0 }]}>STARLOCK PRO</Text>
          <Text style={[st.title, tiny && { fontSize: 22 }]} testID="paywall-title">{(feature && HEADLINE[feature]) || 'Everything private, all in one place'}</Text>
        </View>
        {compact ? (
          <View style={st.chips}>
            {PRO_FEATURES.map((f) => (
              <View key={f.key} style={[st.chip, f.key === feature && { borderColor: colors.gold }]}>
                <Icon name="check" size={14} color={colors.gold} />
                <Text style={st.chipText}>{f.title}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={st.features}>
            {PRO_FEATURES.map((f) => (
              <View key={f.key} style={st.feature}>
                <View style={[st.check, f.key === feature && { backgroundColor: colors.gold }]}><Icon name="check" size={16} color={f.key === feature ? '#1A1300' : colors.gold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.fTitle}>{f.title}</Text>
                  <Text style={st.fDetail}>{f.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
        <View style={{ gap: space(3) }}>
          {sorted.map((p) => {
            const on = p.kind === pick;
            return (
              <Pressable key={p.kind} testID={`plan-${p.kind}`} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setPick(p.kind)} style={[st.plan, on && st.planOn, tiny && { paddingVertical: space(3) }]}>
                <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={st.planName}>{planLabel(p.kind)}</Text>
                  <Text style={st.planDetail}>{planDetail(p, sorted)}</Text>
                </View>
                <Text style={st.planPrice}>{p.price}</Text>
                {p.kind === 'lifetime' ? <View style={st.tag}><Text style={st.tagText}>BEST VALUE</Text></View> : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: space(6), paddingBottom: insets.bottom + space(3), gap: space(2) }}>
        <Button testID="paywall-buy" title={chosen?.kind === 'lifetime' ? `Unlock forever for ${chosen.price}` : `Continue with ${planLabel(chosen?.kind ?? 'annual')}`} onPress={buy} busy={busy} />
        <Text style={st.legal}>
          {sub
            ? `${chosen.price} per ${chosen.kind === 'annual' ? 'year' : 'week'}, charged to your ${store}. Renews automatically unless cancelled at least 24 hours before the end of the period. Manage or cancel in your account settings.`
            : `One payment of ${chosen?.price ?? ''}, charged to your ${store}. No subscription.`}
        </Text>
        <View style={st.links}>
          <Text style={st.link} onPress={() => Linking.openURL(LINKS.terms)}>Terms</Text>
          <Text style={st.link} onPress={() => Linking.openURL(LINKS.privacy)}>Privacy</Text>
          {Platform.OS === 'ios' ? <Text style={st.link} onPress={() => Linking.openURL(LINKS.appleEula)}>EULA</Text> : null}
        </View>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space(3), minHeight: 48 },
  restore: { color: colors.muted, fontSize: 15, fontWeight: '600', padding: space(2) },
  kicker: { color: colors.gold, fontSize: 13, fontWeight: '800', letterSpacing: 2, marginTop: space(4) },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5, marginTop: space(2) },
  features: { marginVertical: space(6), gap: space(3) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2), justifyContent: 'center', marginVertical: space(4) },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  feature: { flexDirection: 'row', gap: space(3), alignItems: 'center' },
  check: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  fTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  fDetail: { color: colors.muted, fontSize: 13, marginTop: 1 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(4), borderRadius: radius.lg, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface },
  planOn: { borderColor: colors.gold, backgroundColor: '#1F2448' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.gold },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold },
  planName: { color: colors.text, fontSize: 17, fontWeight: '700' },
  planDetail: { color: colors.muted, fontSize: 13, marginTop: 2 },
  planPrice: { color: colors.text, fontSize: 17, fontWeight: '700' },
  tag: { position: 'absolute', top: -10, right: 16, backgroundColor: colors.gold, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: '#1A1300', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  legal: { color: colors.faint, fontSize: 11, lineHeight: 15, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space(5) },
  link: { color: colors.muted, fontSize: 12, textDecorationLine: 'underline', paddingVertical: 4 },
});
