// What's free and what's Pro. The free tier is generous on purpose: in this category people
// pay weeks later, once the vault holds things they care about (the founder of the app this
// is modelled on saw day-35 conversion beat day-1).

import type { ItemKind } from './vault';

export const FREE_ITEM_LIMIT = 50;

export type ProFeature = 'unlimited' | 'videos' | 'files' | 'faceId' | 'backup';

export const PRO_FEATURES: { key: ProFeature; title: string; detail: string }[] = [
  { key: 'unlimited', title: 'Unlimited items', detail: `Free vaults hold ${FREE_ITEM_LIMIT} items each` },
  { key: 'videos', title: 'Videos', detail: 'Hide videos as well as photos' },
  { key: 'files', title: 'Any file', detail: 'PDFs, IDs, wallet backups, documents' },
  { key: 'faceId', title: 'Face ID & fingerprint', detail: 'Open your main vault with a glance' },
  { key: 'backup', title: 'Encrypted backups', detail: 'Export a password-locked backup file' },
];

export type AddCheck = { ok: true } | { ok: false; feature: ProFeature; message: string };

export function canAdd(kind: ItemKind, currentCount: number, adding: number, isPro: boolean): AddCheck {
  if (isPro) return { ok: true };
  if (kind === 'video') return { ok: false, feature: 'videos', message: 'Videos are part of Starlock Pro.' };
  if (kind === 'file') return { ok: false, feature: 'files', message: 'Files and documents are part of Starlock Pro.' };
  if (currentCount + adding > FREE_ITEM_LIMIT) {
    return {
      ok: false,
      feature: 'unlimited',
      message: `Free vaults hold up to ${FREE_ITEM_LIMIT} items. Upgrade to keep adding.`,
    };
  }
  return { ok: true };
}

export function canUse(feature: ProFeature, isPro: boolean): boolean {
  return isPro;
}
