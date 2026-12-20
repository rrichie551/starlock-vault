// One vault = one pattern. Its index (list of items) is an encrypted blob named by the
// vault id; item data and thumbnails are encrypted blobs with random names. All blobs sit
// in one flat folder and look the same, so the files don't reveal how many vaults exist,
// which blobs belong to which vault, or whether a pattern has ever been used.

import { concat, fromUtf8, readU32be, toHex, u32be, utf8 } from './bytes';
import { decrypt, DecryptError, encrypt, RandomBytes } from './crypto';
import type { VaultKeys } from './kdf';
import type { BlobStorage } from './storage';

export type ItemKind = 'photo' | 'video' | 'file' | 'note';

export type VaultItem = {
  id: string;
  kind: ItemKind;
  name: string;
  mime: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  blob: string;
  thumb?: string;
  width?: number;
  height?: number;
  duration?: number;
};

type Index = { v: 1; createdAt: number; items: VaultItem[] };

export type NewItem = {
  kind: ItemKind;
  name: string;
  mime: string;
  data: Uint8Array;
  thumb?: Uint8Array;
  width?: number;
  height?: number;
  duration?: number;
};

const INDEX_PAD = 4096;

export function padIndex(json: Uint8Array, random: RandomBytes): Uint8Array {
  const total = Math.ceil((json.length + 4) / INDEX_PAD) * INDEX_PAD;
  return concat(u32be(json.length), json, random(total - 4 - json.length));
}

export function unpadIndex(buf: Uint8Array): Uint8Array {
  const len = readU32be(buf, 0);
  if (len > buf.length - 4) throw new DecryptError('Damaged index');
  return buf.subarray(4, 4 + len);
}

export class Vault {
  private index: Index;
  private queue: Promise<unknown> = Promise.resolve();
  private closed = false;

  private constructor(
    private keys: VaultKeys,
    private storage: BlobStorage,
    private random: RandomBytes,
    index: Index | null,
    readonly isNew: boolean,
  ) {
    this.index = index ?? { v: 1, createdAt: Date.now(), items: [] };
  }

  /** Opens the vault for these keys. A pattern that was never used opens an empty vault. */
  static async open(keys: VaultKeys, storage: BlobStorage, random: RandomBytes): Promise<Vault> {
    const raw = await storage.read(keys.vaultId);
    if (!raw) return new Vault(keys, storage, random, null, true);
    const index = JSON.parse(fromUtf8(unpadIndex(decrypt(keys.encKey, raw)))) as Index;
    if (index.v !== 1 || !Array.isArray(index.items)) throw new DecryptError('Unknown index version');
    return new Vault(keys, storage, random, index, false);
  }

  get id() {
    return this.keys.vaultId;
  }

  get items(): VaultItem[] {
    return [...this.index.items].sort((a, b) => b.createdAt - a.createdAt);
  }

  get count() {
    return this.index.items.length;
  }

  get totalBytes() {
    return this.index.items.reduce((s, i) => s + i.size, 0);
  }

  private newName(): string {
    return toHex(this.random(16));
  }

  private assertOpen() {
    if (this.closed) throw new Error('Vault is locked');
  }

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async saveIndex() {
    const json = utf8(JSON.stringify(this.index));
    await this.storage.write(this.keys.vaultId, encrypt(this.keys.encKey, padIndex(json, this.random), this.random));
  }

  addItem(item: NewItem): Promise<VaultItem> {
    return this.serial(async () => {
      this.assertOpen();
      const now = Date.now();
      const blob = this.newName();
      await this.storage.write(blob, encrypt(this.keys.encKey, item.data, this.random));
      let thumb: string | undefined;
      if (item.thumb) {
        thumb = this.newName();
        await this.storage.write(thumb, encrypt(this.keys.encKey, item.thumb, this.random));
      }
      const entry: VaultItem = {
        id: this.newName(),
        kind: item.kind,
        name: item.name.slice(0, 200) || 'Untitled',
        mime: item.mime,
        size: item.data.length,
        createdAt: now,
        updatedAt: now,
        blob,
        thumb,
        width: item.width,
        height: item.height,
        duration: item.duration,
      };
      this.index.items.push(entry);
      try {
        await this.saveIndex();
      } catch (e) {
        this.index.items.pop();
        await this.storage.remove(blob);
        if (thumb) await this.storage.remove(thumb);
        throw e;
      }
      return entry;
    });
  }

  private find(id: string): VaultItem {
    const it = this.index.items.find((i) => i.id === id);
    if (!it) throw new Error('Item not found');
    return it;
  }

  async readItem(id: string): Promise<Uint8Array> {
    this.assertOpen();
    const it = this.find(id);
    const raw = await this.storage.read(it.blob);
    if (!raw) throw new DecryptError('Item data is missing');
    return decrypt(this.keys.encKey, raw);
  }

  async readThumb(id: string): Promise<Uint8Array | null> {
    this.assertOpen();
    const it = this.find(id);
    if (!it.thumb) return null;
    const raw = await this.storage.read(it.thumb);
    return raw ? decrypt(this.keys.encKey, raw) : null;
  }

  updateNote(id: string, name: string, text: string): Promise<VaultItem> {
    return this.serial(async () => {
      this.assertOpen();
      const it = this.find(id);
      if (it.kind !== 'note') throw new Error('Not a note');
      const data = utf8(text);
      const blob = this.newName();
      await this.storage.write(blob, encrypt(this.keys.encKey, data, this.random));
      const old = it.blob;
      it.blob = blob;
      it.size = data.length;
      it.name = name.slice(0, 200) || 'Untitled note';
      it.updatedAt = Date.now();
      await this.saveIndex();
      await this.storage.remove(old);
      return { ...it };
    });
  }

  rename(id: string, name: string): Promise<void> {
    return this.serial(async () => {
      this.assertOpen();
      const it = this.find(id);
      it.name = name.slice(0, 200) || it.name;
      it.updatedAt = Date.now();
      await this.saveIndex();
    });
  }

  deleteItems(ids: string[]): Promise<void> {
    return this.serial(async () => {
      this.assertOpen();
      const gone = this.index.items.filter((i) => ids.includes(i.id));
      this.index.items = this.index.items.filter((i) => !ids.includes(i.id));
      await this.saveIndex();
      for (const it of gone) {
        await this.storage.remove(it.blob);
        if (it.thumb) await this.storage.remove(it.thumb);
      }
    });
  }

  /** Deletes everything in this vault, including its index. */
  wipe(): Promise<void> {
    return this.serial(async () => {
      this.assertOpen();
      for (const it of this.index.items) {
        await this.storage.remove(it.blob);
        if (it.thumb) await this.storage.remove(it.thumb);
      }
      this.index.items = [];
      await this.storage.remove(this.keys.vaultId);
    });
  }

  /** Master key for Face ID unlock. The OS keeps it behind biometrics. */
  masterHex(): string {
    this.assertOpen();
    return toHex(this.keys.master);
  }

  /** Forgets keys in memory. */
  lock() {
    this.closed = true;
    this.keys.encKey.fill(0);
    this.keys.master.fill(0);
    this.index = { v: 1, createdAt: 0, items: [] };
  }
}
