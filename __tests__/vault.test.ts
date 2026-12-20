import {
  BLOB_NAME, canAdd, createBackup, deriveVaultKeys, DEFAULT_KDF, FREE_ITEM_LIMIT, keysFromMaster,
  loadOrCreateDeviceSecrets, MemoryBlobStorage, MemorySecretStore, readBackup, utf8, fromUtf8, Vault,
} from '../src/core';
import { FAST_KDF, random } from './helpers';

async function setup() {
  const secrets = new MemorySecretStore();
  const storage = new MemoryBlobStorage();
  const device = await loadOrCreateDeviceSecrets(secrets, random);
  const open = async (pattern: number[]) =>
    Vault.open(await deriveVaultKeys(pattern, device.salt, device.pepper, FAST_KDF), storage, random);
  return { secrets, storage, device, open };
}

const A = [0, 1, 2, 3, 7];
const B = [12, 8, 4, 0, 5];

describe('device secrets', () => {
  it('are created once and then reused', async () => {
    const s = new MemorySecretStore();
    const a = await loadOrCreateDeviceSecrets(s, random);
    const b = await loadOrCreateDeviceSecrets(s, random);
    expect(Buffer.from(a.salt).equals(Buffer.from(b.salt))).toBe(true);
    expect(Buffer.from(a.pepper).equals(Buffer.from(b.pepper))).toBe(true);
    expect(a.kdf).toEqual(DEFAULT_KDF);
  });
});

describe('key derivation', () => {
  it('is deterministic per pattern and differs between patterns', async () => {
    const { device } = await setup();
    const k1 = await deriveVaultKeys(A, device.salt, device.pepper, FAST_KDF);
    const k2 = await deriveVaultKeys(A, device.salt, device.pepper, FAST_KDF);
    const k3 = await deriveVaultKeys(B, device.salt, device.pepper, FAST_KDF);
    expect(k1.vaultId).toBe(k2.vaultId);
    expect(k1.vaultId).not.toBe(k3.vaultId);
    expect(k1.vaultId).toMatch(BLOB_NAME);
  });
  it('depends on the device pepper', async () => {
    const one = await setup();
    const two = await setup();
    const k1 = await deriveVaultKeys(A, one.device.salt, one.device.pepper, FAST_KDF);
    const k2 = await deriveVaultKeys(A, one.device.salt, two.device.pepper, FAST_KDF);
    expect(k1.vaultId).not.toBe(k2.vaultId);
  });
  it('rebuilds the same keys from the master key (used by Face ID unlock)', async () => {
    const { device } = await setup();
    const k = await deriveVaultKeys(A, device.salt, device.pepper, FAST_KDF);
    expect(keysFromMaster(new Uint8Array(k.master)).vaultId).toBe(k.vaultId);
  });
  it('runs the production scrypt settings in reasonable time', async () => {
    const { device } = await setup();
    const t = Date.now();
    await deriveVaultKeys(A, device.salt, device.pepper, DEFAULT_KDF);
    expect(Date.now() - t).toBeLessThan(5000);
  });
});

