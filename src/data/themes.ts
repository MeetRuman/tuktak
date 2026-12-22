import type { LcdThemeConfig, LcdThemeId } from '../types';

export const LCD_THEMES: Record<LcdThemeId, LcdThemeConfig> = {
  green: {
    id: 'green',
    name: 'Classic Green',
    banglaName: 'চিরচেনা সবুজ',
    shortLabel: 'Green',
    swatchHex: '#92b661',
    lcdBgStart: '#9ec06c',
    lcdBgEnd: '#85a756',
    lcdInk: '#1b2a12',
    lcdInkMuted: 'rgba(27, 42, 18, 0.62)',
    lcdHighlightBg: '#1e3014',
    lcdHighlightText: '#a8ca76',
    lcdBorderGlow: 'rgba(158, 192, 108, 0.36)',
    deskGlowRgb: '150, 188, 96',
    lcdShadowInset: 'rgba(20, 34, 12, 0.34)',
  },
  amber: {
    id: 'amber',
    name: 'Warm Amber',
    banglaName: 'সন্ধ্যার আলো',
    shortLabel: 'Amber',
    swatchHex: '#d59d4e',
    lcdBgStart: '#e1ab5c',
    lcdBgEnd: '#c78f40',
    lcdInk: '#2e1a08',
    lcdInkMuted: 'rgba(46, 26, 8, 0.62)',
    lcdHighlightBg: '#331d08',
    lcdHighlightText: '#ebba70',
    lcdBorderGlow: 'rgba(225, 171, 92, 0.38)',
    deskGlowRgb: '218, 156, 74',
    lcdShadowInset: 'rgba(42, 22, 5, 0.34)',
  },
  blue: {
    id: 'blue',
    name: 'Soft Ice Blue',
    banglaName: 'রাতের নীলচে',
    shortLabel: 'Ice Blue',
    swatchHex: '#7eb1cb',
    lcdBgStart: '#93c2da',
    lcdBgEnd: '#77a8c2',
    lcdInk: '#0f2533',
    lcdInkMuted: 'rgba(15, 37, 51, 0.62)',
    lcdHighlightBg: '#122b3b',
    lcdHighlightText: '#a4d1e7',
    lcdBorderGlow: 'rgba(147, 194, 218, 0.36)',
    deskGlowRgb: '124, 178, 206',
    lcdShadowInset: 'rgba(10, 28, 40, 0.34)',
  },
};

export const LCD_THEME_LIST: LcdThemeConfig[] = [
  LCD_THEMES.green,
  LCD_THEMES.amber,
  LCD_THEMES.blue,
];

export function isValidThemeId(value: unknown): value is LcdThemeId {
  return value === 'green' || value === 'amber' || value === 'blue';
}
