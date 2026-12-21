import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import {
  canAdd, deriveVaultKeys, fromHex, keysFromMaster, loadOrCreateDeviceSecrets, Vault,
  type DeviceSecrets, type ItemKind, type ProFeature, type VaultItem,
} from '../core';
import { random } from '../platform/random';
import { blobStorage, cleanupTemp } from '../platform/blobs';
import { quickUnlock, secretStore } from '../platform/secrets';
import { loadPrefs, savePrefs, DEFAULT_PREFS, type Prefs } from '../platform/prefs';
import { deleteOriginals, makeThumb, MAX_IMPORT_BYTES, readPicked, type Picked } from '../platform/media';
import { FALLBACK_PLANS, getIsPro, getPlans, initPurchases, onProChange, type Plan } from '../purchases';
import { clearThumbCache } from './thumbs';

export type Route =
  | { name: 'onboarding' }
  | { name: 'lock' }
  | { name: 'vault' }
  | { name: 'viewer'; id: string }
  | { name: 'note'; id?: string }
  | { name: 'settings' }
  | { name: 'paywall'; feature?: ProFeature; source: string }
  | { name: 'backup' };

type Ctx = {
  ready: boolean;
  bootError: string | null;
  retryBoot: () => void;
  route: Route;
  prefs: Prefs;
  isPro: boolean;
  plans: Plan[];
  vault: Vault | null;
  items: VaultItem[];
  opening: boolean;
  quickOn: boolean;
  importing: { done: number; total: number } | null;
  navigate: (r: Route) => void;
  back: () => void;
  setPrefs: (p: Partial<Prefs>) => void;
  openWithPattern: (pattern: number[]) => Promise<void>;
  openWithQuick: () => Promise<boolean>;
  lock: () => void;
  refresh: () => void;
  importPicked: (picked: Picked[]) => Promise<void>;
  requirePro: (feature: ProFeature, source: string) => boolean;
  setQuick: (on: boolean) => Promise<void>;
  setIsPro: (v: boolean) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}

