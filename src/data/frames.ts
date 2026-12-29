import type { PhotoFrameId, PhotoPlacement } from '../types';

export interface PhotoFrameSpec {
  id: PhotoFrameId;
  name: string;
  tagline: string;
  mood: string;
}

export const PHOTO_FRAMES: PhotoFrameSpec[] = [
  { id: 'classic-polaroid', name: 'Classic Polaroid', tagline: 'Wide white bottom for captions', mood: 'Classic' },
  { id: 'romantic-pink', name: 'Romantic Pink', tagline: 'Soft blush border', mood: 'Sweet' },
  { id: 'vintage-film', name: 'Vintage Film', tagline: 'Dark matte film frame & date', mood: 'Retro' },
  { id: 'midnight-gold', name: 'Midnight Gold', tagline: 'Dark frame with gold corners', mood: 'Gold' },
  { id: 'minimal-white', name: 'Minimal White', tagline: 'Clean white border', mood: 'Simple' },
  { id: 'scrapbook-collage', name: 'Scrapbook Tape', tagline: 'Washi-taped paper print', mood: 'Handmade' },
  { id: 'film-strip', name: 'Film Strip', tagline: '35mm camera strip style', mood: 'Film' },
  { id: 'heart-shaped', name: 'Heart Frame', tagline: 'Heart cutout with gold rim', mood: 'Love' },
  { id: 'floral-memory', name: 'Floral Corner', tagline: 'Drawn leaf corners on cream', mood: 'Soft' },
  { id: 'editorial', name: 'Magazine Frame', tagline: 'Clean border with issue tag', mood: 'Print' },
  { id: 'retro-camera', name: 'Retro Camera', tagline: 'Viewfinder marks & date stamp', mood: '90s' },
  { id: 'aesthetic-journal', name: 'Journal Page', tagline: 'Kraft backing & entry note', mood: 'Diary' },
];

export const FRAME_MAP: Record<PhotoFrameId, PhotoFrameSpec> = Object.fromEntries(
  PHOTO_FRAMES.map((f) => [f.id, f])
) as Record<PhotoFrameId, PhotoFrameSpec>;

export const PHOTO_PLACEMENTS: Array<{ id: PhotoPlacement; label: string; hint: string }> = [
  { id: 'above', label: 'Top of Letter', hint: 'Shows right under the date' },
  { id: 'between-1', label: 'After Paragraph 1', hint: 'Between opening lines' },
  { id: 'between-2', label: 'After Paragraph 2', hint: 'Right before the closing' },
  { id: 'end', label: 'End of Letter', hint: 'Below your signature' },
  { id: 'collage', label: 'Collage Row', hint: 'Grouped beside other photos' },
  { id: 'memories', label: '5-Photo Scrapbook', hint: 'In the scrapbook at the bottom' },
];
