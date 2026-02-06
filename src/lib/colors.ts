import type {Theme} from '../types/manifest';

export function hexToRgba(hex: string, alpha: number = 1): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function darken(hex: string, amount: number): string {
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount);
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount);
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function lighten(hex: string, amount: number): string {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export const REFERENCE_COLORS = {
  // Base
  background: '#0a0a0a',
  accent: '#D57456',

  // Terminal
  terminalBg: '#181716',
  terminalTitlebar: '#252623',
  terminalText: '#C5C4C1',

  // Card backgrounds
  cardWarmGray: '#DADBD4',
  cardWarmWhite: '#F6F5EF',
  cardPurpleStart: '#4C3E8C',
  cardPurpleEnd: '#493C82',
  cardBlueStart: '#2376CA',
  cardBlueEnd: '#2071C1',

  // Text on cards
  textDark: '#12120E',
  textLight: '#EEEBF5',

  // Traffic lights
  trafficRed: '#FF564B',
  trafficYellow: '#FFBC13',
  trafficGreen: '#1CD23A',
} as const;

export function getThemeDefaults(): Theme {
  return {
    bgColor: '#0a0a0a',
    primaryColor: '#D57456',
    accentColor: '#D57456',
    textColor: '#ffffff',
    fontFamily: 'Inter',
    monoFontFamily: 'Fira Code',
    serifFontFamily: 'Playfair Display, Georgia, serif',
  };
}
