// Web preview only: ?demo=vault|lock|onboarding|paywall|settings|note|viewer|empty|backup&pro=1
// Seeds a sample vault so screens can be previewed and screenshotted. Never used in the apps.
import { Asset } from 'expo-asset';
import { deriveVaultKeys, utf8, Vault } from './core';
import { blobStorage } from './platform/blobs';
import { random } from './platform/random';
import type { Route } from './state/AppContext';
import type { Prefs } from './platform/prefs';

export type DemoSetup = { vault?: Vault; route?: Route; isPro?: boolean; prefs?: Partial<Prefs> };

const PHOTOS: [string, number][] = [
  ['sunset', require('../assets/demo/sunset.jpg')],
  ['id', require('../assets/demo/id.jpg')],
  ['mountains', require('../assets/demo/mountains.jpg')],
  ['seed', require('../assets/demo/seed.jpg')],
  ['city', require('../assets/demo/city.jpg')],
  ['pet', require('../assets/demo/pet.jpg')],
  ['passport', require('../assets/demo/passport.jpg')],
  ['beach', require('../assets/demo/beach.jpg')],
  ['flowers', require('../assets/demo/flowers.jpg')],
];

async function bytesOf(mod: number) {
  const a = Asset.fromModule(mod);
  const r = await fetch(a.uri);
  return new Uint8Array(await r.arrayBuffer());
}

export async function loadDemo(): Promise<DemoSetup | null> {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const mode = q.get('demo');
  if (!mode) return null;
  const isPro = q.get('pro') === '1';
  const prefs: Partial<Prefs> = { onboarded: mode !== 'onboarding', sawLaunchPaywall: true };
  if (mode === 'onboarding' || mode === 'lock') return { route: { name: mode }, isPro, prefs };

  const keys = await deriveVaultKeys([0, 5, 10, 15], new Uint8Array(32), new Uint8Array(32), { N: 2 ** 10, r: 8, p: 1 });
  const vault = await Vault.open(keys, blobStorage, random);
  if (mode !== 'empty') {
    const count = Number(q.get('count') ?? '0');
    const reps = count > 0 ? Math.ceil(count / (PHOTOS.length + 3)) : 1;
    for (let r = 0; r < reps; r++) {
      await vault.addItem({ kind: 'note', name: 'Wallet recovery words', mime: 'text/plain', data: utf8('orbit lemon canvas tiger maple quiet\nharbor velvet echo summit pixel garden\n\n(sample words)') });
      await vault.addItem({ kind: 'file', name: 'Lease agreement.pdf', mime: 'application/pdf', data: utf8('%PDF-1.4 sample') });
      for (const [name, mod] of PHOTOS) {
        const data = await bytesOf(mod);
        await vault.addItem({ kind: 'photo', name: `${name}.jpg`, mime: 'image/jpeg', data, thumb: data, width: 720, height: 720 });
      }
      await vault.addItem({ kind: 'video', name: 'Birthday.mov', mime: 'video/quicktime', data: utf8('sample') });
    }
  }
  const first = vault.items.find((i) => i.kind === 'photo');
  const note = vault.items.find((i) => i.kind === 'note');
  const route: Route =
    mode === 'paywall' ? { name: 'paywall', source: 'demo', feature: (q.get('feature') as never) ?? undefined }
    : mode === 'settings' ? { name: 'settings' }
    : mode === 'backup' ? { name: 'backup' }
    : mode === 'note' ? { name: 'note', id: note?.id }
    : mode === 'viewer' ? { name: 'viewer', id: (vault.items.find((i) => i.name === (q.get('item') ?? 'sunset') + '.jpg') ?? first)!.id }
    : { name: 'vault' };
  return { vault, route, isPro, prefs };
}
