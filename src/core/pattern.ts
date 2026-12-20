// Pattern grid logic. Dots are numbered row by row: 0..(size*size - 1).

export const GRID = 4; // 4x4 = 16 dots
export const MIN_DOTS = 4;

export function rowCol(dot: number, size = GRID): [number, number] {
  return [Math.floor(dot / size), dot % size];
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Adds a dot to the path. Like the Android lock screen, sliding straight over an unused dot
 * picks it up too, so the same gesture always gives the same pattern.
 */
export function addDot(path: number[], dot: number, size = GRID): number[] {
  if (dot < 0 || dot >= size * size || path.includes(dot)) return path;
  if (path.length === 0) return [dot];
  const from = path[path.length - 1];
  const [r1, c1] = rowCol(from, size);
  const [r2, c2] = rowCol(dot, size);
  const dr = r2 - r1;
  const dc = c2 - c1;
  const steps = gcd(dr, dc);
  const next = [...path];
  for (let s = 1; s < steps; s++) {
    const mid = (r1 + (dr / steps) * s) * size + (c1 + (dc / steps) * s);
    if (!next.includes(mid)) next.push(mid);
  }
  next.push(dot);
  return next;
}

export function isValidPattern(path: number[], size = GRID): boolean {
  if (path.length < MIN_DOTS || path.length > size * size) return false;
  if (new Set(path).size !== path.length) return false;
  return path.every((d) => Number.isInteger(d) && d >= 0 && d < size * size);
}

export type Strength = 'weak' | 'fair' | 'strong';

/** A rough guide for the user, based on length and how many direction changes the line has. */
export function patternStrength(path: number[], size = GRID): Strength {
  if (path.length < MIN_DOTS) return 'weak';
  let turns = 0;
  for (let i = 2; i < path.length; i++) {
    const [a, b] = [rowCol(path[i - 2], size), rowCol(path[i - 1], size)];
    const c = rowCol(path[i], size);
    const d1 = [b[0] - a[0], b[1] - a[1]];
    const d2 = [c[0] - b[0], c[1] - b[1]];
    if (d1[0] * d2[1] - d1[1] * d2[0] !== 0) turns++;
  }
  const score = path.length + turns * 1.5;
  if (path.length >= 8 && score >= 13) return 'strong';
  if (path.length >= 6 && score >= 8) return 'fair';
  return 'weak';
}

export function samePattern(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
