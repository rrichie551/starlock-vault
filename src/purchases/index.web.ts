// Web preview only: no real purchases.
import { FALLBACK_PLANS, type Plan, type PurchaseResult } from './types';
export * from './types';
let pro = false;
const listeners = new Set<(p: boolean) => void>();
export const storeConfigured = () => false;
export async function initPurchases() { return false; }
export function onProChange(cb: (p: boolean) => void) { listeners.add(cb); return () => listeners.delete(cb); }
export async function getIsPro() { return pro; }
export async function getPlans(): Promise<Plan[]> { return FALLBACK_PLANS; }
export async function purchase(_p: Plan): Promise<PurchaseResult> { pro = true; listeners.forEach((l) => l(true)); return 'purchased'; }
export async function restore() { return pro; }
