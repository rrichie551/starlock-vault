import { getRandomBytes } from 'expo-crypto';
import type { RandomBytes } from '../core';

const MAX = 1024; // expo-crypto returns at most 1024 bytes per call

/** Cryptographically secure random bytes from the OS (SecRandomCopyBytes / SecureRandom / WebCrypto). */
export const random: RandomBytes = (n: number) => {
  const out = new Uint8Array(n);
  for (let off = 0; off < n; off += MAX) out.set(getRandomBytes(Math.min(MAX, n - off)), off);
  return out;
};
