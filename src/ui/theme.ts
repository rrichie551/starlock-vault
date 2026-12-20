// Starlock design tokens. Calm and quiet: warm off-black, warm paper text, one champagne accent,
// hairlines instead of boxes, a serif voice for headlines and Inter for everything you read or tap.

export const colors = {
  bg: '#0E0F11',
  bg2: '#131417',
  surface: '#17181C',
  surface2: '#1E2025',
  line: 'rgba(243,239,231,0.09)',
  lineStrong: 'rgba(243,239,231,0.16)',
  text: '#F3EFE7',
  muted: '#A39E94',
  faint: '#6F6B64',
  accent: '#E8D3A6',
  accentDeep: '#C9AE78',
  accentInk: '#1B160C',
  danger: '#E8877C',
  success: '#A7CDB0',
  // kept for older imports
  gold: '#E8D3A6',
  goldDeep: '#C9AE78',
  violet: '#A39E94',
};

export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
};

export const radius = { sm: 8, md: 12, lg: 18, xl: 26, pill: 999 };

export const space = (n: number) => n * 4;

export const text = {
  display: { fontFamily: fonts.serif, fontSize: 42, lineHeight: 46, letterSpacing: -0.6, color: colors.text },
  title: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 36, letterSpacing: -0.3, color: colors.text },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  caps: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 1.6, color: colors.faint },
};

/** Content width cap so tablets and big phones don't get stretched layouts. */
export const MAX_CONTENT = 600;
/** The photo grid may use more of a tablet screen. */
export const MAX_GRID = 1100;
