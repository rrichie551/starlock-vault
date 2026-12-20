import type { ItemKind } from '../core';
export const MAX_IMPORT_BYTES = 250 * 1024 * 1024;
export type Picked = { kind: ItemKind; name: string; mime: string; uri: string; size?: number; width?: number; height?: number; duration?: number; assetId?: string | null };
export async function pickMedia(_v: boolean): Promise<Picked[] | null> { return []; }
export async function takePhoto(): Promise<Picked[] | null> { return []; }
export async function pickFiles(): Promise<Picked[]> { return []; }
export async function readPicked(p: Picked): Promise<Uint8Array> { const r = await fetch(p.uri); return new Uint8Array(await r.arrayBuffer()); }
export async function makeThumb(_uri: string): Promise<Uint8Array | undefined> { return undefined; }
export async function deleteOriginals(_ids: string[]) { return false; }
export async function shareDecrypted(_n: string, _m: string, _d: Uint8Array) {}
