// Encrypted backup files (.starlock). Self-contained: protected by a backup password, not by
// the device keychain, so they can be restored on a new phone.

import { concat, fromUtf8, readU32be, u32be, utf8 } from './bytes';
import { decrypt, DecryptError, encrypt, RandomBytes } from './crypto';
import { BACKUP_KDF, deriveBackupKey, KdfParams } from './kdf';
import type { NewItem, Vault } from './vault';

const MAGIC = utf8('SLBK');
const VERSION = 1;

type ManifestEntry = Omit<NewItem, 'data' | 'thumb'> & { dataLen: number; thumbLen: number; createdAt: number };

export async function createBackup(
  vault: Vault,
  password: string,
  random: RandomBytes,
  params: KdfParams = BACKUP_KDF,
): Promise<Uint8Array> {
  if (password.length < 8) throw new Error('Use a backup password of at least 8 characters');
  const entries: ManifestEntry[] = [];
  const chunks: Uint8Array[] = [];
  for (const it of vault.items) {
    const data = await vault.readItem(it.id);
    const thumb = (await vault.readThumb(it.id)) ?? new Uint8Array(0);
    entries.push({
      kind: it.kind,
      name: it.name,
      mime: it.mime,
      width: it.width,
      height: it.height,
      duration: it.duration,
      createdAt: it.createdAt,
      dataLen: data.length,
      thumbLen: thumb.length,
    });
    chunks.push(data, thumb);
  }
  const manifest = utf8(JSON.stringify({ v: 1, entries }));
  const payload = concat(u32be(manifest.length), manifest, ...chunks);
  const salt = random(16);
  const kdf = utf8(JSON.stringify(params));
  const key = await deriveBackupKey(password, salt, params);
  try {
    return concat(MAGIC, new Uint8Array([VERSION]), salt, u32be(kdf.length), kdf, encrypt(key, payload, random));
  } finally {
    key.fill(0);
  }
}

export async function readBackup(file: Uint8Array, password: string): Promise<(NewItem & { createdAt: number })[]> {
  if (file.length < 4 + 1 + 16 + 4) throw new DecryptError('Not a Starlock backup');
  for (let i = 0; i < 4; i++) if (file[i] !== MAGIC[i]) throw new DecryptError('Not a Starlock backup');
  if (file[4] !== VERSION) throw new DecryptError('Unsupported backup version');
  const salt = file.subarray(5, 21);
  const kdfLen = readU32be(file, 21);
  if (kdfLen > 200) throw new DecryptError('Damaged backup');
  const params = JSON.parse(fromUtf8(file.subarray(25, 25 + kdfLen))) as KdfParams;
  if (params.N > 2 ** 20 || params.r > 32 || params.p > 4) throw new DecryptError('Unsupported backup settings');
  const key = await deriveBackupKey(password, salt, params);
  let payload: Uint8Array;
  try {
    payload = decrypt(key, file.subarray(25 + kdfLen));
  } catch {
    throw new DecryptError('Wrong backup password, or the file is damaged');
  } finally {
    key.fill(0);
  }
  const mlen = readU32be(payload, 0);
  const manifest = JSON.parse(fromUtf8(payload.subarray(4, 4 + mlen))) as { v: 1; entries: ManifestEntry[] };
  let off = 4 + mlen;
  return manifest.entries.map((e) => {
    const data = payload.slice(off, off + e.dataLen);
    off += e.dataLen;
    const thumb = e.thumbLen ? payload.slice(off, off + e.thumbLen) : undefined;
    off += e.thumbLen;
    const { dataLen: _d, thumbLen: _t, ...rest } = e;
    return { ...rest, data, thumb };
  });
}
