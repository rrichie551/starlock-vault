import { toBase64, type Vault } from '../core';

const cache = new Map<string, string>();

export function clearThumbCache() {
  cache.clear();
}

export async function thumbUri(vault: Vault, id: string): Promise<string | null> {
  const hit = cache.get(id);
  if (hit) return hit;
  const bytes = await vault.readThumb(id);
  if (!bytes) return null;
  const uri = 'data:image/jpeg;base64,' + toBase64(bytes);
  cache.set(id, uri);
  return uri;
}
