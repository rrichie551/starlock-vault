import { Directory, File, Paths } from 'expo-file-system';
import { BLOB_NAME, type BlobStorage } from '../core';

const dir = new Directory(Paths.document, 'starlock');

function ensure() {
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
}

export const blobStorage: BlobStorage = {
  async read(name) {
    if (!BLOB_NAME.test(name)) return null;
    const f = new File(dir, name);
    return f.exists ? await f.bytes() : null;
  },
  async write(name, data) {
    if (!BLOB_NAME.test(name)) throw new Error('Bad blob name');
    ensure();
    // Write to a temp file, then move into place, so a crash never leaves a half-written blob.
    const tmp = new File(dir, name + '.tmp');
    if (tmp.exists) tmp.delete();
    tmp.create();
    await tmp.write(data);
    const dest = new File(dir, name);
    if (dest.exists) dest.delete();
    await tmp.move(dest);
  },
  async remove(name) {
    if (!BLOB_NAME.test(name)) return;
    const f = new File(dir, name);
    if (f.exists) f.delete();
  },
  async list() {
    if (!dir.exists) return [];
    return dir
      .list()
      .filter((e): e is File => e instanceof File)
      .map((f) => f.name)
      .filter((n) => BLOB_NAME.test(n));
  },
};

/** Removes leftover temp files and decrypted previews from earlier sessions. */
export function cleanupTemp() {
  try {
    if (dir.exists) for (const e of dir.list()) if (e instanceof File && e.name.endsWith('.tmp')) e.delete();
    const view = new Directory(Paths.cache, 'starlock-view');
    if (view.exists) view.delete();
  } catch {
    // best effort
  }
}

/** Writes decrypted bytes to a private cache file for playback or sharing. Delete it after use. */
export function writeTempFile(name: string, data: Uint8Array): string {
  const view = new Directory(Paths.cache, 'starlock-view');
  if (!view.exists) view.create({ intermediates: true, idempotent: true });
  const safe = name.replace(/[^\w.\- ]+/g, '_').slice(-80) || 'file';
  const sub = new Directory(view, String(Date.now()) + Math.floor(Math.random() * 1e6));
  sub.create({ intermediates: true, idempotent: true });
  const f = new File(sub, safe);
  f.create();
  f.writeSync(data);
  return f.uri;
}

export function deleteTempFile(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // ignore
  }
}

export async function readUri(uri: string): Promise<Uint8Array> {
  return new File(uri).bytes();
}

export function saveExportFile(name: string, data: Uint8Array): string {
  return writeTempFile(name, data);
}
