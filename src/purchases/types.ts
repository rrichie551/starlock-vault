export type PlanKind = 'weekly' | 'annual' | 'lifetime';

export type Plan = {
  kind: PlanKind;
  price: string; // localized, from the store
  priceValue: number;
  currency: string;
  /** Opaque store package; only the native module reads it. */
  ref?: unknown;
};

export const ENTITLEMENT = 'pro';

/** Shown only before the store answers, or when the store isn't configured (dev, web preview). */
export const FALLBACK_PLANS: Plan[] = [
  { kind: 'weekly', price: '$1.99', priceValue: 1.99, currency: 'USD' },
  { kind: 'annual', price: '$19.99', priceValue: 19.99, currency: 'USD' },
  { kind: 'lifetime', price: '$39.99', priceValue: 39.99, currency: 'USD' },
];

export type PurchaseResult = 'purchased' | 'cancelled' | 'unavailable' | 'error';
