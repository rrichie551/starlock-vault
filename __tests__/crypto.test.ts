import { decrypt, encrypt, DecryptError } from '../src/core/crypto';
import { fromBase64, toBase64, fromHex, toHex, utf8, fromUtf8 } from '../src/core/bytes';
import { random } from './helpers';

describe('bytes', () => {
  it('round-trips base64 for every length 0..300', () => {
    for (let n = 0; n < 300; n++) {
      const b = random(n);
      const s = toBase64(b);
      expect(s).toBe(Buffer.from(b).toString('base64'));
      expect(Array.from(fromBase64(s))).toEqual(Array.from(b));
    }
  });
  it('round-trips hex and utf8', () => {
    const b = random(50);
    expect(Array.from(fromHex(toHex(b)))).toEqual(Array.from(b));
    expect(fromUtf8(utf8('héllo 🔐'))).toBe('héllo 🔐');
    expect(() => fromHex('zz')).toThrow();
  });
});

describe('chunked XChaCha20-Poly1305', () => {
  const key = random(32);

  it.each([0, 1, 15, 16, 17, 63, 64, 65, 128, 1000])('round-trips %i bytes with 64-byte chunks', (n) => {
    const data = random(n);
    const ct = encrypt(key, data, random, 64);
    expect(Array.from(decrypt(key, ct))).toEqual(Array.from(data));
  });

  it('round-trips a 3 MB file with the default chunk size', () => {
    const data = random(3 * 1024 * 1024 + 7);
    expect(Buffer.from(decrypt(key, encrypt(key, data, random))).equals(Buffer.from(data))).toBe(true);
  });

  it('uses a fresh nonce every time', () => {
    const data = utf8('same');
    expect(toHex(encrypt(key, data, random))).not.toBe(toHex(encrypt(key, data, random)));
  });

  it('rejects the wrong key', () => {
    const ct = encrypt(key, utf8('secret'), random);
    expect(() => decrypt(random(32), ct)).toThrow(DecryptError);
  });

  it('rejects any flipped bit', () => {
    const ct = encrypt(key, random(200), random, 64);
    for (const pos of [0, 3, 5, 10, 30, ct.length - 1]) {
      const bad = new Uint8Array(ct);
      bad[pos] ^= 1;
      expect(() => decrypt(key, bad)).toThrow();
    }
  });

  it('rejects truncation at a chunk boundary and appended chunks', () => {
    const ct = encrypt(key, random(64 * 3), random, 64);
    const header = 24;
    const truncated = ct.subarray(0, header + 2 * (64 + 16));
    expect(() => decrypt(key, truncated)).toThrow(DecryptError);
    const extra = new Uint8Array(ct.length + 80);
    extra.set(ct);
    expect(() => decrypt(key, extra)).toThrow(DecryptError);
  });

  it('rejects swapped chunks', () => {
    const ct = encrypt(key, random(64 * 3), random, 64);
    const h = 24, c = 80;
    const swapped = new Uint8Array(ct);
    swapped.set(ct.subarray(h, h + c), h + c);
    swapped.set(ct.subarray(h + c, h + 2 * c), h);
    expect(() => decrypt(key, swapped)).toThrow(DecryptError);
  });

  it('rejects a header with no chunk', () => {
    const ct = encrypt(key, new Uint8Array(0), random);
    expect(() => decrypt(key, ct.subarray(0, 24))).toThrow(DecryptError);
  });
});
