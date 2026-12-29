import type { ThemeId } from '../types';

export interface LetterThemeSpec {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  paperClass: string;
  paperBorder: string;
  inkColor: string;
  inkMuted: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  signatureFont: string;
  envelopeBack: string;
  envelopeFront: string;
  envelopeFlap: string;
  envelopeSide: string;
  envelopeBorder: string;
  envelopeInk: string;
  envelopeLining: string;
  waxPrimary: string;
  waxHighlight: string;
  waxText: string;
  stampBg: string;
  stampInk: string;
  previewSwatch: [string, string, string];
  ornamentStyle: 'gilt-corners' | 'botanical-rule' | 'deckle-lines' | 'hairline-modern' | 'constellation';
}

export const LETTER_THEMES: Record<ThemeId, LetterThemeSpec> = {
  'midnight-gold': {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    tagline: 'Dark navy paper with gold edges.',
    isDark: true,
    paperClass: 'paper-texture-midnight',
    paperBorder: 'rgba(214, 173, 98, 0.34)',
    inkColor: '#F7EBD5',
    inkMuted: 'rgba(247, 235, 213, 0.68)',
    accentColor: '#D6AD62',
    headingFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Cormorant Garamond", Georgia, serif',
    signatureFont: '"La Belle Aurore", "Caveat", cursive',
    envelopeBack: '#0A0E19',
    envelopeFront: '#111829',
    envelopeFlap: '#161F35',
    envelopeSide: '#0D1322',
    envelopeBorder: 'rgba(214, 173, 98, 0.36)',
    envelopeInk: '#F7EBD5',
    envelopeLining: 'linear-gradient(135deg, #271E12 0%, #57411E 48%, #201910 100%)',
    waxPrimary: '#542B3D',
    waxHighlight: '#7D425B',
    waxText: '#F7EBD5',
    stampBg: 'rgba(214, 173, 98, 0.14)',
    stampInk: '#D6AD62',
    previewSwatch: ['#080A12', '#10182B', '#D6AD62'],
    ornamentStyle: 'gilt-corners',
  },
  'rose-romance': {
    id: 'rose-romance',
    name: 'Rose Romance',
    tagline: 'Soft pink paper with burgundy wax.',
    isDark: false,
    paperClass: 'paper-texture-rose',
    paperBorder: 'rgba(84, 43, 61, 0.22)',
    inkColor: '#3A1F2B',
    inkMuted: 'rgba(58, 31, 43, 0.68)',
    accentColor: '#8B3D54',
    headingFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Caveat", "Cormorant Garamond", cursive',
    signatureFont: '"La Belle Aurore", cursive',
    envelopeBack: '#C998A0',
    envelopeFront: '#E7C8CE',
    envelopeFlap: '#D9B1B8',
    envelopeSide: '#DFBEC5',
    envelopeBorder: 'rgba(84, 43, 61, 0.28)',
    envelopeInk: '#3A1F2B',
    envelopeLining: 'linear-gradient(135deg, #542B3D 0%, #86455E 52%, #472132 100%)',
    waxPrimary: '#6E2339',
    waxHighlight: '#9C3B57',
    waxText: '#FCECF0',
    stampBg: 'rgba(84, 43, 61, 0.08)',
    stampInk: '#6E2339',
    previewSwatch: ['#E7C8CE', '#FAF1EE', '#542B3D'],
    ornamentStyle: 'botanical-rule',
  },
  'vintage-paper': {
    id: 'vintage-paper',
    name: 'Vintage Paper',
    tagline: 'Old ruled cream notebook paper.',
    isDark: false,
    paperClass: 'paper-texture-vintage',
    paperBorder: 'rgba(116, 86, 48, 0.34)',
    inkColor: '#312316',
    inkMuted: 'rgba(49, 35, 22, 0.68)',
    accentColor: '#7A562B',
    headingFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Caveat", cursive',
    signatureFont: '"La Belle Aurore", cursive',
    envelopeBack: '#BBA583',
    envelopeFront: '#D8C5A5',
    envelopeFlap: '#CCB58F',
    envelopeSide: '#CEBA99',
    envelopeBorder: 'rgba(92, 67, 36, 0.32)',
    envelopeInk: '#2E2013',
    envelopeLining: 'linear-gradient(135deg, #4E3920 0%, #7C5C36 55%, #3C2B17 100%)',
    waxPrimary: '#7C3227',
    waxHighlight: '#A74B3C',
    waxText: '#F6E8D0',
    stampBg: 'rgba(122, 86, 43, 0.12)',
    stampInk: '#5E3F1C',
    previewSwatch: ['#D8C5A5', '#EFE4CC', '#7A562B'],
    ornamentStyle: 'deckle-lines',
  },
  'minimal-white': {
    id: 'minimal-white',
    name: 'Minimal White',
    tagline: 'Clean white paper, easy to read.',
    isDark: false,
    paperClass: 'paper-texture-minimal',
    paperBorder: 'rgba(24, 24, 28, 0.14)',
    inkColor: '#1B1C20',
    inkMuted: 'rgba(27, 28, 32, 0.62)',
    accentColor: '#9C7A3B',
    headingFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Cormorant Garamond", Georgia, serif',
    signatureFont: '"La Belle Aurore", cursive',
    envelopeBack: '#DAD6CD',
    envelopeFront: '#F3F1EC',
    envelopeFlap: '#E9E6DE',
    envelopeSide: '#ECEAE3',
    envelopeBorder: 'rgba(24, 24, 28, 0.18)',
    envelopeInk: '#1B1C20',
    envelopeLining: 'linear-gradient(135deg, #1E2028 0%, #373A46 50%, #171920 100%)',
    waxPrimary: '#B89451',
    waxHighlight: '#DEC07E',
    waxText: '#1A1610',
    stampBg: 'rgba(27, 28, 32, 0.06)',
    stampInk: '#3B3D45',
    previewSwatch: ['#F3F1EC', '#FBFAF6', '#B89451'],
    ornamentStyle: 'hairline-modern',
  },
  'dreamy-night-sky': {
    id: 'dreamy-night-sky',
    name: 'Night Sky',
    tagline: 'Deep blue card with tiny stars.',
    isDark: true,
    paperClass: 'paper-texture-night',
    paperBorder: 'rgba(217, 164, 172, 0.28)',
    inkColor: '#F3ECE4',
    inkMuted: 'rgba(243, 236, 228, 0.68)',
    accentColor: '#D9A4AC',
    headingFont: '"Cinzel", "Cormorant Garamond", serif',
    bodyFont: '"Cormorant Garamond", Georgia, serif',
    signatureFont: '"La Belle Aurore", cursive',
    envelopeBack: '#0B1224',
    envelopeFront: '#141F3B',
    envelopeFlap: '#1B284B',
    envelopeSide: '#101A32',
    envelopeBorder: 'rgba(217, 164, 172, 0.34)',
    envelopeInk: '#F3ECE4',
    envelopeLining: 'linear-gradient(135deg, #1A2346 0%, #542B3D 55%, #121A34 100%)',
    waxPrimary: '#A36B79',
    waxHighlight: '#CFA0AA',
    waxText: '#1B1115',
    stampBg: 'rgba(217, 164, 172, 0.14)',
    stampInk: '#E3B9C0',
    previewSwatch: ['#0D1426', '#1B284B', '#D9A4AC'],
    ornamentStyle: 'constellation',
  },
};

export const THEME_LIST: LetterThemeSpec[] = Object.values(LETTER_THEMES);
