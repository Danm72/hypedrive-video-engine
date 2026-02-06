type ThemeValues = {
  bgColor: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  fontFamily: string;
  monoFontFamily: string;
  serifFontFamily: string;
};

const SANS_STACK_SOURCE_SANS =
  'Source Sans Three, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';
const SANS_STACK_MANROPE =
  'Manrope, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';
const MONO_STACK_FIRA =
  'Fira Code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
const SERIF_STACK_DM_SERIF = 'DM Serif Display, Georgia, "Times New Roman", serif';
const SERIF_STACK_CORMORANT = 'Cormorant Garamond, Georgia, "Times New Roman", serif';

export const DEFAULT_THEME: ThemeValues = {
  bgColor: '#0a0a0a',
  primaryColor: '#D57456',
  accentColor: '#D57456',
  textColor: '#ffffff',
  fontFamily: SANS_STACK_SOURCE_SANS,
  monoFontFamily: MONO_STACK_FIRA,
  serifFontFamily: SERIF_STACK_DM_SERIF,
};

const SANS_FONT_MAP: Record<string, string> = {
  'source sans 3': SANS_STACK_SOURCE_SANS,
  'source sans three': SANS_STACK_SOURCE_SANS,
  sourcesans3: SANS_STACK_SOURCE_SANS,
  sourcesansthree: SANS_STACK_SOURCE_SANS,
  manrope: SANS_STACK_MANROPE,
};

const SERIF_FONT_MAP: Record<string, string> = {
  'dm serif display': SERIF_STACK_DM_SERIF,
  dmserifdisplay: SERIF_STACK_DM_SERIF,
  'cormorant garamond': SERIF_STACK_CORMORANT,
  cormorantgaramond: SERIF_STACK_CORMORANT,
};

const MONO_FONT_MAP: Record<string, string> = {
  'fira code': MONO_STACK_FIRA,
  firacode: MONO_STACK_FIRA,
};

const normalizeFamilyKey = (value: string): string => {
  const firstFamily = value.split(',')[0] || value;
  return firstFamily
    .trim()
    .replace(/^["']|["']$/g, '')
    .toLowerCase();
};

const resolveFontStack = (
  candidate: string | undefined,
  map: Record<string, string>,
  fallback: string,
): string => {
  if (!candidate?.trim()) {
    return fallback;
  }
  const key = normalizeFamilyKey(candidate);
  return map[key] || fallback;
};

export const normalizeTheme = (theme: ThemeValues): ThemeValues => {
  return {
    ...theme,
    fontFamily: resolveFontStack(theme.fontFamily, SANS_FONT_MAP, DEFAULT_THEME.fontFamily),
    monoFontFamily: resolveFontStack(
      theme.monoFontFamily,
      MONO_FONT_MAP,
      DEFAULT_THEME.monoFontFamily,
    ),
    serifFontFamily: resolveFontStack(
      theme.serifFontFamily,
      SERIF_FONT_MAP,
      DEFAULT_THEME.serifFontFamily,
    ),
  };
};

export const getDefaultThemeValues = (): ThemeValues => ({...DEFAULT_THEME});
