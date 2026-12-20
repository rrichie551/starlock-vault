import { MemoryBlobStorage, toBase64, type BlobStorage } from '../core';

export const blobStorage: BlobStorage = new MemoryBlobStorage();
export function cleanupTemp() {}
export function writeTempFile(_name: string, data: Uint8Array): string {
  return 'data:application/octet-stream;base64,' + toBase64(data);
}
export function deleteTempFile(_uri: string) {}
export async function readUri(uri: string): Promise<Uint8Array> {
  const r = await fetch(uri);
  return new Uint8Array(await r.arrayBuffer());
}
export function saveExportFile(name: string, data: Uint8Array): string {
  return writeTempFile(name, data);
}
