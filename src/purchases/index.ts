import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, PACKAGE_TYPE, type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { ENTITLEMENT, FALLBACK_PLANS, type Plan, type PlanKind, type PurchaseResult } from './types';

export * from './types';

// Public SDK keys from RevenueCat (Project settings > API keys). They are safe to ship in the app.
const KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

let configured = false;
let devPro = false;
const listeners = new Set<(pro: boolean) => void>();

const isPro = (info: CustomerInfo) => Boolean(info.entitlements.active[ENTITLEMENT]);

export function storeConfigured() {
  return configured;
}

export async function initPurchases(): Promise<boolean> {
  if (configured || !KEY) return configured;
  try {
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
    Purchases.configure({ apiKey: KEY });
    configured = true;
    Purchases.addCustomerInfoUpdateListener((info) => listeners.forEach((l) => l(isPro(info))));
  } catch {
    configured = false;
  }
  return configured;
}

export function onProChange(cb: (pro: boolean) => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export async function getIsPro(): Promise<boolean> {
  if (!configured) return devPro;
  try {
    return isPro(await Purchases.getCustomerInfo());
  } catch {
    return false;
  }
}

function kindOf(p: PurchasesPackage): PlanKind | null {
  switch (p.packageType) {
    case PACKAGE_TYPE.WEEKLY:
      return 'weekly';
    case PACKAGE_TYPE.ANNUAL:
      return 'annual';
    case PACKAGE_TYPE.LIFETIME:
      return 'lifetime';
    default:
      return null;
  }
}

export async function getPlans(): Promise<Plan[]> {
  if (!configured) return FALLBACK_PLANS;
  try {
    const off = await Purchases.getOfferings();
    const pkgs = off.current?.availablePackages ?? [];
    const plans = pkgs
      .map((p) => {
        const kind = kindOf(p);
        return kind
          ? { kind, price: p.product.priceString, priceValue: p.product.price, currency: p.product.currencyCode, ref: p }
          : null;
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
    return plans.length ? plans : FALLBACK_PLANS;
  } catch {
    return FALLBACK_PLANS;
  }
}

export async function purchase(plan: Plan): Promise<PurchaseResult> {
  if (!configured || !plan.ref) {
    if (__DEV__) {
      devPro = true; // lets you try Pro in development builds without a store
      listeners.forEach((l) => l(true));
      return 'purchased';
    }
    return 'unavailable';
  }
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.ref as PurchasesPackage);
    const pro = isPro(customerInfo);
    listeners.forEach((l) => l(pro));
    return pro ? 'purchased' : 'error';
  } catch (e) {
    return (e as { userCancelled?: boolean }).userCancelled ? 'cancelled' : 'error';
  }
}

export async function restore(): Promise<boolean> {
  if (!configured) return devPro;
  try {
    const pro = isPro(await Purchases.restorePurchases());
    listeners.forEach((l) => l(pro));
    return pro;
  } catch {
    return false;
  }
}
