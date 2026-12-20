import { secretStore } from './secrets';

export type Prefs = {
  onboarded: boolean;
  autoLockSeconds: number; // 0 = lock as soon as you leave the app
  blockScreenshots: boolean;
  offerDeleteOriginals: boolean;
  firstOpenAt: number;
  opens: number;
  nudgeDismissedAt: number;
  sawLaunchPaywall: boolean;
  reviewAskedAt: number;
};

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  autoLockSeconds: 0,
  // Test builds (EXPO_PUBLIC_E2E=1) allow screenshots so UI tests can capture the screen.
  blockScreenshots: process.env.EXPO_PUBLIC_E2E !== '1',
  offerDeleteOriginals: true,
  firstOpenAt: 0,
  opens: 0,
  nudgeDismissedAt: 0,
  sawLaunchPaywall: false,
  reviewAskedAt: 0,
};

const KEY = 'starlock.prefs';

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await secretStore.get(KEY);
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export async function savePrefs(p: Prefs) {
  await secretStore.set(KEY, JSON.stringify(p));
}
