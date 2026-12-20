// Per-install secrets: a public-ish salt and a secret pepper kept in the keychain.

import { fromHex, toHex } from './bytes';
import type { RandomBytes } from './crypto';
import { DEFAULT_KDF, KdfParams } from './kdf';
import type { SecretStore } from './storage';

export type DeviceSecrets = { salt: Uint8Array; pepper: Uint8Array; kdf: KdfParams };

const K_SALT = 'starlock.salt';
const K_PEPPER = 'starlock.pepper';
const K_KDF = 'starlock.kdf';

export async function loadOrCreateDeviceSecrets(store: SecretStore, random: RandomBytes): Promise<DeviceSecrets> {
  let salt = await store.get(K_SALT);
  let pepper = await store.get(K_PEPPER);
  let kdf = await store.get(K_KDF);
  if (!salt || !pepper) {
    salt = toHex(random(32));
    pepper = toHex(random(32));
    kdf = JSON.stringify(DEFAULT_KDF);
    await store.set(K_SALT, salt);
    await store.set(K_PEPPER, pepper);
    await store.set(K_KDF, kdf);
  }
  return {
    salt: fromHex(salt),
    pepper: fromHex(pepper),
    kdf: kdf ? (JSON.parse(kdf) as KdfParams) : DEFAULT_KDF,
  };
}
