import type { PhotoFrameId, ThemeId } from '../types';

export interface GalleryCollectionItem {
  id: string;
  section: 'fireworks' | 'templates' | 'frames' | 'invitations' | 'greetings' | 'scrapbooks';
  title: string;
  subtitle: string;
  description: string;
  accent: string;
  themeId?: ThemeId;
  frameId?: PhotoFrameId;
  fireworkPreset?: 'willow' | 'heart' | 'star' | 'multi-layered' | 'peony' | 'double-ring';
}

export const GALLERY_SECTIONS: Array<{
  id: 'all' | GalleryCollectionItem['section'];
  label: string;
}> = [
  { id: 'all', label: 'All Plates' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'templates', label: 'Letter Templates' },
  { id: 'frames', label: 'Photo Frames' },
  { id: 'invitations', label: 'QR Invitations' },
  { id: 'greetings', label: 'Greeting Cards' },
  { id: 'scrapbooks', label: 'Scrapbook Designs' },
];

export const GALLERY_ITEMS: GalleryCollectionItem[] = [
  {
    id: 'fw-willow',
    section: 'fireworks',
    title: 'Golden Kamuro Willow',
    subtitle: 'Slow-falling champagne trails',
    description: 'Long-decay gold embers drifting downward with gentle wind curvature.',
    accent: '#D6AD62',
    fireworkPreset: 'willow',
  },
  {
    id: 'fw-heart',
    section: 'fireworks',
    title: 'Rose Quartz Heart Burst',
    subtitle: 'Parametric midnight silhouette',
    description: 'Dual-ring heart contour dusted with soft rose shimmer.',
    accent: '#D9A4AC',
    fireworkPreset: 'heart',
  },
  {
    id: 'fw-star',
    section: 'fireworks',
    title: 'Five-Point North Star',
    subtitle: 'Crisp radial celestial burst',
    description: 'Sharp star points igniting ivory strobe tips at the apex.',
    accent: '#F7EBD5',
    fireworkPreset: 'star',
  },
  {
    id: 'fw-multi',
    section: 'fireworks',
    title: 'Triple-Layer Finale Crown',
    subtitle: 'Core, halo & crackling ring',
    description: 'Concentric explosions rendered in synchronized slow-motion decay.',
    accent: '#D6AD62',
    fireworkPreset: 'multi-layered',
  },
  {
    id: 'tpl-midnight',
    section: 'templates',
    title: 'Midnight Gold Edition',
    subtitle: 'Obsidian cardstock & gilt corners',
    description: 'Designed for New Year vows, milestones, and new beginnings.',
    accent: '#D6AD62',
    themeId: 'midnight-gold',
  },
  {
    id: 'tpl-rose',
    section: 'templates',
    title: 'Rose Romance Vellum',
    subtitle: 'Blush cotton & burgundy wax',
    description: 'Intimate cursive rhythm crafted for heartfelt love letters.',
    accent: '#D9A4AC',
    themeId: 'rose-romance',
  },
  {
    id: 'tpl-vintage',
    section: 'templates',
    title: 'Vintage Ruled Parchment',
    subtitle: 'Ruled vintage cream paper',
    description: 'Warm aged fibers with faint sepia lines for honest reflections.',
    accent: '#B58D54',
    themeId: 'vintage-paper',
  },
  {
    id: 'tpl-minimal',
    section: 'templates',
    title: 'Minimal White',
    subtitle: 'Architectural gallery cotton',
    description: 'Airy modern layout allowing plain words and photos to breathe.',
    accent: '#E5DFD2',
    themeId: 'minimal-white',
  },
  {
    id: 'tpl-night',
    section: 'templates',
    title: 'Dreamy Night Sky Card',
    subtitle: 'Deep indigo dusted with stars',
    description: 'Quiet dusk palette tailored for unspoken memories and distance.',
    accent: '#D9A4AC',
    themeId: 'dreamy-night-sky',
  },
  {
    id: 'frm-polaroid',
    section: 'frames',
    title: 'Classic Polaroid',
    subtitle: 'Wide handwritten caption lip',
    description: 'Soft instant-film border for candid late-night snapshots.',
    accent: '#F7EBD5',
    frameId: 'classic-polaroid',
  },
  {
    id: 'frm-film',
    section: 'frames',
    title: 'Vintage 35mm Film Strip',
    subtitle: 'Sprocket marks & frame numbers',
    description: 'Brings cinema nostalgia to road-trip and New Year Eve photos.',
    accent: '#D6AD62',
    frameId: 'film-strip',
  },
  {
    id: 'frm-heart',
    section: 'frames',
    title: 'Heart Frame',
    subtitle: 'Sculpted affectionate silhouette',
    description: 'Framed softly in warm gilt hairline for your favorite portrait.',
    accent: '#D9A4AC',
    frameId: 'heart-shaped',
  },
  {
    id: 'frm-editorial',
    section: 'frames',
    title: 'Editorial Print Plate',
    subtitle: 'Issue rules & archival caption',
    description: 'Turns any personal memory into a fine-art magazine spread.',
    accent: '#D6AD62',
    frameId: 'editorial',
  },
  {
    id: 'inv-royal',
    section: 'invitations',
    title: 'Midnight Seal QR Invite',
    subtitle: 'Private scannable card',
    description: 'High-contrast QR nestled inside champagne corner filigree with seal code.',
    accent: '#D6AD62',
  },
  {
    id: 'inv-rose',
    section: 'invitations',
    title: 'Velvet Invite Card',
    subtitle: 'Personalized sender & receiver plaque',
    description: 'Never reveals private letter text—opens strictly to a name-verified envelope.',
    accent: '#D9A4AC',
  },
  {
    id: 'greet-2027',
    section: 'greetings',
    title: '“2027 Is Yours to Write”',
    subtitle: 'Midnight cover card',
    description: 'Simple gold-on-black New Year card.',
    accent: '#D6AD62',
  },
  {
    id: 'greet-promise',
    section: 'greetings',
    title: '“Quiet Gratitude”',
    subtitle: 'Year-end reflection greeting',
    description: 'Honors the ordinary evenings and quiet people who shaped 2026.',
    accent: '#F7EBD5',
  },
  {
    id: 'sb-diptych',
    section: 'scrapbooks',
    title: 'Taped Polaroid Spread',
    subtitle: '2–5 tilted memory plates',
    description: 'Organic angle variance with captions, dates, and full-screen lightbox.',
    accent: '#D6AD62',
  },
  {
    id: 'sb-film',
    section: 'scrapbooks',
    title: 'Evening Contact Sheet',
    subtitle: 'Chronological memory journal',
    description: 'Side-by-side descriptions pairing each image with the moment behind it.',
    accent: '#D9A4AC',
  },
];
