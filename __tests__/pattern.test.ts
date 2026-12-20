import { addDot, isValidPattern, patternStrength, samePattern } from '../src/core/pattern';

describe('pattern grid', () => {
  it('picks up dots it passes straight over', () => {
    // 0 -> 3 on the top row passes 1 and 2
    expect(addDot([0], 3)).toEqual([0, 1, 2, 3]);
    // diagonal 0 -> 15 passes 5 and 10
    expect(addDot([0], 15)).toEqual([0, 5, 10, 15]);
    // knight-like move passes nothing
    expect(addDot([0], 6)).toEqual([0, 6]);
    // already-used midpoints are not added twice
    expect(addDot([1, 0], 2)).toEqual([1, 0, 2]);
  });
  it('ignores repeated and out-of-range dots', () => {
    expect(addDot([0, 1], 1)).toEqual([0, 1]);
    expect(addDot([0], 16)).toEqual([0]);
    expect(addDot([], -1)).toEqual([]);
  });
  it('validates length and uniqueness', () => {
    expect(isValidPattern([0, 1, 2])).toBe(false);
    expect(isValidPattern([0, 1, 2, 3])).toBe(true);
    expect(isValidPattern([0, 1, 1, 3])).toBe(false);
    expect(isValidPattern([0, 1, 2, 99])).toBe(false);
  });
  it('rates strength', () => {
    expect(patternStrength([0, 1, 2, 3])).toBe('weak');
    expect(patternStrength([0, 4, 9, 6, 3, 7])).toBe('fair');
    expect(patternStrength([0, 5, 2, 7, 13, 8, 15, 10, 4])).toBe('strong');
  });
  it('compares patterns by order', () => {
    expect(samePattern([1, 2, 3, 4], [1, 2, 3, 4])).toBe(true);
    expect(samePattern([1, 2, 3, 4], [4, 3, 2, 1])).toBe(false);
  });
});
