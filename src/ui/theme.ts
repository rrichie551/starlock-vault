export const colors = {
  bg: '#0A0F1F',
  bg2: '#0F1630',
  surface: '#151D3B',
  surface2: '#1D2750',
  line: '#2A3566',
  text: '#F3F5FF',
  muted: '#A3ACD1',
  faint: '#6B759F',
  gold: '#F6C453',
  goldDeep: '#E09B2D',
  violet: '#8C7BFF',
  danger: '#FF6B7A',
  success: '#4FD6A0',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28 };

export const space = (n: number) => n * 4;

export const type = {
  hero: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '500' as const },
};

/** Content width cap so tablets and big phones don't get stretched layouts. */
export const MAX_CONTENT = 640;
/** The photo grid may use more of a tablet screen. */
export const MAX_GRID = 1100;
