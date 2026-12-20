jest.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => {
    if (n > 1024 || n < 0) throw new Error('expo-crypto: range 0...1024');
    return new Uint8Array(require('crypto').randomBytes(n));
  },
}));
import { random } from '../src/platform/random';

it('returns any number of random bytes despite the 1024-byte limit per call', () => {
  for (const n of [0, 1, 1024, 1025, 4096, 10000]) expect(random(n).length).toBe(n);
  const a = random(5000);
  expect(new Set(a).size).toBeGreaterThan(200);
  expect(a.subarray(1024, 2048).some((x) => x !== 0)).toBe(true);
});
