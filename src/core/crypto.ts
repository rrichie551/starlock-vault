// Authenticated, chunked encryption with XChaCha20-Poly1305 (audited @noble/ciphers).
//
// Container layout (version 1):
//   magic "SLK" (3) | version (1) | chunkSize u32be (4) | baseNonce (16)
//   then N chunks, each = ciphertext(chunk) + 16-byte tag.
// Chunk i uses nonce = baseNonce || u64be(i). The header plus a "last chunk" flag is bound
// as associated data, so reordering, truncating or appending chunks fails authentication.

import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { concat, u64be, readU32be, u32be } from './bytes';

export type RandomBytes = (n: number) => Uint8Array;

export const MAGIC = new Uint8Array([0x53, 0x4c, 0x4b]);
export const FORMAT_VERSION = 1;
export const DEFAULT_CHUNK = 256 * 1024;
const TAG = 16;
const HEADER_LEN = 3 + 1 + 4 + 16;

export class DecryptError extends Error {
  constructor(msg = 'Could not decrypt: wrong key or damaged data') {
    super(msg);
    this.name = 'DecryptError';
  }
}

function aad(header: Uint8Array, last: boolean): Uint8Array {
  return concat(header, new Uint8Array([last ? 1 : 0]));
}

export function encrypt(
  key: Uint8Array,
  plaintext: Uint8Array,
  random: RandomBytes,
  chunkSize = DEFAULT_CHUNK,
): Uint8Array {
  if (key.length !== 32) throw new Error('Key must be 32 bytes');
  if (chunkSize < 1 || chunkSize > 16 * 1024 * 1024) throw new Error('Bad chunk size');
  const baseNonce = random(16);
  const header = concat(MAGIC, new Uint8Array([FORMAT_VERSION]), u32be(chunkSize), baseNonce);
  const chunks = Math.max(1, Math.ceil(plaintext.length / chunkSize));
  const out: Uint8Array[] = [header];
  for (let i = 0; i < chunks; i++) {
    const start = i * chunkSize;
    const part = plaintext.subarray(start, Math.min(start + chunkSize, plaintext.length));
    const last = i === chunks - 1;
    const nonce = concat(baseNonce, u64be(i));
    out.push(xchacha20poly1305(key, nonce, aad(header, last)).encrypt(part));
  }
  return concat(...out);
}

export function decrypt(key: Uint8Array, data: Uint8Array): Uint8Array {
  if (key.length !== 32) throw new Error('Key must be 32 bytes');
  if (data.length < HEADER_LEN + TAG) throw new DecryptError('Data too short');
  for (let i = 0; i < 3; i++) if (data[i] !== MAGIC[i]) throw new DecryptError('Not a Starlock file');
  if (data[3] !== FORMAT_VERSION) throw new DecryptError('Unsupported format version');
  const chunkSize = readU32be(data, 4);
  if (chunkSize < 1 || chunkSize > 16 * 1024 * 1024) throw new DecryptError('Bad chunk size');
  const header = data.subarray(0, HEADER_LEN);
  const baseNonce = data.subarray(8, HEADER_LEN);
  const parts: Uint8Array[] = [];
  let off = HEADER_LEN;
  let i = 0;
  while (off < data.length) {
    const remaining = data.length - off;
    const last = remaining <= chunkSize + TAG;
    const len = last ? remaining : chunkSize + TAG;
    if (len < TAG) throw new DecryptError();
    const nonce = concat(baseNonce, u64be(i));
    try {
      parts.push(xchacha20poly1305(key, nonce, aad(header, last)).decrypt(data.subarray(off, off + len)));
    } catch {
      throw new DecryptError();
    }
    off += len;
    i++;
  }
  return concat(...parts);
}
