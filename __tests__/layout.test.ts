jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-store-review', () => ({}));
jest.mock('react-native-purchases', () => ({}));
import { columnsFor } from '../src/screens/Vault';
import { padSize } from '../src/screens/Onboarding';
import { planDetail } from '../src/screens/Paywall';
import { FALLBACK_PLANS } from '../src/purchases/types';

const SIZES: [string, number, number][] = [
  ['iPhone SE', 375, 667], ['iPhone 16', 393, 852], ['iPhone 16 Pro Max', 440, 956], ['small Android', 360, 640],
  ['Galaxy Fold closed', 344, 882], ['iPad mini', 744, 1133], ['iPad Pro 13"', 1024, 1366], ['landscape phone', 852, 393],
];

describe.each(SIZES)('%s (%ix%i)', (_n, w, h) => {
  it('pattern pad fits on screen with room to spare', () => {
    const s = padSize(w, h - 220);
    expect(s).toBeGreaterThanOrEqual(220);
    expect(s).toBeLessThanOrEqual(Math.max(220, w - 56));
    expect(s).toBeLessThanOrEqual(420);
  });
  it('grid uses 3-8 columns with tiles at least 100 px', () => {
    const c = columnsFor(w);
    expect(c).toBeGreaterThanOrEqual(3);
    expect(c).toBeLessThanOrEqual(8);
    expect(Math.min(w, 1100) / c).toBeGreaterThan(100);
  });
});

it('describes plans honestly', () => {
  const [weekly, annual, lifetime] = FALLBACK_PLANS;
  expect(planDetail(lifetime, FALLBACK_PLANS)).toBe('Pay once. Yours forever.');
  expect(planDetail(weekly, FALLBACK_PLANS)).toBe('$1.99 a week');
  expect(planDetail(annual, FALLBACK_PLANS)).toBe('$19.99 a year · save 81%');
  expect(planDetail(annual, [annual, lifetime])).toBe('$19.99 a year');
});
