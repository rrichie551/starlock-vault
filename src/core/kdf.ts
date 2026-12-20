// Turns a drawn pattern into vault keys.
//
// master = scrypt(HMAC-SHA256(devicePepper, "starlock/pattern/v1:" + dots), deviceSalt)
// encKey = HKDF(master, "enc"), idKey = HKDF(master, "id"), vaultId = HMAC(idKey, "index")[0..16]
//
// The pepper lives in the device keychain/keystore, so copied app files alone can't be
// brute-forced. Every pattern derives a valid key, which is what makes each pattern its
// own vault: there is no "wrong pattern" and nothing on disk says which vaults exist.

import { scryptAsync } from '@noble/hashes/scrypt.js';
import { hmac } from '@noble/hashes/hmac.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { toHex, utf8 } from './bytes';

export type KdfParams = { N: number; r: number; p: number };

/** 16 MiB of memory, about 0.5-1.5 s on a recent phone. Stored with the device so it can be raised later. */
export const DEFAULT_KDF: KdfParams = { N: 2 ** 14, r: 8, p: 1 };

export type VaultKeys = {
  master: Uint8Array;
  encKey: Uint8Array;
  vaultId: string;
};

export function patternSecret(pattern: number[], pepper: Uint8Array): Uint8Array {
  return hmac(sha256, pepper, utf8('starlock/pattern/v1:' + pattern.join('-')));
}

export function keysFromMaster(master: Uint8Array): VaultKeys {
  const encKey = hkdf(sha256, master, undefined, utf8('starlock/enc/v1'), 32);
  const idKey = hkdf(sha256, master, undefined, utf8('starlock/id/v1'), 32);
  const vaultId = toHex(hmac(sha256, idKey, utf8('starlock/index/v1')).subarray(0, 16));
  idKey.fill(0);
  return { master, encKey, vaultId };
}

export async function deriveVaultKeys(
  pattern: number[],
  salt: Uint8Array,
  pepper: Uint8Array,
  params: KdfParams = DEFAULT_KDF,
  onProgress?: (p: number) => void,
): Promise<VaultKeys> {
  const secret = patternSecret(pattern, pepper);
  const master = await scryptAsync(secret, salt, {
    N: params.N,
    r: params.r,
    p: params.p,
    dkLen: 32,
    onProgress,
  });
  secret.fill(0);
  return keysFromMaster(master);
}

/** Password-based key for encrypted backups (stronger, since backups can leave the device). */
export const BACKUP_KDF: KdfParams = { N: 2 ** 15, r: 8, p: 1 };

export async function deriveBackupKey(password: string, salt: Uint8Array, params: KdfParams = BACKUP_KDF) {
  return scryptAsync(utf8('starlock/backup/v1:' + password.normalize('NFKC')), salt, {
    N: params.N,
    r: params.r,
    p: params.p,
    dkLen: 32,
  });
}
