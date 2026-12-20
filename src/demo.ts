// Native builds never use demo data.
import type { Route } from './state/AppContext';
import type { Vault } from './core';
import type { Prefs } from './platform/prefs';
export type DemoSetup = { vault?: Vault; route?: Route; isPro?: boolean; prefs?: Partial<Prefs> };
export async function loadDemo(): Promise<DemoSetup | null> {
  return null;
}