describe('vault', () => {
  it('a new pattern opens an empty vault and writes nothing until used', async () => {
    const { open, storage } = await setup();
    const v = await open(A);
    expect(v.isNew).toBe(true);
    expect(v.items).toEqual([]);
    expect(storage.blobs.size).toBe(0);
  });

  it('stores, lists, reads and survives re-opening', async () => {
    const { open } = await setup();
    const v = await open(A);
    const photo = random(5000);
    const thumb = random(300);
    const it = await v.addItem({ kind: 'photo', name: 'passport.jpg', mime: 'image/jpeg', data: photo, thumb, width: 10, height: 20 });
    await v.addItem({ kind: 'note', name: 'Seed phrase', mime: 'text/plain', data: utf8('apple banana cherry') });
    const again = await open(A);
    expect(again.isNew).toBe(false);
    expect(again.count).toBe(2);
    expect(Buffer.from(await again.readItem(it.id)).equals(Buffer.from(photo))).toBe(true);
    expect(Buffer.from((await again.readThumb(it.id))!).equals(Buffer.from(thumb))).toBe(true);
    expect(again.items.find((i) => i.id === it.id)).toMatchObject({ name: 'passport.jpg', width: 10, height: 20 });
  });

  it('keeps vaults separate: one pattern cannot see the other', async () => {
    const { open } = await setup();
    const a = await open(A);
    await a.addItem({ kind: 'note', name: 'A', mime: 'text/plain', data: utf8('in A') });
    const b = await open(B);
    expect(b.items).toEqual([]);
    await b.addItem({ kind: 'note', name: 'B', mime: 'text/plain', data: utf8('in B') });
    expect((await open(A)).items.map((i) => i.name)).toEqual(['A']);
    expect((await open(B)).items.map((i) => i.name)).toEqual(['B']);
  });

  it('leaves nothing readable on disk', async () => {
    const { open, storage } = await setup();
    const v = await open(A);
    await v.addItem({ kind: 'note', name: 'bank pin', mime: 'text/plain', data: utf8('my secret pin is 4512') });
    for (const [name, blob] of storage.blobs) {
      expect(name).toMatch(BLOB_NAME);
      const s = Buffer.from(blob).toString('latin1');
      expect(s).not.toContain('secret');
      expect(s).not.toContain('bank pin');
      expect(s).not.toContain('text/plain');
    }
  });

  it('pads the index so its size does not reveal the item count', async () => {
    const { open, storage } = await setup();
    const v = await open(A);
    await v.addItem({ kind: 'note', name: 'one', mime: 'text/plain', data: utf8('1') });
    const size1 = storage.blobs.get(v.id)!.length;
    await v.addItem({ kind: 'note', name: 'two', mime: 'text/plain', data: utf8('2') });
    expect(storage.blobs.get(v.id)!.length).toBe(size1);
  });

  it('edits notes and deletes old blobs', async () => {
    const { open, storage } = await setup();
    const v = await open(A);
    const n = await v.addItem({ kind: 'note', name: 'n', mime: 'text/plain', data: utf8('v1') });
    const before = storage.blobs.size;
    await v.updateNote(n.id, 'renamed', 'v2 text');
    expect(storage.blobs.size).toBe(before);
    expect(fromUtf8(await v.readItem(n.id))).toBe('v2 text');
    expect(v.items[0].name).toBe('renamed');
  });

  it('deletes items with their data and thumbnails', async () => {
    const { open, storage } = await setup();
    const v = await open(A);
    const a = await v.addItem({ kind: 'photo', name: 'a', mime: 'image/jpeg', data: random(10), thumb: random(5) });
    await v.addItem({ kind: 'photo', name: 'b', mime: 'image/jpeg', data: random(10) });
    expect(storage.blobs.size).toBe(4);
    await v.deleteItems([a.id]);
    expect(storage.blobs.size).toBe(2);
    expect((await open(A)).items.map((i) => i.name)).toEqual(['b']);
  });

  it('wipe removes every blob of that vault only', async () => {
    const { open, storage } = await setup();
    const a = await open(A);
    await a.addItem({ kind: 'photo', name: 'a', mime: 'image/jpeg', data: random(10), thumb: random(5) });
    const b = await open(B);
    await b.addItem({ kind: 'photo', name: 'b', mime: 'image/jpeg', data: random(10) });
    await a.wipe();
    expect(storage.blobs.size).toBe(2);
    expect((await open(A)).isNew).toBe(true);
    expect((await open(B)).count).toBe(1);
  });

  it('handles many parallel adds without losing any', async () => {
    const { open } = await setup();
    const v = await open(A);
    await Promise.all(Array.from({ length: 25 }, (_, i) => v.addItem({ kind: 'note', name: `n${i}`, mime: 'text/plain', data: utf8(String(i)) })));
    expect((await open(A)).count).toBe(25);
  });

  it('forgets keys when locked', async () => {
    const { open } = await setup();
    const v = await open(A);
    const n = await v.addItem({ kind: 'note', name: 'n', mime: 'text/plain', data: utf8('x') });
    v.lock();
    expect(v.items).toEqual([]);
    await expect(v.readItem(n.id)).rejects.toThrow('locked');
  });
});

describe('free and Pro limits', () => {
  it('lets free users add photos and notes up to the limit', () => {
    expect(canAdd('photo', 0, 1, false).ok).toBe(true);
    expect(canAdd('note', FREE_ITEM_LIMIT - 1, 1, false).ok).toBe(true);
    expect(canAdd('photo', FREE_ITEM_LIMIT - 1, 2, false)).toMatchObject({ ok: false, feature: 'unlimited' });
  });
  it('keeps videos and files for Pro', () => {
    expect(canAdd('video', 0, 1, false)).toMatchObject({ ok: false, feature: 'videos' });
    expect(canAdd('file', 0, 1, false)).toMatchObject({ ok: false, feature: 'files' });
    expect(canAdd('video', 999, 5, true).ok).toBe(true);
  });
});

describe('encrypted backups', () => {
  it('restore every item into a vault on a different device', async () => {
    const one = await setup();
    const v = await one.open(A);
    const photo = random(4000);
    await v.addItem({ kind: 'photo', name: 'id.jpg', mime: 'image/jpeg', data: photo, thumb: random(100), width: 4, height: 3 });
    await v.addItem({ kind: 'note', name: 'keys', mime: 'text/plain', data: utf8('wallet words') });
    const file = await createBackup(v, 'correct horse battery', random, FAST_KDF);

    const restored = await readBackup(file, 'correct horse battery');
    expect(restored.map((r) => r.name).sort()).toEqual(['id.jpg', 'keys']);
    const two = await setup();
    const target = await two.open(B);
    for (const r of restored) await target.addItem(r);
    const back = (await two.open(B)).items.find((i) => i.name === 'id.jpg')!;
    expect(Buffer.from(await target.readItem(back.id)).equals(Buffer.from(photo))).toBe(true);
    expect(back).toMatchObject({ width: 4, height: 3 });
  });
  it('rejects a wrong password and short passwords', async () => {
    const { open } = await setup();
    const v = await open(A);
    await v.addItem({ kind: 'note', name: 'x', mime: 'text/plain', data: utf8('x') });
    const file = await createBackup(v, 'password123', random, FAST_KDF);
    await expect(readBackup(file, 'password124')).rejects.toThrow('Wrong backup password');
    await expect(createBackup(v, 'short', random, FAST_KDF)).rejects.toThrow();
    await expect(readBackup(utf8('nope nope nope nope nope nope'), 'password123')).rejects.toThrow();
  });
});