export function AppProvider({ children, initial }: { children: React.ReactNode; initial?: { vault?: Vault; route?: Route; isPro?: boolean; prefs?: Partial<Prefs> } }) {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootTry, setBootTry] = useState(0);
  const [stack, setStack] = useState<Route[]>([initial?.route ?? { name: 'lock' }]);
  const [prefs, setPrefsState] = useState<Prefs>({ ...DEFAULT_PREFS, ...initial?.prefs });
  const [isPro, setIsPro] = useState(initial?.isPro ?? false);
  const [plans, setPlans] = useState<Plan[]>(FALLBACK_PLANS);
  const [vault, setVault] = useState<Vault | null>(initial?.vault ?? null);
  const [items, setItems] = useState<VaultItem[]>(initial?.vault?.items ?? []);
  const [opening, setOpening] = useState(false);
  const [quickOn, setQuickOn] = useState(false);
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);
  const device = useRef<DeviceSecrets | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const backgroundAt = useRef<number | null>(null);
  const vaultRef = useRef<Vault | null>(vault);
  vaultRef.current = vault;

  const route = stack[stack.length - 1];

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((old) => {
      const next = { ...old, ...p };
      savePrefs(next).catch(() => undefined);
      return next;
    });
  }, []);

  // Boot: device secrets, prefs, purchases.
  useEffect(() => {
    let alive = true;
    (async () => {
      cleanupTemp();
      try {
        device.current = await loadOrCreateDeviceSecrets(secretStore, random);
      } catch (e) {
        console.error('secure storage unavailable', e);
        if (alive) setBootError(e instanceof Error ? e.message : String(e));
        return;
      }
      if (alive) setBootError(null);
      const loaded = { ...(await loadPrefs()), ...initial?.prefs };
      const now = Date.now();
      const next = { ...loaded, firstOpenAt: loaded.firstOpenAt || now, opens: loaded.opens + 1 };
      await savePrefs(next).catch(() => undefined);
      if (!alive) return;
      setPrefsState(next);
      setQuickOn(await quickUnlock.isOn());
      if (!initial?.route) setStack([next.onboarded ? { name: 'lock' } : { name: 'onboarding' }]);
      setReady(true);
      await initPurchases();
      if (initial?.isPro === undefined) setIsPro(await getIsPro());
      setPlans(await getPlans());
    })().catch((e) => console.error('boot failed', e));
    const off = onProChange(setIsPro);
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bootTry]);

  const retryBoot = useCallback(() => setBootTry((n) => n + 1), []);

  const navigate = useCallback((r: Route) => setStack((st) => [...st, r]), []);
  const back = useCallback(() => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)), []);

  const lock = useCallback(() => {
    vaultRef.current?.lock();
    clearThumbCache();
    setVault(null);
    setItems([]);
    setStack([{ name: 'lock' }]);
  }, []);

  // Android back button.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, back]);

  // Auto-lock when the app goes to the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') backgroundAt.current = Date.now();
      if (st === 'active' && backgroundAt.current !== null) {
        const away = (Date.now() - backgroundAt.current) / 1000;
        backgroundAt.current = null;
        if (vaultRef.current && away >= prefsRef.current.autoLockSeconds) lock();
      }
    });
    return () => sub.remove();
  }, [lock]);

  // Block screenshots and screen recording while a vault is open (Android blocks; iOS hides).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (vault && prefs.blockScreenshots) {
      ScreenCapture.preventScreenCaptureAsync('vault').catch(() => undefined);
      return () => {
        ScreenCapture.allowScreenCaptureAsync('vault').catch(() => undefined);
      };
    }
  }, [vault, prefs.blockScreenshots]);

  const finishOpen = useCallback(async (v: Vault) => {
    setVault(v);
    setItems(v.items);
    setStack([{ name: 'vault' }]);
  }, []);

  const openWithPattern = useCallback(async (pattern: number[]) => {
    if (!device.current) return;
    setOpening(true);
    try {
      const d = device.current;
      const keys = await deriveVaultKeys(pattern, d.salt, d.pepper, d.kdf);
      const v = await Vault.open(keys, blobStorage, random);
      await finishOpen(v);
    } catch (e) {
      Alert.alert('Could not open vault', String((e as Error).message ?? e));
    } finally {
      setOpening(false);
    }
  }, [finishOpen]);

  const openWithQuick = useCallback(async () => {
    const hex = await quickUnlock.read();
    if (!hex) return false;
    setOpening(true);
    try {
      const v = await Vault.open(keysFromMaster(fromHex(hex)), blobStorage, random);
      await finishOpen(v);
      return true;
    } catch {
      return false;
    } finally {
      setOpening(false);
    }
  }, [finishOpen]);

  const setQuick = useCallback(async (on: boolean) => {
    if (on && vaultRef.current) {
      await quickUnlock.enable(vaultRef.current.masterHex());
    } else {
      await quickUnlock.disable();
    }
    setQuickOn(await quickUnlock.isOn());
  }, []);

  const refresh = useCallback(() => {
    if (vaultRef.current) setItems(vaultRef.current.items);
  }, []);

  const requirePro = useCallback((feature: ProFeature, source: string) => {
    if (isPro) return true;
    navigate({ name: 'paywall', feature, source });
    return false;
  }, [isPro, navigate]);

  const importPicked = useCallback(async (picked: Picked[]) => {
    const v = vaultRef.current;
    if (!v || !picked.length) return;
    const counts = picked.reduce<Record<ItemKind, number>>((a, p) => ({ ...a, [p.kind]: (a[p.kind] ?? 0) + 1 }), { photo: 0, video: 0, file: 0, note: 0 });
    for (const kind of Object.keys(counts) as ItemKind[]) {
      if (!counts[kind]) continue;
      const check = canAdd(kind, v.count, picked.length, isPro);
      if (!check.ok) {
        navigate({ name: 'paywall', feature: check.feature, source: 'limit' });
        return;
      }
    }
    setImporting({ done: 0, total: picked.length });
    const imported: string[] = [];
    let skipped = 0;
    for (let i = 0; i < picked.length; i++) {
      const p = picked[i];
      try {
        if (p.size && p.size > MAX_IMPORT_BYTES) {
          skipped++;
          continue;
        }
        const data = await readPicked(p);
        const thumb = p.kind === 'photo' ? await makeThumb(p.uri) : undefined;
        await v.addItem({ kind: p.kind, name: p.name, mime: p.mime, data, thumb, width: p.width, height: p.height, duration: p.duration });
        if (p.assetId) imported.push(p.assetId);
      } catch {
        skipped++;
      }
      setImporting({ done: i + 1, total: picked.length });
      setItems(v.items);
    }
    setImporting(null);
    if (skipped) Alert.alert('Some items were skipped', `${skipped} item(s) could not be added. Files over 250 MB aren't supported yet.`);
    if (Platform.OS === 'ios' && imported.length && prefsRef.current.offerDeleteOriginals) {
      Alert.alert(
        'Remove the originals from Photos?',
        `${imported.length} item(s) are now encrypted in Starlock. Removing the originals keeps them out of your camera roll.`,
        [
          { text: 'Keep', style: 'cancel' },
          { text: 'Remove from Photos', style: 'destructive', onPress: () => deleteOriginals(imported) },
        ],
      );
    }
  }, [isPro, navigate]);

  const value = useMemo<Ctx>(() => ({
    ready, bootError, retryBoot, route, prefs, isPro, plans, vault, items, opening, quickOn, importing,
    navigate, back, setPrefs, openWithPattern, openWithQuick, lock, refresh, importPicked, requirePro, setQuick, setIsPro,
  }), [ready, bootError, retryBoot, route, prefs, isPro, plans, vault, items, opening, quickOn, importing, navigate, back, setPrefs, openWithPattern, openWithQuick, lock, refresh, importPicked, requirePro, setQuick]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
