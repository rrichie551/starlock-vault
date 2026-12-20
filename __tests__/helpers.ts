import { randomBytes as nodeRandom } from 'crypto';
export const random = (n: number) => new Uint8Array(nodeRandom(n));
export const FAST_KDF = { N: 2 ** 10, r: 8, p: 1 };
